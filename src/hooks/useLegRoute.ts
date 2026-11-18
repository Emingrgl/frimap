import { useCallback, useEffect, useState } from 'react';
import { getRoadRoute } from '../services/routingService';
import type { Stop } from '../types';
import type { RoadRoute } from '../types/transport';
import { roadFromTransit } from '../utils/transitCalculator';

/**
 * İki durak arasındaki karayolu verisi. Önbellek (Firestore'daki transitToNext) geçerliyse
 * API çağrılmaz; değilse rota servisine sorulur.
 */
export function useLegRoute(from: Stop | undefined, to: Stop | undefined) {
  const cached = from && to && from.transitToNext?.toStopId === to.id ? from.transitToNext : null;
  const hasStops = Boolean(from && to);
  const hasCache = cached !== null;
  const fromLat = from?.location.lat ?? 0;
  const fromLng = from?.location.lng ?? 0;
  const toLat = to?.location.lat ?? 0;
  const toLng = to?.location.lng ?? 0;

  const [fetched, setFetched] = useState<RoadRoute | null>(null);
  const [loading, setLoading] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!hasStops || hasCache) return undefined;
    const controller = new AbortController();
    queueMicrotask(() => {
      if (!controller.signal.aborted) {
        setLoading(true);
      }
    });

    void getRoadRoute({ lat: fromLat, lng: fromLng }, { lat: toLat, lng: toLng }, controller.signal).then(
      (result) => {
        if (controller.signal.aborted) return;
        setFetched(result);
        setLoading(false);
      },
    );

    return () => controller.abort();
  }, [hasStops, hasCache, fromLat, fromLng, toLat, toLng, attempt]);

  const refresh = useCallback(() => {
    setFetched(null);
    setAttempt((a) => a + 1);
  }, []);

  const road = cached ? roadFromTransit(cached) : fetched;

  return { road, loading: loading && !cached, refresh, fromCache: cached !== null };
}
