import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { Unsubscribe } from 'firebase/firestore';
import {
  DEFAULT_NOTIFICATION_SETTINGS,
  ensureNotificationPermissions,
  loadNotificationSettings,
  loadReadNotificationIds,
  saveNotificationSettings,
  saveReadNotificationIds,
  shouldNotifyForType,
  subscribeToTripNotifications,
  triggerLocalNotification,
} from '../services/notificationService';
import { subscribeToTrips } from '../services/tripService';
import type { NotificationSettings, TripNotification } from '../types';
import { useAuth } from './AuthContext';

export interface ActiveBanner {
  id: string;
  tripId: string;
  type: TripNotification['type'];
  title: string;
  body: string;
}

interface NotificationContextValue {
  notifications: TripNotification[];
  unreadCount: number;
  readIds: Set<string>;
  settings: NotificationSettings;
  updateSettings: (patch: Partial<NotificationSettings>) => Promise<void>;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  activeBanner: ActiveBanner | null;
  dismissBanner: () => void;
  sendTestNotification: () => Promise<void>;
}

const NotificationContext = createContext<NotificationContextValue | undefined>(undefined);

function getTimestampMillis(item: TripNotification): number {
  if (!item.createdAt || typeof item.createdAt.toMillis !== 'function') return 0;
  return item.createdAt.toMillis();
}

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const uid = user?.uid ?? null;

  const [settings, setSettings] = useState<NotificationSettings>(DEFAULT_NOTIFICATION_SETTINGS);
  const [readIdsList, setReadIdsList] = useState<string[]>([]);
  const [byTrip, setByTrip] = useState<Record<string, TripNotification[]>>({});
  const [activeBanner, setActiveBanner] = useState<ActiveBanner | null>(null);

  const settingsRef = useRef(settings);
  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  const initializedTripsRef = useRef<Set<string>>(new Set());
  const seenNotifIdsRef = useRef<Set<string>>(new Set());
  const bannerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Ayarları ve okunmuş bildirim kimliklerini yükle.
  useEffect(() => {
    let mounted = true;
    void loadNotificationSettings().then((loaded) => {
      if (mounted) setSettings(loaded);
    });
    void loadReadNotificationIds().then((ids) => {
      if (mounted) setReadIdsList(ids);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Oturum açılınca yerel bildirim iznini bir kez iste.
  useEffect(() => {
    if (!uid) return;
    void ensureNotificationPermissions();
  }, [uid]);

  const showBanner = useCallback((banner: ActiveBanner) => {
    if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    setActiveBanner(banner);
    bannerTimerRef.current = setTimeout(() => {
      setActiveBanner(null);
    }, 4500);
  }, []);

  const dismissBanner = useCallback(() => {
    if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    setActiveBanner(null);
  }, []);

  // Kullanıcının üye olduğu tüm seyahatlerin bildirimlerini gerçek zamanlı dinle.
  useEffect(() => {
    if (!uid) {
      initializedTripsRef.current.clear();
      seenNotifIdsRef.current.clear();
      queueMicrotask(() => {
        setByTrip({});
        setActiveBanner(null);
      });
      return undefined;
    }

    const tripUnsubs = new Map<string, Unsubscribe>();

    const unsubscribeTrips = subscribeToTrips(
      uid,
      (trips) => {
        const activeIds = new Set(trips.map((t) => t.id));

        // Artık üye olunmayan veya silinen seyahatlerin dinleyicilerini kapat.
        for (const [tripId, unsub] of tripUnsubs.entries()) {
          if (!activeIds.has(tripId)) {
            unsub();
            tripUnsubs.delete(tripId);
            initializedTripsRef.current.delete(tripId);
            setByTrip((prev) => {
              const next = { ...prev };
              delete next[tripId];
              return next;
            });
          }
        }

        // Yeni seyahatler için bildirim dinleyicisi başlat.
        for (const trip of trips) {
          if (tripUnsubs.has(trip.id)) continue;

          const unsub = subscribeToTripNotifications(
            trip.id,
            (items) => {
              const isInitialized = initializedTripsRef.current.has(trip.id);

              if (!isInitialized) {
                items.forEach((item) => seenNotifIdsRef.current.add(item.id));
                initializedTripsRef.current.add(trip.id);
              } else {
                const currentSettings = settingsRef.current;
                for (const item of items) {
                  if (seenNotifIdsRef.current.has(item.id)) continue;
                  seenNotifIdsRef.current.add(item.id);

                  if (item.actorId === uid) continue;
                  if (!shouldNotifyForType(item.type, currentSettings)) continue;

                  const notifTitle = `${item.tripTitle} · ${item.title}`;
                  showBanner({
                    id: item.id,
                    tripId: item.tripId,
                    type: item.type,
                    title: notifTitle,
                    body: item.body,
                  });
                  void triggerLocalNotification(
                    notifTitle,
                    item.body,
                    { tripId: item.tripId, type: item.type },
                    currentSettings.soundEnabled,
                  );
                }
              }

              setByTrip((prev) => ({ ...prev, [trip.id]: items }));
            },
            () => {
              // İzin/ağ hatası durumunda diğer seyahat dinleyicilerini bozma.
            },
          );

          tripUnsubs.set(trip.id, unsub);
        }
      },
      () => {
        // Seyahat listesi hatası zaten ilgili ekranda gösterilir.
      },
    );

    return () => {
      unsubscribeTrips();
      for (const unsub of tripUnsubs.values()) {
        unsub();
      }
      tripUnsubs.clear();
    };
  }, [uid, showBanner]);

  const notifications = useMemo(() => {
    const all = Object.values(byTrip).flat();
    return all.sort((a, b) => getTimestampMillis(b) - getTimestampMillis(a));
  }, [byTrip]);

  const readIds = useMemo(() => new Set(readIdsList), [readIdsList]);

  const unreadCount = useMemo(
    () =>
      notifications.filter((n) => n.actorId !== uid && !readIds.has(n.id)).length,
    [notifications, readIds, uid],
  );

  const updateSettings = useCallback(async (patch: Partial<NotificationSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      void saveNotificationSettings(next);
      return next;
    });
    if (patch.enabled) {
      await ensureNotificationPermissions();
    }
  }, []);

  const markAsRead = useCallback((id: string) => {
    setReadIdsList((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      void saveReadNotificationIds(next);
      return next;
    });
  }, []);

  const markAllAsRead = useCallback(() => {
    const allIds = notifications.map((n) => n.id);
    setReadIdsList((prev) => {
      const merged = Array.from(new Set([...prev, ...allIds]));
      void saveReadNotificationIds(merged);
      return merged;
    });
  }, [notifications]);

  const sendTestNotification = useCallback(async () => {
    const title = 'FRIMAP · Test Bildirimi';
    const body = 'Seyahatindeki güncellemeler ve sohbet mesajları bu şekilde görünecek!';
    showBanner({
      id: `test-${Date.now()}`,
      tripId: '',
      type: 'trip_updated',
      title,
      body,
    });
    await triggerLocalNotification(title, body, undefined, settingsRef.current.soundEnabled);
  }, [showBanner]);

  const value = useMemo<NotificationContextValue>(
    () => ({
      notifications,
      unreadCount,
      readIds,
      settings,
      updateSettings,
      markAsRead,
      markAllAsRead,
      activeBanner,
      dismissBanner,
      sendTestNotification,
    }),
    [
      notifications,
      unreadCount,
      readIds,
      settings,
      updateSettings,
      markAsRead,
      markAllAsRead,
      activeBanner,
      dismissBanner,
      sendTestNotification,
    ],
  );

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export function useNotifications(): NotificationContextValue {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotifications, NotificationProvider içinde kullanılmalıdır.');
  return ctx;
}
