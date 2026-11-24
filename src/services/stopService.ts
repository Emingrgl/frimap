import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import type { DocumentData, Unsubscribe } from 'firebase/firestore';
import { getDb } from '../config/firebase';
import type { Stop, UserProfile } from '../types';
import { nextOrderAfter, planOrderForMove, sortStops } from '../utils/stops';
import type { PlaceResult } from './geocodingService';
import { emitTripNotification } from './notificationService';
import { syncTripRoutes } from './routeSyncService';
import { getTripErrorMessage } from './tripService';

/** Kurallar sayıyı sınırlayamaz; bu sınır yalnızca istemcide uygulanır. */
export const MAX_STOPS = 25;

function stopsCollection(tripId: string) {
  return collection(getDb(), 'trips', tripId, 'stops');
}

function mapStop(id: string, data: DocumentData): Stop {
  return { id, ...(data as Omit<Stop, 'id'>) };
}

function author(user: UserProfile) {
  return { uid: user.uid, name: user.displayName };
}

/**
 * Durak değişince rotaları arka planda yeniden hesaplar. Beklenmez: ekran takılmaz.
 * Başarısız olursa Ulaşım ekranı açıldığında yeniden denenir.
 */
function triggerRouteSync(tripId: string, user: UserProfile): void {
  void syncTripRoutes(tripId, user).catch((error: unknown) => {
    console.warn('Rota senkronizasyonu başarısız:', error);
  });
}

// ---------- Okuma (gerçek zamanlı) ----------
export function subscribeToStops(
  tripId: string,
  onData: (stops: Stop[]) => void,
  onError: (message: string) => void,
): Unsubscribe {
  const q = query(stopsCollection(tripId), orderBy('order'));
  return onSnapshot(
    q,
    (snap) => onData(sortStops(snap.docs.map((d) => mapStop(d.id, d.data())))),
    (error) => onError(getTripErrorMessage(error)),
  );
}

// ---------- Yazma ----------
/** Listenin sonuna yeni durak ekler. */
export async function addStop(
  tripId: string,
  place: PlaceResult,
  user: UserProfile,
  arrivalDate: string,
): Promise<void> {
  try {
    // Eşzamanlı eklemelerde doğru sırayı bulmak için güncel listeyi sunucudan oku.
    const existing = await getDocs(stopsCollection(tripId));
    if (existing.size >= MAX_STOPS) {
      throw new Error(`Bir seyahate en fazla ${MAX_STOPS} durak eklenebilir.`);
    }

    const order = nextOrderAfter(existing.docs.map((d) => ({ order: Number(d.data().order) || 0 })));

    await addDoc(stopsCollection(tripId), {
      name: place.name,
      address: place.address,
      countryCode: place.countryCode,
      location: { lat: place.lat, lng: place.lng },
      order,
      arrivalDate,
      status: 'confirmed',
      votes: [],
      transitToNext: null,
      lastModifiedBy: author(user),
    });
  } catch (error) {
    throw new Error(getTripErrorMessage(error));
  }
  triggerRouteSync(tripId, user);
  void emitTripNotification({
    tripId,
    type: 'stop_added',
    title: 'Yeni durak eklendi',
    body: `${user.displayName}, "${place.name}" durağını ekledi.`,
    actor: user,
  });
}

export async function deleteStop(
  tripId: string,
  stopId: string,
  user: UserProfile,
  stopName?: string,
): Promise<void> {
  try {
    await deleteDoc(doc(getDb(), 'trips', tripId, 'stops', stopId));
  } catch (error) {
    throw new Error(getTripErrorMessage(error));
  }
  triggerRouteSync(tripId, user);
  void emitTripNotification({
    tripId,
    type: 'stop_removed',
    title: 'Durak silindi',
    body: stopName
      ? `${user.displayName}, "${stopName}" durağını sildi.`
      : `${user.displayName} bir durağı sildi.`,
    actor: user,
  });
}

/**
 * Sürükleme sonrası sırayı kaydeder.
 * `ordered`: taşıma yapılmış liste, `movedIndex`: taşınan durağın yeni konumu.
 * Normalde yalnızca bir belge güncellenir; boşluk tükenirse tüm duraklar yeniden numaralanır.
 */
export async function reorderStop(
  tripId: string,
  ordered: Stop[],
  movedIndex: number,
  user: UserProfile,
): Promise<void> {
  try {
    const plan = planOrderForMove(ordered, movedIndex);
    if (plan.kind === 'single') {
      const moved = ordered[movedIndex];
      if (!moved) return;
      await updateDoc(doc(getDb(), 'trips', tripId, 'stops', moved.id), {
        order: plan.order,
        lastModifiedBy: author(user),
      });
    } else {
      const db = getDb();
      const batch = writeBatch(db);
      ordered.forEach((stop, i) => {
        batch.update(doc(db, 'trips', tripId, 'stops', stop.id), {
          order: plan.orders[i],
          lastModifiedBy: author(user),
        });
      });
      await batch.commit();
    }
  } catch (error) {
    throw new Error(getTripErrorMessage(error));
  }
  triggerRouteSync(tripId, user);
  void emitTripNotification({
    tripId,
    type: 'stop_reordered',
    title: 'Rota sırası güncellendi',
    body: `${user.displayName} durak sırasını değiştirdi.`,
    actor: user,
  });
}
