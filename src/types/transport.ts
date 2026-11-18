import type { CurrencyCode, TransportMode } from './index';

/** Karayolu rotası sorgusunun sonucu. */
export type RoadRoute =
  | {
      status: 'ok';
      distanceKm: number;
      durationMin: number;
      encodedPolyline: string;
      source: 'ors' | 'osrm';
    }
  /** Servis açıkça "bu iki nokta arasında karayolu yok" dedi (deniz, kıta geçişi vb.). */
  | { status: 'none' }
  /** Ağ veya servis hatası. Geçici olduğu için önbelleğe YAZILMAZ. */
  | { status: 'unavailable'; message: string };

export interface LegEndpoint {
  name: string;
  lat: number;
  lng: number;
  countryCode: string;
}

export interface TransportOption {
  mode: TransportMode;
  available: boolean;
  unavailableReason: string | null;
  distanceKm: number;
  durationMin: number;
  estimatedCost: number; // Seyahatin para biriminde, TAHMİNİ
  notes: string[];
  detail: string | null; // örn. feribot hattı adı
}

export interface LegCalculation {
  straightKm: number;
  currency: CurrencyCode;
  options: TransportOption[];
}
