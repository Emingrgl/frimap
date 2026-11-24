import { useCallback, useEffect, useState } from 'react';
import { subscribeToMessages } from '../services/chatService';
import type { TripMessage } from '../types';

/** Seyahat grup sohbeti mesajlarını gerçek zamanlı dinler. */
export function useTripChat(tripId: string) {
  const [messages, setMessages] = useState<TripMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    queueMicrotask(() => {
      setLoading(true);
      setError(null);
    });

    const unsubscribe = subscribeToMessages(
      tripId,
      (data) => {
        setMessages(data);
        setLoading(false);
      },
      (err) => {
        setError(err);
        setLoading(false);
      },
    );

    return () => unsubscribe();
  }, [tripId, attempt]);

  const retry = useCallback(() => {
    setAttempt((a) => a + 1);
  }, []);

  return { messages, loading, error, retry };
}
