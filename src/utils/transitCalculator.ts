import { COST_RATES, costRegionFor } from '../data/costRates';
import type { LinearRate } from '../data/costRates';
import { findFerryRoute } from '../data/ferryRoutes';
import type { CurrencyCode, Stop, TransitToNext, TransportMode } from '../types';
import type { LegCalculation, LegEndpoint, RoadRoute, TransferOption, TransportOption } from '../types/transport';
import { convertCurrency } from './currency';
import { haversineKm } from './geo';
import { calculateTransferOptions } from './transferCalculator';

/** Kuş uçuşu mesafe bunun üzerindeyse uçak önerilir (spesifikasyon). */
export const MIN_FLIGHT_KM = 250;

/** Karayolu bu uzunluğu aşarsa ve uçak uygunsa varsayılan mod uçak olur. */
export const LONG_ROAD_KM = 600;

const BUS_TIME_FACTOR = 1.25; // spesifikasyon
const TRAIN_DISTANCE_FACTOR = 1.05;
const TRAIN_SPEED_KMH = 90;
const TRAIN_BUFFER_MIN = 30;
const FLIGHT_BUFFER_MIN = 60; // spesifikasyon
const FLIGHT_KM_PER_MIN = 12; // spesifikasyon
const FERRY_BUFFER_MIN = 45;
const FERRY_SPEED_KMH = 35;

export const MODE_ORDER: TransportMode[] = ['car', 'bus', 'train', 'flight', 'ferry'];

const round1 = (v: number) => Math.round(v * 10) / 10;
const round2 = (v: number) => Math.round(v * 100) / 100;

export function toEndpoint(stop: Stop): LegEndpoint {
  return {
    name: stop.name,
    lat: stop.location.lat,
    lng: stop.location.lng,
    countryCode: stop.countryCode,
  };
}

function unavailable(mode: TransportMode, reason: string): TransportOption {
  return {
    mode,
    available: false,
    unavailableReason: reason,
    distanceKm: 0,
    durationMin: 0,
    estimatedCost: 0,
    notes: [],
    detail: null,
  };
}

interface CalculateInput {
  from: LegEndpoint;
  to: LegEndpoint;
  road: RoadRoute;
  currency: CurrencyCode; // seyahatin para birimi
}

/** Tüm modlar için TAHMİNİ süre ve maliyet üretir. Canlı bilet verisi kullanılmaz. */
export function calculateTransportOptions({
  from,
  to,
  road,
  currency,
}: CalculateInput): LegCalculation {
  const straightKm = haversineKm(from, to);
  const rates = COST_RATES[costRegionFor(from.countryCode, to.countryCode)];
  const toTrip = (amount: number) => round2(convertCurrency(amount, rates.currency, currency));
  const linear = (rate: LinearRate, km: number) => toTrip(rate.base + rate.perKm * km);

  const roadReason =
    road.status === 'none'
      ? 'Bu iki durak arasında karayolu bağlantısı bulunamadı (deniz veya kıta geçişi).'
      : 'Rota servisine ulaşılamadı; karayolu mesafesi hesaplanamadı.';

  const options: TransportOption[] = [];

  if (road.status === 'ok') {
    options.push({
      mode: 'car',
      available: true,
      unavailableReason: null,
      distanceKm: road.distanceKm,
      durationMin: road.durationMin,
      estimatedCost: toTrip(road.distanceKm * rates.carLitersPerKm * rates.fuelPricePerLiter),
      notes: ['Yalnızca yakıt tahmini. Otoyol, köprü ve park ücretleri dahil değil.'],
      detail: null,
    });

    options.push({
      mode: 'bus',
      available: true,
      unavailableReason: null,
      distanceKm: road.distanceKm,
      durationMin: road.durationMin * BUS_TIME_FACTOR,
      estimatedCost: linear(rates.bus, road.distanceKm),
      notes: ['Bu güzergâhta doğrudan sefer olmayabilir.'],
      detail: null,
    });

    const railKm = road.distanceKm * TRAIN_DISTANCE_FACTOR;
    options.push({
      mode: 'train',
      available: true,
      unavailableReason: null,
      distanceKm: railKm,
      durationMin: (railKm / TRAIN_SPEED_KMH) * 60 + TRAIN_BUFFER_MIN,
      estimatedCost: linear(rates.train, railKm),
      notes: [
        'Bu güzergâhta tren hattı olup olmadığı doğrulanmadı. Süre ve fiyat karayolu mesafesinden türetildi.',
      ],
      detail: null,
    });
  } else {
    options.push(
      unavailable('car', roadReason),
      unavailable('bus', roadReason),
      unavailable('train', roadReason),
    );
  }

  if (straightKm > MIN_FLIGHT_KM) {
    options.push({
      mode: 'flight',
      available: true,
      unavailableReason: null,
      distanceKm: straightKm,
      durationMin: FLIGHT_BUFFER_MIN + straightKm / FLIGHT_KM_PER_MIN,
      estimatedCost: linear(rates.flight, straightKm),
      notes: ['Kuş uçuşu mesafeye göre tahmin. Havalimanı transferi ve bagaj ücreti dahil değil.'],
      detail: null,
    });
  } else {
    options.push(
      unavailable('flight', `Kuş uçuşu mesafe ${MIN_FLIGHT_KM} km altında; uçak önerilmez.`),
    );
  }

  const ferry = findFerryRoute(from, to);
  if (ferry) {
    const seaKm = haversineKm(ferry.a, ferry.b);
    options.push({
      mode: 'ferry',
      available: true,
      unavailableReason: null,
      distanceKm: seaKm,
      durationMin: FERRY_BUFFER_MIN + (seaKm / FERRY_SPEED_KMH) * 60,
      estimatedCost: linear(rates.ferry, seaKm),
      notes: [
        'Liman transferi ve araç/bagaj ücreti dahil değil.',
        'Hat tablosu elle hazırlandı; sefer günleri ve saatleri doğrulanmadı.',
      ],
      detail: `${ferry.a.name} – ${ferry.b.name}`,
    });
  } else {
    options.push(unavailable('ferry', 'Bu iki nokta arasında kayıtlı feribot hattı yok.'));
  }

  const transferOptions = calculateTransferOptions(from, to, road, currency);

  return { straightKm, currency, options, transferOptions };
}

/** Otomatik varsayılan mod. Kullanıcı Ulaşım ekranından değiştirebilir. */
export function pickDefaultMode(options: TransportOption[]): TransportMode | null {
  const get = (mode: TransportMode) => options.find((o) => o.mode === mode && o.available);
  const car = get('car');
  const flight = get('flight');
  const ferry = get('ferry');

  if (car) return car.distanceKm > LONG_ROAD_KM && flight ? 'flight' : 'car';
  if (ferry && !flight) return 'ferry';
  if (flight) return 'flight';
  if (ferry) return 'ferry';
  return null;
}

interface BuildTransitInput {
  toStopId: string;
  option: TransportOption;
  road: RoadRoute;
  currency: CurrencyCode;
}

/** Seçilen seçeneği Firestore'a yazılacak `transitToNext` nesnesine çevirir. */
export function buildTransit({
  toStopId,
  option,
  road,
  currency,
}: BuildTransitInput): TransitToNext {
  return {
    toStopId,
    mode: option.mode,
    distanceKm: round1(option.distanceKm),
    durationMin: Math.round(option.durationMin),
    estimatedCost: option.estimatedCost,
    currency,
    isEstimatedPrice: true,
    encodedPolyline: road.status === 'ok' ? road.encodedPolyline : null,
    routeSource: road.status === 'ok' ? road.source : 'haversine',
    roadDistanceKm: road.status === 'ok' ? road.distanceKm : null,
    roadDurationMin: road.status === 'ok' ? road.durationMin : null,
  };
}

interface BuildTransitFromTransferInput {
  toStopId: string;
  transfer: TransferOption;
  road: RoadRoute;
  currency: CurrencyCode;
}

/** Aktarmalı / kombine bir seçeneği Firestore'a yazılacak `transitToNext` nesnesine çevirir. */
export function buildTransitFromTransfer({
  toStopId,
  transfer,
  road,
  currency,
}: BuildTransitFromTransferInput): TransitToNext {
  return {
    toStopId,
    mode: transfer.primaryMode,
    distanceKm: transfer.totalDistanceKm,
    durationMin: transfer.totalDurationMin,
    estimatedCost: transfer.estimatedCost,
    currency,
    isEstimatedPrice: true,
    encodedPolyline: road.status === 'ok' ? road.encodedPolyline : null,
    routeSource: road.status === 'ok' ? road.source : 'haversine',
    roadDistanceKm: road.status === 'ok' ? road.distanceKm : null,
    roadDurationMin: road.status === 'ok' ? road.durationMin : null,
    isTransfer: true,
    transferSummary: transfer.title,
  };
}

/** Önbellekteki karayolu verisini tekrar RoadRoute'a çevirir (API çağrısı gerekmez). */
export function roadFromTransit(transit: TransitToNext): RoadRoute {
  if (transit.roadDistanceKm !== null && transit.roadDurationMin !== null && transit.encodedPolyline) {
    return {
      status: 'ok',
      distanceKm: transit.roadDistanceKm,
      durationMin: transit.roadDurationMin,
      encodedPolyline: transit.encodedPolyline,
      source: transit.routeSource === 'osrm' ? 'osrm' : 'ors',
    };
  }
  return { status: 'none' };
}
