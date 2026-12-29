import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '../services/api';
import { HistoryItem } from '../types/writing';

export function useHistory() {
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const fetchHistory = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await api.getHistory(100, 0);
      setItems(data.items);
      setTotal(data.total);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to load your writing history.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchHistory();
  }, [fetchHistory]);

  const deleteItem = useCallback(async (id: number) => {
    setDeletingId(id);
    setError(null);
    try {
      await api.deleteHistory(id);
      setItems((prev) => prev.filter((item) => item.id !== id));
      setTotal((prev) => Math.max(0, prev - 1));
      return true;
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Could not delete this history entry.'
      );
      return false;
    } finally {
      setDeletingId(null);
    }
  }, []);

  return {
    items,
    total,
    isLoading,
    error,
    deletingId,
    refresh: fetchHistory,
    deleteItem,
  };
}
