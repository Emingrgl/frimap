import type { Stop, TransitToNext, TransportMode } from '../types';
import { buildArc, decodePolyline } from './geo';
import type { Coordinate } from './geo';

/** Karayolu dışındaki modların yay yüksekliği (kiriş uzunluğuna oranla). */
const ARC_CURVATURE: Record<TransportMode, number> = {
  flight: 0.32,
  ferry: 0.08,
  train: 0.06,
  car: 0,
  bus: 0,
};

export interface PlaybackLeg {
  fromStopId: string;
  mode: TransportMode;
  geometry: Coordinate[];
}

/** Bir bacağın haritada çizilecek (ve animasyonun izleyeceği) geometrisi. */
export function geometryForLeg(from: Stop, to: Stop, transit: TransitToNext): Coordinate[] {
  if ((transit.mode === 'car' || transit.mode === 'bus') && transit.encodedPolyline) {
    const decoded = decodePolyline(transit.encodedPolyline);
    if (decoded.length >= 2) return decoded;
  }
  const curvature = ARC_CURVATURE[transit.mode];
  if (curvature > 0) return buildArc(from.location, to.location, curvature);
  return [
    { latitude: from.location.lat, longitude: from.location.lng },
    { latitude: to.location.lat, longitude: to.location.lng },
  ];
}

/** Ulaşımı belirlenmiş ardışık duraklar için oynatılacak bacakları üretir. */
export function buildPlaybackLegs(stops: Stop[]): PlaybackLeg[] {
  const legs: PlaybackLeg[] = [];
  for (let i = 0; i < stops.length - 1; i += 1) {
    const from = stops[i];
    const to = stops[i + 1];
    const transit = from.transitToNext;
    if (!transit || transit.toStopId !== to.id) continue;
    legs.push({ fromStopId: from.id, mode: transit.mode, geometry: geometryForLeg(from, to, transit) });
  }
  return legs;
}
