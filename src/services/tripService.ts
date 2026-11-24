import { FirebaseError } from 'firebase/app';
import {
  arrayRemove,
  arrayUnion,
  collection,
  deleteField,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { DocumentData, Unsubscribe } from 'firebase/firestore';
import { FIREBASE_NOT_CONFIGURED, getDb } from '../config/firebase';
import type { Trip, TripInput, UserProfile } from '../types';
import { generateInviteCode, isValidInviteCode, normalizeInviteCode } from '../utils/inviteCode';
import { emitTripNotification } from './notificationService';

/** Firestore hatalarını kullanıcıya gösterilecek Türkçe mesaja çevirir. */
export function getTripErrorMessage(error: unknown): string {
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case 'permission-denied':
        return 'Bu işlem için yetkin yok.';
      case 'unavailable':
        return 'Sunucuya ulaşılamıyor. İnternet bağlantını kontrol et.';
      case 'not-found':
        return 'Kayıt bulunamadı.';
      case 'unauthenticated':
        return 'Oturumun sona erdi. Lütfen tekrar giriş yap.';
      default:
        return `Bir hata oluştu (${error.code}).`;
    }
  }
  if (error instanceof Error) {
    if (error.message === FIREBASE_NOT_CONFIGURED) {
      return 'Firebase yapılandırılmamış. .env dosyasını kontrol et.';
    }
    return error.message;
  }
  return 'Beklenmeyen bir hata oluştu. Lütfen tekrar dene.';
}

function mapTrip(id: string, data: DocumentData): Trip {
  return { id, ...(data as Omit<Trip, 'id'>) };
}

// ---------- Okuma (gerçek zamanlı) ----------

export function subscribeToTrips(
  uid: string,
  onData: (trips: Trip[]) => void,
  onError: (message: string) => void,
): Unsubscribe {
  try {
    const q = query(collection(getDb(), 'trips'), where('collaboratorIds', 'array-contains', uid));
    return onSnapshot(
      q,
      (snap) => onData(snap.docs.map((d) => mapTrip(d.id, d.data({ serverTimestamps: 'estimate' })))),
      (error) => onError(getTripErrorMessage(error)),
    );
  } catch (error) {
    queueMicrotask(() => onError(getTripErrorMessage(error)));
    return () => {};
  }
}

export function subscribeToTrip(
  tripId: string,
  onData: (trip: Trip | null) => void,
  onError: (message: string) => void,
): Unsubscribe {
  try {
    return onSnapshot(
      doc(getDb(), 'trips', tripId),
      (snap) =>
        onData(snap.exists() ? mapTrip(snap.id, snap.data({ serverTimestamps: 'estimate' })) : null),
      (error) => onError(getTripErrorMessage(error)),
    );
  } catch (error) {
    queueMicrotask(() => onError(getTripErrorMessage(error)));
    return () => {};
  }
}

// ---------- Yazma ----------

const MAX_CODE_ATTEMPTS = 5;

/** Seyahati ve davet kodu kaydını tek bir atomik işlemde oluşturur. Yeni seyahatin id'sini döndürür. */
export async function createTrip(owner: UserProfile, input: TripInput): Promise<string> {
  try {
    const db = getDb();

    for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt += 1) {
      const code = generateInviteCode();
      const codeRef = doc(db, 'inviteCodes', code);

      // Çakışma kontrolü (çok düşük olasılık). Kural da var olan kodun üzerine yazmayı engeller.
      const existing = await getDoc(codeRef);
      if (existing.exists()) continue;

      const tripRef = doc(collection(db, 'trips'));
      const batch = writeBatch(db);
      batch.set(tripRef, {
        title: input.title.trim(),
        startDate: input.startDate,
        endDate: input.endDate,
        targetBudget: input.targetBudget,
        currency: input.currency,
        ownerId: owner.uid,
        collaboratorIds: [owner.uid],
        collaborators: { [owner.uid]: { name: owner.displayName, color: owner.color } },
        inviteCode: code,
        updatedAt: serverTimestamp(),
      });
      batch.set(codeRef, { tripId: tripRef.id, ownerId: owner.uid });
      await batch.commit();
      return tripRef.id;
    }

    throw new Error('Benzersiz davet kodu üretilemedi. Lütfen tekrar dene.');
  } catch (error) {
    throw new Error(getTripErrorMessage(error));
  }
}

export async function updateTrip(tripId: string, input: TripInput, actor?: UserProfile): Promise<void> {
  try {
    await updateDoc(doc(getDb(), 'trips', tripId), {
      title: input.title.trim(),
      startDate: input.startDate,
      endDate: input.endDate,
      targetBudget: input.targetBudget,
      currency: input.currency,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    throw new Error(getTripErrorMessage(error));
  }

  if (actor) {
    void emitTripNotification({
      tripId,
      tripTitle: input.title.trim(),
      type: 'trip_updated',
      title: 'Seyahat güncellendi',
      body: `${actor.displayName} seyahat bilgilerini güncelledi.`,
      actor,
    });
  }
}

/** Güvenlik kuralları sayfa başına en fazla 20 erişim hesapladığı için küçük parçalarla silinir. */
const DELETE_CHUNK = 20;

/** Firestore alt koleksiyonları otomatik silmez; belirtilen alt koleksiyonu parçalar halinde temizler. */
async function deleteTripSubcollection(
  tripId: string,
  subcollection: 'stops' | 'expenses' | 'messages' | 'notifications',
): Promise<void> {
  const db = getDb();
  const snap = await getDocs(collection(db, 'trips', tripId, subcollection));
  for (let i = 0; i < snap.docs.length; i += DELETE_CHUNK) {
    const batch = writeBatch(db);
    snap.docs.slice(i, i + DELETE_CHUNK).forEach((d) => batch.delete(d.ref));
    await batch.commit();
  }
}

/**
 * Seyahati, duraklarını, harcamalarını, mesajlarını, bildirimlerini ve davet kodunu siler.
 * Sıra önemli: alt koleksiyonlar önce silinir, çünkü alt koleksiyon kuralları üst seyahat belgesinin
 * var olmasına bağlıdır. Seyahat belgesi en sona bırakılır.
 */
export async function deleteTrip(trip: Trip): Promise<void> {
  try {
    await deleteTripSubcollection(trip.id, 'stops');
    await deleteTripSubcollection(trip.id, 'expenses');
    await deleteTripSubcollection(trip.id, 'messages');
    await deleteTripSubcollection(trip.id, 'notifications');

    const db = getDb();
    const batch = writeBatch(db);
    batch.delete(doc(db, 'trips', trip.id));
    batch.delete(doc(db, 'inviteCodes', trip.inviteCode));
    await batch.commit();
  } catch (error) {
    throw new Error(getTripErrorMessage(error));
  }
}

export interface JoinResult {
  tripId: string;
  alreadyMember: boolean;
}

/** 6 haneli kodla seyahate katılır. */
export async function joinTripByCode(user: UserProfile, rawCode: string): Promise<JoinResult> {
  try {
    const db = getDb();
    const code = normalizeInviteCode(rawCode);
    if (!isValidInviteCode(code)) throw new Error('Kod 6 karakterli olmalı (harf ve rakam).');

    const codeSnap = await getDoc(doc(db, 'inviteCodes', code));
    const tripId: unknown = codeSnap.exists() ? codeSnap.data().tripId : null;
    if (typeof tripId !== 'string') throw new Error('Bu kodla eşleşen bir seyahat bulunamadı.');

    const tripRef = doc(db, 'trips', tripId);

    // Zaten üye isek okuma başarılı olur. Üye değilsek kurallar okumayı reddeder.
    try {
      const existing = await getDoc(tripRef);
      if (existing.exists()) return { tripId, alreadyMember: true };
    } catch (readError) {
      if (!(readError instanceof FirebaseError) || readError.code !== 'permission-denied') {
        throw readError;
      }
    }

    try {
      await updateDoc(tripRef, {
        collaboratorIds: arrayUnion(user.uid),
        [`collaborators.${user.uid}`]: { name: user.displayName, color: user.color },
        updatedAt: serverTimestamp(),
      });
    } catch (joinError) {
      if (joinError instanceof FirebaseError && joinError.code === 'permission-denied') {
        throw new Error('Seyahate katılınamadı. Katılımcı sınırı (10 kişi) dolmuş olabilir.');
      }
      throw joinError;
    }

    void notifyMemberJoined(tripId, user);
    return { tripId, alreadyMember: false };
  } catch (error) {
    throw new Error(getTripErrorMessage(error));
  }
}

/** Katılımcı katılınca seyahat üyelerine bildirim gönderir (joinTripByCode sonrası çağrılır). */
export async function notifyMemberJoined(tripId: string, user: UserProfile): Promise<void> {
  await emitTripNotification({
    tripId,
    type: 'member_joined',
    title: 'Yeni katılımcı',
    body: `${user.displayName} seyahate katıldı.`,
    actor: user,
  });
}

/** Sahip olmayan bir üyenin seyahatten ayrılması. */
export async function leaveTrip(tripId: string, uid: string, actor?: UserProfile): Promise<void> {
  if (actor) {
    // Üye ayrılmadan hemen önce bildirim gönderilmeli (sonrasında isTripMember false olur).
    await emitTripNotification({
      tripId,
      type: 'member_left',
      title: 'Katılımcı ayrıldı',
      body: `${actor.displayName} seyahatten ayrıldı.`,
      actor,
    });
  }
  try {
    await updateDoc(doc(getDb(), 'trips', tripId), {
      collaboratorIds: arrayRemove(uid),
      [`collaborators.${uid}`]: deleteField(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    throw new Error(getTripErrorMessage(error));
  }
}
