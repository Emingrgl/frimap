import { useCallback, useEffect, useState } from 'react';
import { subscribeToExpenses } from '../services/expenseService';
import type { Expense } from '../types';

export function useExpenses(tripId: string) {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    queueMicrotask(() => {
      setLoading(true);
      setError(null);
    });

    const unsubscribe = subscribeToExpenses(
      tripId,
      (data) => {
        setExpenses(data);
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

  return { expenses, loading, error, retry };
}
