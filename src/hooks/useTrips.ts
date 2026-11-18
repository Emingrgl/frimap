import { useCallback, useEffect, useState } from 'react';
import { subscribeToTrips } from '../services/tripService';
import type { Trip } from '../types';

export function useTrips(uid: string | null) {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(Boolean(uid));
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!uid) {
      return undefined;
    }

    return subscribeToTrips(
      uid,
      (next) => {
        setTrips(next);
        setLoading(false);
      },
      (message) => {
        setError(message);
        setLoading(false);
      },
    );
  }, [uid, attempt]);

  const retry = useCallback(() => {
    setLoading(true);
    setError(null);
    setAttempt((a) => a + 1);
  }, []);

  return { trips: uid ? trips : [], loading: uid ? loading : false, error, retry };
}
