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

/** Aktarmalı bir seyahat seçeneğinin tek bir bacağı (örn. 1. Adım: İstanbul -> Yalova Feribot). */
export interface TransferSubLeg {
  fromName: string;
  toName: string;
  mode: TransportMode;
  distanceKm: number;
  durationMin: number;
  estimatedCost: number;
  detail?: string | null;
}

/** Aktarmalı / Kombine Ulaşım Alternatifi (Gereksinim 7). */
export interface TransferOption {
  id: string;
  title: string;
  primaryMode: TransportMode;
  transferHubName: string;
  legs: TransferSubLeg[];
  totalDistanceKm: number;
  totalDurationMin: number; // Aktarma bekleme süresi dahil
  transferWaitMin: number;
  estimatedCost: number;
  badge: string; // örn. "Deniz Geçişi ile Kısayol", "Hızlı Tren Bağlantısı", "Havalimanı Aktarması"
  notes: string[];
}

export interface LegCalculation {
  straightKm: number;
  currency: CurrencyCode;
  options: TransportOption[];
  transferOptions: TransferOption[];
}
