import { haversineKm } from '../utils/geo';
import type { LatLngLike } from '../utils/geo';

export interface Port {
  name: string;
  countryCode: string;
  lat: number;
  lng: number;
}

export interface FerryRoute {
  id: string;
  a: Port;
  b: Port;
}

/**
 * Elle hazırlanmış, TAHMİNİ hat tablosu. Sefer günleri, saatleri ve fiyatları DOĞRULANMADI.
 * Hat eklemek için yeni bir kayıt yazman yeterli.
 */
export const FERRY_ROUTES: FerryRoute[] = [
  {
    id: 'istanbul-yalova',
    a: { name: 'İstanbul (Yenikapı)', countryCode: 'TR', lat: 41.003, lng: 28.951 },
    b: { name: 'Yalova', countryCode: 'TR', lat: 40.655, lng: 29.275 },
  },
  {
    id: 'istanbul-bandirma',
    a: { name: 'İstanbul (Yenikapı)', countryCode: 'TR', lat: 41.003, lng: 28.951 },
    b: { name: 'Bandırma', countryCode: 'TR', lat: 40.35, lng: 27.97 },
  },
  {
    id: 'cesme-chios',
    a: { name: 'Çeşme', countryCode: 'TR', lat: 38.32, lng: 26.3 },
    b: { name: 'Sakız Adası (Chios)', countryCode: 'GR', lat: 38.37, lng: 26.14 },
  },
  {
    id: 'kusadasi-samos',
    a: { name: 'Kuşadası', countryCode: 'TR', lat: 37.86, lng: 27.26 },
    b: { name: 'Sisam (Samos)', countryCode: 'GR', lat: 37.755, lng: 26.977 },
  },
  {
    id: 'bodrum-kos',
    a: { name: 'Bodrum', countryCode: 'TR', lat: 37.03, lng: 27.43 },
    b: { name: 'İstanköy (Kos)', countryCode: 'GR', lat: 36.893, lng: 27.289 },
  },
  {
    id: 'marmaris-rhodes',
    a: { name: 'Marmaris', countryCode: 'TR', lat: 36.85, lng: 28.27 },
    b: { name: 'Rodos', countryCode: 'GR', lat: 36.446, lng: 28.226 },
  },
  {
    id: 'ayvalik-lesbos',
    a: { name: 'Ayvalık', countryCode: 'TR', lat: 39.31, lng: 26.69 },
    b: { name: 'Midilli (Lesbos)', countryCode: 'GR', lat: 39.105, lng: 26.555 },
  },
  {
    id: 'dover-calais',
    a: { name: 'Dover', countryCode: 'GB', lat: 51.127, lng: 1.31 },
    b: { name: 'Calais', countryCode: 'FR', lat: 50.965, lng: 1.85 },
  },
  {
    id: 'helsinki-tallinn',
    a: { name: 'Helsinki', countryCode: 'FI', lat: 60.167, lng: 24.955 },
    b: { name: 'Tallinn', countryCode: 'EE', lat: 59.445, lng: 24.77 },
  },
  {
    id: 'stockholm-helsinki',
    a: { name: 'Stockholm', countryCode: 'SE', lat: 59.33, lng: 18.07 },
    b: { name: 'Helsinki', countryCode: 'FI', lat: 60.167, lng: 24.955 },
  },
  {
    id: 'bari-durres',
    a: { name: 'Bari', countryCode: 'IT', lat: 41.13, lng: 16.87 },
    b: { name: 'Dıraç (Durrës)', countryCode: 'AL', lat: 41.31, lng: 19.45 },
  },
  {
    id: 'ancona-split',
    a: { name: 'Ancona', countryCode: 'IT', lat: 43.62, lng: 13.51 },
    b: { name: 'Split', countryCode: 'HR', lat: 43.5, lng: 16.44 },
  },
  {
    id: 'piraeus-santorini',
    a: { name: 'Pire (Piraeus)', countryCode: 'GR', lat: 37.94, lng: 23.64 },
    b: { name: 'Santorini', countryCode: 'GR', lat: 36.42, lng: 25.43 },
  },
  {
    id: 'genoa-barcelona',
    a: { name: 'Cenova (Genoa)', countryCode: 'IT', lat: 44.41, lng: 8.93 },
    b: { name: 'Barselona', countryCode: 'ES', lat: 41.38, lng: 2.18 },
  },
  {
    id: 'copenhagen-oslo',
    a: { name: 'Kopenhag', countryCode: 'DK', lat: 55.69, lng: 12.6 },
    b: { name: 'Oslo', countryCode: 'NO', lat: 59.9, lng: 10.74 },
  },
];

/** Bir durağın bir limana "yakın" sayılması için azami uzaklık. */
export const FERRY_MATCH_RADIUS_KM = 35;

/** İki nokta, bir hattın iki ucuna (herhangi bir yönde) yakınsa o hattı döndürür. */
export function findFerryRoute(from: LatLngLike, to: LatLngLike): FerryRoute | null {
  let best: FerryRoute | null = null;
  let bestScore = Infinity;

  for (const route of FERRY_ROUTES) {
    const forward = haversineKm(from, route.a) + haversineKm(to, route.b);
    const backward = haversineKm(from, route.b) + haversineKm(to, route.a);
    const score = Math.min(forward, backward);

    const closeEnough =
      (haversineKm(from, route.a) <= FERRY_MATCH_RADIUS_KM &&
        haversineKm(to, route.b) <= FERRY_MATCH_RADIUS_KM) ||
      (haversineKm(from, route.b) <= FERRY_MATCH_RADIUS_KM &&
        haversineKm(to, route.a) <= FERRY_MATCH_RADIUS_KM);

    if (closeEnough && score < bestScore) {
      best = route;
      bestScore = score;
    }
  }

  return best;
}
