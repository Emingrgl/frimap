import { EUROPE_TR_BBOX_PARAM, isSupportedCountry } from '../constants/region';

export interface PlaceResult {
  id: string;
  name: string;
  address: string;
  countryCode: string; // ISO 3166-1 alpha-2, büyük harf
  lat: number;
  lng: number;
}

interface PhotonProperties {
  osm_id?: number;
  osm_type?: string;
  name?: string;
  street?: string;
  housenumber?: string;
  district?: string;
  city?: string;
  state?: string;
  country?: string;
  countrycode?: string;
}

interface PhotonFeature {
  geometry?: { coordinates?: number[] };
  properties?: PhotonProperties;
}

interface PhotonResponse {
  features?: PhotonFeature[];
}

const BASE_URL = 'https://photon.komoot.io';
const TIMEOUT_MS = 8000;
const MAX_RESULTS = 8;
const ABORTED_MESSAGE = 'REQUEST_ABORTED';

/** İstek, çağıran tarafından iptal edildiyse (örn. yeni arama başladı) true döner. */
export function isAbortedError(error: unknown): boolean {
  return error instanceof Error && error.message === ABORTED_MESSAGE;
}

async function fetchPhoton(url: string, signal?: AbortSignal): Promise<PhotonResponse> {
  const controller = new AbortController();
  let timedOut = false;
  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, TIMEOUT_MS);
  const forwardAbort = () => controller.abort();
  signal?.addEventListener('abort', forwardAbort);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
      throw new Error(
        response.status === 429
          ? 'Çok fazla arama yapıldı. Biraz bekleyip tekrar dene.'
          : `Konum servisi hata verdi (${response.status}).`,
      );
    }
    return (await response.json()) as PhotonResponse;
  } catch (error) {
    if (signal?.aborted) throw new Error(ABORTED_MESSAGE);
    if (timedOut) throw new Error('Konum servisi zamanında yanıt vermedi. Tekrar dene.');
    if (error instanceof TypeError) throw new Error('Ağ hatası. İnternet bağlantını kontrol et.');
    if (error instanceof SyntaxError) throw new Error('Konum servisinden geçersiz yanıt alındı.');
    if (error instanceof Error) throw error;
    throw new Error('Konum araması başarısız oldu.');
  } finally {
    clearTimeout(timeoutId);
    signal?.removeEventListener('abort', forwardAbort);
  }
}

function buildAddress(p: PhotonProperties, name: string): string {
  const street = p.street ? `${p.street}${p.housenumber ? ` ${p.housenumber}` : ''}` : undefined;
  const parts = [street, p.district, p.city, p.state, p.country].filter(
    (part): part is string => Boolean(part) && part !== name,
  );
  return [...new Set(parts)].join(', ');
}

function toPlace(feature: PhotonFeature): PlaceResult | null {
  const p = feature.properties;
  const coords = feature.geometry?.coordinates;
  if (!p || !coords || coords.length < 2) return null;

  const [lng, lat] = coords;
  if (typeof lat !== 'number' || typeof lng !== 'number') return null;

  const countryCode = (p.countrycode ?? '').toUpperCase();
  if (!isSupportedCountry(countryCode)) return null;

  const name = p.name ?? p.street ?? p.city;
  if (!name) return null;

  return {
    id: `${p.osm_type ?? 'X'}${p.osm_id ?? `${lat},${lng}`}`,
    name,
    address: buildAddress(p, name),
    countryCode,
    lat,
    lng,
  };
}

/** Türkiye ve Avrupa içinde yer arar. Dil parametresi gönderilmez (Photon varsayılanı). */
export async function searchPlaces(query: string, signal?: AbortSignal): Promise<PlaceResult[]> {
  const url = `${BASE_URL}/api/?q=${encodeURIComponent(query)}&limit=10&bbox=${EUROPE_TR_BBOX_PARAM}`;
  const data = await fetchPhoton(url, signal);

  const seen = new Set<string>();
  const results: PlaceResult[] = [];
  for (const feature of data.features ?? []) {
    const place = toPlace(feature);
    if (place && !seen.has(place.id)) {
      seen.add(place.id);
      results.push(place);
    }
  }
  return results.slice(0, MAX_RESULTS);
}

/** Bir koordinata en yakın yeri bulur. Kapsam dışındaysa veya bulunamazsa null döner. */
export async function reverseGeocode(
  lat: number,
  lng: number,
  signal?: AbortSignal,
): Promise<PlaceResult | null> {
  const url = `${BASE_URL}/reverse?lon=${lng}&lat=${lat}&limit=1`;
  const data = await fetchPhoton(url, signal);
  const first = data.features?.[0];
  return first ? toPlace(first) : null;
}
