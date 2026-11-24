import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from 'firebase/firestore';
import type { DocumentData, Unsubscribe } from 'firebase/firestore';
import { Platform } from 'react-native';
import { getDb } from '../config/firebase';
import type {
  NotificationSettings,
  TripNotification,
  TripNotificationType,
  UserProfile,
} from '../types';

const SETTINGS_KEY = 'frimap.notificationSettings.v1';
const READ_IDS_KEY = 'frimap.notifications.readIds.v1';
const MAX_NOTIFS_PER_TRIP = 25;
const MAX_STORED_READ_IDS = 300;
const ANDROID_CHANNEL_ID = 'frimap-trip-updates';

export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  enabled: true,
  tripChanges: true,
  expenseChanges: true,
  memberChanges: true,
  chatMessages: true,
  soundEnabled: true,
};

// Ön planda gelen yerel bildirimlerin görünümünü yapılandır.
try {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
} catch {
  // Bazı ortamlarda desteklenmezse sessizce geç.
}

export async function ensureNotificationPermissions(): Promise<boolean> {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
        name: 'Seyahat Bildirimleri',
        importance: AndroidImportance.HIGH,
        sound: 'default',
      });
    }

    const existing = await Notifications.getPermissionsAsync();
    if (existing.status === 'granted') return true;

    const requested = await Notifications.requestPermissionsAsync();
    return requested.status === 'granted';
  } catch {
    return false;
  }
}

export async function triggerLocalNotification(
  title: string,
  body: string,
  data?: Record<string, unknown>,
  soundEnabled = true,
): Promise<void> {
  try {
    const granted = await ensureNotificationPermissions();
    if (!granted) return;

    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: soundEnabled ? 'default' : undefined,
        data,
      },
      trigger: null,
    });
  } catch {
    // Yerel bildirim başarısız olsa da uygulama içi banner gösterilmeye devam eder.
  }
}

export async function loadNotificationSettings(): Promise<NotificationSettings> {
  try {
    const raw = await AsyncStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_NOTIFICATION_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<NotificationSettings>;
    return { ...DEFAULT_NOTIFICATION_SETTINGS, ...parsed };
  } catch {
    return DEFAULT_NOTIFICATION_SETTINGS;
  }
}

export async function saveNotificationSettings(settings: NotificationSettings): Promise<void> {
  try {
    await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Depolama hatası uygulamayı durdurmamalı.
  }
}

export async function loadReadNotificationIds(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(READ_IDS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export async function saveReadNotificationIds(ids: string[]): Promise<void> {
  try {
    await AsyncStorage.setItem(READ_IDS_KEY, JSON.stringify(ids.slice(-MAX_STORED_READ_IDS)));
  } catch {
    // Depolama hatası uygulamayı durdurmamalı.
  }
}

export function shouldNotifyForType(
  type: TripNotificationType,
  settings: NotificationSettings,
): boolean {
  if (!settings.enabled) return false;
  switch (type) {
    case 'trip_updated':
    case 'stop_added':
    case 'stop_removed':
    case 'stop_reordered':
    case 'transport_updated':
      return settings.tripChanges;
    case 'expense_added':
    case 'expense_updated':
    case 'expense_removed':
      return settings.expenseChanges;
    case 'member_joined':
    case 'member_left':
      return settings.memberChanges;
    case 'chat_message':
      return settings.chatMessages;
  }
}

function mapNotification(id: string, data: DocumentData): TripNotification {
  return {
    id,
    tripId: typeof data.tripId === 'string' ? data.tripId : '',
    tripTitle: typeof data.tripTitle === 'string' ? data.tripTitle : 'Seyahat',
    type: (data.type as TripNotificationType) ?? 'trip_updated',
    title: typeof data.title === 'string' ? data.title : '',
    body: typeof data.body === 'string' ? data.body : '',
    actorId: typeof data.actorId === 'string' ? data.actorId : '',
    actorName: typeof data.actorName === 'string' ? data.actorName : 'Katılımcı',
    createdAt: data.createdAt ?? null,
  };
}

export function subscribeToTripNotifications(
  tripId: string,
  onData: (items: TripNotification[]) => void,
  onError: (message: string) => void,
): Unsubscribe {
  try {
    const q = query(
      collection(getDb(), 'trips', tripId, 'notifications'),
      orderBy('createdAt', 'desc'),
      limit(MAX_NOTIFS_PER_TRIP),
    );
    return onSnapshot(
      q,
      (snap) => {
        onData(snap.docs.map((d) => mapNotification(d.id, d.data({ serverTimestamps: 'estimate' }))));
      },
      (error) => onError(error.message),
    );
  } catch (error) {
    queueMicrotask(() => onError(error instanceof Error ? error.message : 'Bildirimler dinlenemedi.'));
    return () => {};
  }
}

export interface EmitNotificationInput {
  tripId: string;
  tripTitle?: string;
  type: TripNotificationType;
  title: string;
  body: string;
  actor: UserProfile;
}

/**
 * Seyahatte bir değişiklik olduğunda trips/{tripId}/notifications altına kayıt ekler.
 * Hata durumunda sessizce loglar; asıl seyahat işlemini engellemez.
 */
export async function emitTripNotification(input: EmitNotificationInput): Promise<void> {
  try {
    const db = getDb();
    let tripTitle = input.tripTitle?.trim() ?? '';
    if (!tripTitle) {
      const tripSnap = await getDoc(doc(db, 'trips', input.tripId));
      const rawTitle: unknown = tripSnap.exists() ? tripSnap.data().title : '';
      tripTitle = typeof rawTitle === 'string' && rawTitle.trim() ? rawTitle.trim() : 'Seyahat';
    }

    await addDoc(collection(db, 'trips', input.tripId, 'notifications'), {
      tripId: input.tripId,
      tripTitle: tripTitle.slice(0, 100),
      type: input.type,
      title: input.title.trim().slice(0, 120),
      body: input.body.trim().slice(0, 300),
      actorId: input.actor.uid,
      actorName: (input.actor.displayName || 'Katılımcı').slice(0, 60),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    console.warn('Bildirim gönderilemedi:', error);
  }
}
