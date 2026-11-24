import { useCallback, useEffect, useState } from 'react';
import { fetchStopWeather } from '../services/weatherService';
import type { Stop } from '../types';
import type { StopWeather } from '../types/weather';

export function useTripWeather(stops: Stop[]) {
  const [weatherMap, setWeatherMap] = useState<Record<string, StopWeather>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const stopsKey = stops.map((s) => `${s.id}-${s.arrivalDate}-${s.location.lat},${s.location.lng}`).join('|');

  useEffect(() => {
    if (stops.length === 0) {
      queueMicrotask(() => {
        setWeatherMap({});
        setLoading(false);
        setError(null);
      });
      return undefined;
    }

    const controller = new AbortController();
    queueMicrotask(() => {
      if (!controller.signal.aborted) {
        setLoading(true);
        setError(null);
      }
    });

    const forceRefresh = attempt > 0;
    const promises = stops.map((stop) =>
      fetchStopWeather(stop, controller.signal, forceRefresh)
        .then((data) => ({ stopId: stop.id, data }))
        .catch(() => null),
    );

    Promise.all(promises).then((results) => {
      if (controller.signal.aborted) return;
      const nextMap: Record<string, StopWeather> = {};
      let failedCount = 0;

      results.forEach((res) => {
        if (res) {
          nextMap[res.stopId] = res.data;
        } else {
          failedCount += 1;
        }
      });

      setWeatherMap(nextMap);
      setLoading(false);
      if (failedCount === stops.length && stops.length > 0) {
        setError('Hava durumu verisi alınamadı. İnternet bağlantınızı kontrol edin.');
      }
    });

    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stopsKey, attempt]);

  const refresh = useCallback(() => {
    setAttempt((a) => a + 1);
  }, []);

  return { weatherMap, loading, error, refresh };
}
