import { collection, doc, getDoc, getDocs, updateDoc, writeBatch } from 'firebase/firestore';
import { getDb } from '../config/firebase';
import type { CurrencyCode, Stop, TransitToNext, UserProfile } from '../types';
import { sortStops } from '../utils/stops';
import {
  buildTransit,
  calculateTransportOptions,
  pickDefaultMode,
  toEndpoint,
} from '../utils/transitCalculator';
import { getRoadRoute } from './routingService';
import { emitTripNotification } from './notificationService';
import { getTripErrorMessage } from './tripService';

/** Güvenlik kuralları toplu yazmada sınırlı erişim hesapladığı için küçük parçalarla yazılır. */
const WRITE_CHUNK = 20;

async function computeDefaultTransit(
  from: Stop,
  to: Stop,
  currency: CurrencyCode,
): Promise<TransitToNext | null> {
  const road = await getRoadRoute(from.location, to.location);
  // Geçici hata: önbelleğe YAZMA. Ekran açıldığında yeniden denenir.
  if (road.status === 'unavailable') return null;

  const { options } = calculateTransportOptions({
    from: toEndpoint(from),
    to: toEndpoint(to),
    road,
    currency,
  });

  const mode = pickDefaultMode(options);
  const option = options.find((o) => o.mode === mode);
  if (!option || !option.available) return null;

  return buildTransit({ toStopId: to.id, option, road, currency });
}

/**
 * Seyahatin ardışık durak çiftlerini kontrol eder; önbelleği geçersiz olan bacaklar için
 * rota hesaplayıp `transitToNext` alanına yazar. Yalnızca durağı ekleyen/silen/sıralayan
 * istemci çağırır; diğer istemciler sonucu Firestore'dan okur.
 */
export async function syncTripRoutes(tripId: string, user: UserProfile): Promise<void> {
  const db = getDb();
  const tripSnap = await getDoc(doc(db, 'trips', tripId));
  if (!tripSnap.exists()) return;

  const rawCurrency: unknown = tripSnap.data().currency;
  const currency: CurrencyCode =
    rawCurrency === 'EUR' || rawCurrency === 'USD' || rawCurrency === 'TRY' ? rawCurrency : 'TRY';

  const snap = await getDocs(collection(db, 'trips', tripId, 'stops'));
  const stops = sortStops(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Stop, 'id'>) })));

  const updates: { stopId: string; transit: TransitToNext | null }[] = [];

  for (let i = 0; i < stops.length; i += 1) {
    const stop = stops[i];
    const next = stops[i + 1];

    if (!next) {
      // Son durağın sonraki durağı yok; eski bilgi kalmışsa temizle.
      if (stop.transitToNext) updates.push({ stopId: stop.id, transit: null });
      continue;
    }

    if (stop.transitToNext?.toStopId === next.id) continue; // Önbellek geçerli

    const transit = await computeDefaultTransit(stop, next, currency);
    if (transit) updates.push({ stopId: stop.id, transit });
  }

  for (let i = 0; i < updates.length; i += WRITE_CHUNK) {
    const batch = writeBatch(db);
    updates.slice(i, i + WRITE_CHUNK).forEach((u) => {
      batch.update(doc(db, 'trips', tripId, 'stops', u.stopId), {
        transitToNext: u.transit,
        lastModifiedBy: { uid: user.uid, name: user.displayName },
      });
    });
    await batch.commit();
  }
}

/** Kullanıcının Ulaşım ekranında seçtiği modu kaydeder. */
export async function saveTransportSelection(
  tripId: string,
  stopId: string,
  transit: TransitToNext,
  user: UserProfile,
): Promise<void> {
  try {
    await updateDoc(doc(getDb(), 'trips', tripId, 'stops', stopId), {
      transitToNext: transit,
      lastModifiedBy: { uid: user.uid, name: user.displayName },
    });
    void emitTripNotification({
      tripId,
      type: 'transport_updated',
      title: 'Ulaşım güncellendi',
      body: `${user.displayName} rota ulaşım tercihini değiştirdi.`,
      actor: user,
    });
  } catch (error) {
    throw new Error(getTripErrorMessage(error));
  }
}
