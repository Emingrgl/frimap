import { useCallback, useEffect, useState } from 'react';
import { subscribeToStops } from '../services/stopService';
import type { Stop } from '../types';

/** Bir seyahatin duraklarını gerçek zamanlı dinler. */
export function useStops(tripId: string) {
  const [stops, setStops] = useState<Stop[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    return subscribeToStops(
      tripId,
      (next) => {
        setStops(next);
        setLoading(false);
      },
      (message) => {
        setError(message);
        setLoading(false);
      },
    );
  }, [tripId, attempt]);

  const retry = useCallback(() => {
    setLoading(true);
    setError(null);
    setAttempt((a) => a + 1);
  }, []);

  return { stops, loading, error, retry };
}
