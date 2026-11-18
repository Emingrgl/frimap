import { env, hasOrsKey } from '../config/env';
import type { LatLng } from '../types';
import type { RoadRoute } from '../types/transport';
import { haversineKm, simplifyEncodedPolyline } from '../utils/geo';

const ORS_URL = 'https://api.openrouteservice.org/v2/directions/driving-car';
const OSRM_URL = 'https://router.project-osrm.org/route/v1/driving';
const TIMEOUT_MS = 15000;

/** Bu mesafenin üzerindeki çiftlerde dolambaç kontrolü yapılır. */
const DETOUR_CHECK_MIN_KM = 50;
/** Karayolu, kuş uçuşunun bu katından uzunsa "gerçek karayolu bağlantısı yok" sayılır. */
const MAX_DETOUR_RATIO = 3;

const UNAVAILABLE_NETWORK: RoadRoute = {
  status: 'unavailable',
  message: 'Rota servisine ulaşılamadı. İnternet bağlantını kontrol et.',
};

const UNAVAILABLE_BAD_RESPONSE: RoadRoute = {
  status: 'unavailable',
  message: 'Rota servisinden geçersiz yanıt alındı.',
};

interface HttpResult {
  ok: boolean;
  status: number;
  body: unknown;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

async function request(url: string, init: RequestInit, signal?: AbortSignal): Promise<HttpResult> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const forwardAbort = () => controller.abort();
  signal?.addEventListener('abort', forwardAbort);

  try {
    const response = await fetch(url, { ...init, signal: controller.signal });
    let body: unknown = null;
    try {
      body = await response.json();
    } catch {
      body = null;
    }
    return { ok: response.ok, status: response.status, body };
  } finally {
    clearTimeout(timeoutId);
    signal?.removeEventListener('abort', forwardAbort);
  }
}

function firstRoute(body: unknown): Record<string, unknown> | null {
  if (!isRecord(body) || !Array.isArray(body.routes)) return null;
  const first: unknown = body.routes[0];
  return isRecord(first) ? first : null;
}

/** Sağlayıcı yanıtını ortak biçime çevirir; dolambaç kontrolünü uygular. */
function finalize(
  distanceM: unknown,
  durationS: unknown,
  geometry: unknown,
  source: 'ors' | 'osrm',
  straightKm: number,
): RoadRoute | null {
  if (typeof distanceM !== 'number' || typeof durationS !== 'number' || typeof geometry !== 'string') {
    return null;
  }
  const distanceKm = distanceM / 1000;
  if (straightKm >= DETOUR_CHECK_MIN_KM && distanceKm > straightKm * MAX_DETOUR_RATIO) {
    return { status: 'none' };
  }
  return {
    status: 'ok',
    distanceKm: Math.round(distanceKm * 10) / 10,
    durationMin: Math.round(durationS / 60),
    encodedPolyline: simplifyEncodedPolyline(geometry),
    source,
  };
}

function orsErrorCode(body: unknown): number | null {
  if (!isRecord(body) || !isRecord(body.error)) return null;
  return typeof body.error.code === 'number' ? body.error.code : null;
}

async function routeWithOrs(
  from: LatLng,
  to: LatLng,
  straightKm: number,
  signal?: AbortSignal,
): Promise<RoadRoute> {
  try {
    const res = await request(
      ORS_URL,
      {
        method: 'POST',
        headers: {
          Authorization: env.orsApiKey,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          coordinates: [
            [from.lng, from.lat],
            [to.lng, to.lat],
          ],
          // Deniz aşırı rotalar "bulunamadı" dönsün; vapur/uçak önerilsin.
          options: { avoid_features: ['ferries'] },
        }),
      },
      signal,
    );

    if (res.ok) {
      const route = firstRoute(res.body);
      const summary = route && isRecord(route.summary) ? route.summary : null;
      return (
        finalize(summary?.distance, summary?.duration, route?.geometry, 'ors', straightKm) ??
        UNAVAILABLE_BAD_RESPONSE
      );
    }

    // 2004: mesafe sınırı aşıldı, 2009: rota bulunamadı, 2010: yola yakın nokta yok
    const code = orsErrorCode(res.body);
    if (code === 2004 || code === 2009 || code === 2010) return { status: 'none' };
    return { status: 'unavailable', message: `Rota servisi hata verdi (${res.status}).` };
  } catch {
    return UNAVAILABLE_NETWORK;
  }
}

async function routeWithOsrm(
  from: LatLng,
  to: LatLng,
  straightKm: number,
  signal?: AbortSignal,
): Promise<RoadRoute> {
  try {
    const url =
      `${OSRM_URL}/${from.lng},${from.lat};${to.lng},${to.lat}` +
      '?overview=full&geometries=polyline&alternatives=false&steps=false';
    const res = await request(url, { headers: { Accept: 'application/json' } }, signal);
    const code = isRecord(res.body) && typeof res.body.code === 'string' ? res.body.code : null;

    if (code === 'Ok') {
      const route = firstRoute(res.body);
      return (
        finalize(route?.distance, route?.duration, route?.geometry, 'osrm', straightKm) ??
        UNAVAILABLE_BAD_RESPONSE
      );
    }

    if (code === 'NoRoute' || code === 'NoSegment') return { status: 'none' };
    return { status: 'unavailable', message: `Rota servisi hata verdi (${res.status}).` };
  } catch {
    return UNAVAILABLE_NETWORK;
  }
}

/**
 * İki nokta arasındaki karayolu rotasını bulur. Asla hata fırlatmaz.
 * ORS anahtarı varsa önce ORS; geçici hatada (ağ, kota, anahtar) veya anahtar yoksa OSRM.
 * ORS "yol yok" derse bu kesin kabul edilir ve OSRM'e sorulmaz.
 */
export async function getRoadRoute(
  from: LatLng,
  to: LatLng,
  signal?: AbortSignal,
): Promise<RoadRoute> {
  const straightKm = haversineKm(from, to);
  if (hasOrsKey) {
    const ors = await routeWithOrs(from, to, straightKm, signal);
    if (ors.status !== 'unavailable') return ors;
  }
  return routeWithOsrm(from, to, straightKm, signal);
}
