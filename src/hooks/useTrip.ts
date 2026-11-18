import { useCallback, useEffect, useState } from 'react';
import { subscribeToTrip } from '../services/tripService';
import type { Trip } from '../types';

/** tripId null ise dinleme yapılmaz (örn. yeni seyahat oluşturma modu). */
export function useTrip(tripId: string | null) {
  const [trip, setTrip] = useState<Trip | null>(null);
  const [loading, setLoading] = useState(Boolean(tripId));
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!tripId) {
      return undefined;
    }

    return subscribeToTrip(
      tripId,
      (next) => {
        setTrip(next);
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

  return { trip: tripId ? trip : null, loading: tripId ? loading : false, error, retry };
}
