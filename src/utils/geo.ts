export interface LatLngLike {
  lat: number;
  lng: number;
}

/** react-native-maps'in beklediği koordinat biçimi. */
export interface Coordinate {
  latitude: number;
  longitude: number;
}

const EARTH_RADIUS_KM = 6371;
const toRad = (deg: number) => (deg * Math.PI) / 180;

/** İki nokta arasındaki kuş uçuşu mesafe (km). */
export function haversineKm(a: LatLngLike, b: LatLngLike): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Google "encoded polyline" (1e5 hassasiyet) dizesini koordinatlara çevirir. */
export function decodePolyline(encoded: string): Coordinate[] {
  const coordinates: Coordinate[] = [];
  let index = 0;
  let lat = 0;
  let lng = 0;

  while (index < encoded.length) {
    for (let axis = 0; axis < 2; axis += 1) {
      let result = 0;
      let shift = 0;
      let byte = 0;
      do {
        byte = encoded.charCodeAt(index) - 63;
        index += 1;
        result |= (byte & 0x1f) << shift;
        shift += 5;
      } while (byte >= 0x20);

      const delta = result & 1 ? ~(result >> 1) : result >> 1;
      if (axis === 0) lat += delta;
      else lng += delta;
    }
    coordinates.push({ latitude: lat / 1e5, longitude: lng / 1e5 });
  }

  return coordinates;
}

function encodeValue(value: number): string {
  let v = value < 0 ? ~(value << 1) : value << 1;
  let out = '';
  while (v >= 0x20) {
    out += String.fromCharCode((0x20 | (v & 0x1f)) + 63);
    v >>= 5;
  }
  return out + String.fromCharCode(v + 63);
}

export function encodePolyline(points: Coordinate[]): string {
  let prevLat = 0;
  let prevLng = 0;
  let out = '';

  for (const p of points) {
    const lat = Math.round(p.latitude * 1e5);
    const lng = Math.round(p.longitude * 1e5);
    out += encodeValue(lat - prevLat) + encodeValue(lng - prevLng);
    prevLat = lat;
    prevLng = lng;
  }

  return out;
}

function perpendicularDistance(p: Coordinate, a: Coordinate, b: Coordinate): number {
  const dx = b.longitude - a.longitude;
  const dy = b.latitude - a.latitude;
  if (dx === 0 && dy === 0) {
    return Math.hypot(p.longitude - a.longitude, p.latitude - a.latitude);
  }
  const t = Math.max(
    0,
    Math.min(
      1,
      ((p.longitude - a.longitude) * dx + (p.latitude - a.latitude) * dy) / (dx * dx + dy * dy),
    ),
  );
  return Math.hypot(p.longitude - (a.longitude + t * dx), p.latitude - (a.latitude + t * dy));
}

/** Douglas–Peucker (yinelemesiz). Tolerans derece cinsindendir (0.003 ≈ 300 m). */
export function simplifyCoordinates(points: Coordinate[], toleranceDeg: number): Coordinate[] {
  if (points.length <= 2) return points;
  const keep = new Uint8Array(points.length);
  keep[0] = 1;
  keep[points.length - 1] = 1;
  const stack: [number, number][] = [[0, points.length - 1]];

  while (stack.length > 0) {
    const range = stack.pop();
    if (!range) break;
    const [start, end] = range;
    let maxDistance = 0;
    let maxIndex = -1;

    for (let i = start + 1; i < end; i += 1) {
      const d = perpendicularDistance(points[i], points[start], points[end]);
      if (d > maxDistance) {
        maxDistance = d;
        maxIndex = i;
      }
    }

    if (maxIndex !== -1 && maxDistance > toleranceDeg) {
      keep[maxIndex] = 1;
      stack.push([start, maxIndex], [maxIndex, end]);
    }
  }

  return points.filter((_, i) => keep[i] === 1);
}

/** Uzun rotaların Firestore'a büyük yazılmaması için polyline'ı sadeleştirir. */
export function simplifyEncodedPolyline(encoded: string, toleranceDeg = 0.003): string {
  const points = decodePolyline(encoded);
  if (points.length <= 2) return encoded;
  return encodePolyline(simplifyCoordinates(points, toleranceDeg));
}

/**
 * İki nokta arasında zarif bir yay üretir (ikinci derece Bézier, enlem/boylam düzleminde).
 * curvature: kontrol noktasının kirişe oranla sapması (yayın en yüksek noktası bunun yarısı kadardır).
 * Yay her zaman kuzeye doğru kabarır.
 */
export function buildArc(
  from: LatLngLike,
  to: LatLngLike,
  curvature: number,
  segments = 48,
): Coordinate[] {
  const dLat = to.lat - from.lat;
  const dLng = to.lng - from.lng;
  const sign = dLng >= 0 ? 1 : -1;
  const controlLng = (from.lng + to.lng) / 2 + sign * curvature * -dLat;
  const controlLat = (from.lat + to.lat) / 2 + sign * curvature * dLng;

  const points: Coordinate[] = [];
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    const u = 1 - t;
    points.push({
      latitude: u * u * from.lat + 2 * u * t * controlLat + t * t * to.lat,
      longitude: u * u * from.lng + 2 * u * t * controlLng + t * t * to.lng,
    });
  }
  return points;
}

/** Bir çizgiyi, uzunluğuna göre eşit aralıklı tam `count` noktaya yeniden örnekler. */
export function resampleByDistance(points: Coordinate[], count: number): Coordinate[] {
  const first = points[0];
  if (!first) return [];
  if (points.length === 1 || count < 2) return Array.from({ length: Math.max(count, 1) }, () => first);

  const meanLat = points.reduce((sum, p) => sum + p.latitude, 0) / points.length;
  const lngScale = Math.cos(toRad(meanLat));
  const cumulative: number[] = [0];

  for (let i = 1; i < points.length; i += 1) {
    const prev = points[i - 1];
    const curr = points[i];
    cumulative.push(
      cumulative[i - 1] +
        Math.hypot((curr.longitude - prev.longitude) * lngScale, curr.latitude - prev.latitude),
    );
  }

  const total = cumulative[cumulative.length - 1];
  if (total === 0) return Array.from({ length: count }, () => first);

  const result: Coordinate[] = [];
  let segment = 1;

  for (let i = 0; i < count; i += 1) {
    const target = (total * i) / (count - 1);
    while (segment < cumulative.length - 1 && cumulative[segment] < target) segment += 1;
    const startDistance = cumulative[segment - 1];
    const endDistance = cumulative[segment];
    const t =
      endDistance === startDistance ? 0 : (target - startDistance) / (endDistance - startDistance);
    const a = points[segment - 1];
    const b = points[segment];
    result.push({
      latitude: a.latitude + (b.latitude - a.latitude) * t,
      longitude: a.longitude + (b.longitude - a.longitude) * t,
    });
  }

  return result;
}
