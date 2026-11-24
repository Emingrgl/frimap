import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from 'firebase/firestore';
import type { DocumentData, Unsubscribe } from 'firebase/firestore';
import { getDb } from '../config/firebase';
import type { TripMessage, UserProfile } from '../types';
import { emitTripNotification } from './notificationService';
import { getTripErrorMessage } from './tripService';

export const MAX_MESSAGE_LENGTH = 1000;
const MESSAGE_LIMIT = 150;

function messagesCollection(tripId: string) {
  return collection(getDb(), 'trips', tripId, 'messages');
}

function mapMessage(id: string, data: DocumentData): TripMessage {
  return {
    id,
    senderId: typeof data.senderId === 'string' ? data.senderId : '',
    senderName: typeof data.senderName === 'string' ? data.senderName : 'Katılımcı',
    senderColor: typeof data.senderColor === 'string' ? data.senderColor : '#2563EB',
    text: typeof data.text === 'string' ? data.text : '',
    createdAt: data.createdAt ?? null,
  };
}

/** Bir seyahatin sohbet mesajlarını yeniden eskiye gerçek zamanlı dinler (inverted FlatList için). */
export function subscribeToMessages(
  tripId: string,
  onData: (messages: TripMessage[]) => void,
  onError: (message: string) => void,
): Unsubscribe {
  try {
    const q = query(messagesCollection(tripId), orderBy('createdAt', 'desc'), limit(MESSAGE_LIMIT));
    return onSnapshot(
      q,
      (snap) => {
        onData(snap.docs.map((d) => mapMessage(d.id, d.data({ serverTimestamps: 'estimate' }))));
      },
      (error) => onError(getTripErrorMessage(error)),
    );
  } catch (error) {
    queueMicrotask(() => onError(getTripErrorMessage(error)));
    return () => {};
  }
}

export async function sendTripMessage(
  tripId: string,
  rawText: string,
  user: UserProfile,
): Promise<string> {
  const text = rawText.trim();
  if (!text) {
    throw new Error('Boş mesaj gönderilemez.');
  }
  if (text.length > MAX_MESSAGE_LENGTH) {
    throw new Error(`Mesaj en fazla ${MAX_MESSAGE_LENGTH} karakter olabilir.`);
  }

  try {
    const docRef = await addDoc(messagesCollection(tripId), {
      senderId: user.uid,
      senderName: user.displayName || 'Katılımcı',
      senderColor: user.color || '#2563EB',
      text,
      createdAt: serverTimestamp(),
    });
    const preview = text.length > 90 ? `${text.slice(0, 87)}...` : text;
    void emitTripNotification({
      tripId,
      type: 'chat_message',
      title: `${user.displayName} yeni mesaj gönderdi`,
      body: preview,
      actor: user,
    });
    return docRef.id;
  } catch (error) {
    throw new Error(getTripErrorMessage(error));
  }
}

export async function deleteTripMessage(tripId: string, messageId: string): Promise<void> {
  try {
    await deleteDoc(doc(getDb(), 'trips', tripId, 'messages', messageId));
  } catch (error) {
    throw new Error(getTripErrorMessage(error));
  }
}
