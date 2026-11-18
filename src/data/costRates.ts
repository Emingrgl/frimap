import type { CurrencyCode } from '../types';

/**
 * TAHMİNİ maliyet katsayıları. Canlı bilet fiyatı DEĞİLDİR.
 *
 * Kaynak durumu:
 * - TR otobüs, TR uçak ve araç formülü: proje spesifikasyonundan.
 * - TR yakıt fiyatı: Kasım 2026 başı haberlerinden yaklaşık değer (hızlı değişir).
 * - Diğer her şey (Avrupa katsayıları, tren, feribot, Avrupa yakıtı): YER TUTUCU tahmin.
 * Kendi araştırmanla güncelle ve README'de "tahmini" olarak belirt.
 */
export type CostRegion = 'TR' | 'WEST' | 'EAST';

export interface LinearRate {
  base: number;
  perKm: number;
}

export interface RegionRates {
  currency: CurrencyCode; // Katsayıların para birimi
  fuelPricePerLiter: number;
  carLitersPerKm: number; // 0.07 = 100 km'de 7 litre
  bus: LinearRate;
  train: LinearRate;
  flight: LinearRate;
  ferry: LinearRate;
}

export const COST_RATES: Record<CostRegion, RegionRates> = {
  TR: {
    currency: 'TRY',
    fuelPricePerLiter: 72,
    carLitersPerKm: 0.07,
    bus: { base: 200, perKm: 1.35 },
    train: { base: 150, perKm: 1.1 }, // yer tutucu
    flight: { base: 950, perKm: 2.1 },
    ferry: { base: 100, perKm: 3 }, // yer tutucu
  },
  WEST: {
    currency: 'EUR',
    fuelPricePerLiter: 1.75, // yer tutucu
    carLitersPerKm: 0.07,
    bus: { base: 5, perKm: 0.06 },
    train: { base: 8, perKm: 0.12 },
    flight: { base: 35, perKm: 0.07 },
    ferry: { base: 20, perKm: 0.5 },
  },
  EAST: {
    currency: 'EUR',
    fuelPricePerLiter: 1.5, // yer tutucu
    carLitersPerKm: 0.07,
    bus: { base: 4, perKm: 0.045 },
    train: { base: 6, perKm: 0.08 },
    flight: { base: 30, perKm: 0.06 },
    ferry: { base: 20, perKm: 0.4 },
  },
};

/** Batı ve Kuzey Avrupa (kaba sınıflandırma). Listede olmayanlar "EAST" sayılır. */
const WEST_CODES: ReadonlySet<string> = new Set([
  'AD', 'AT', 'BE', 'CH', 'DE', 'DK', 'ES', 'FI', 'FR', 'GB', 'IE', 'IS',
  'IT', 'LI', 'LU', 'MC', 'MT', 'NL', 'NO', 'PT', 'SE', 'SM', 'VA',
]);

/**
 * İki durağın ülkelerine göre kullanılacak katsayı bölgesi.
 * Her iki uç TR ise TR; uçlardan biri Batı Avrupa ise WEST; aksi halde EAST.
 */
export function costRegionFor(fromCountry: string, toCountry: string): CostRegion {
  const a = fromCountry.toUpperCase();
  const b = toCountry.toUpperCase();
  if (a === 'TR' && b === 'TR') return 'TR';
  if (WEST_CODES.has(a) || WEST_CODES.has(b)) return 'WEST';
  return 'EAST';
}
