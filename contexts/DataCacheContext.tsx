import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  loading: boolean;
}

interface DataCacheContextType {
  getCachedData: <T>(key: string) => CacheEntry<T> | null;
  setCachedData: <T>(key: string, data: T) => void;
  invalidateCache: (key: string) => void;
  invalidateAll: () => void;
  isCacheValid: (key: string, maxAge?: number) => boolean;
  setLoading: (key: string, loading: boolean) => void;
}

const DataCacheContext = createContext<DataCacheContextType | undefined>(undefined);

// Default cache duration: 5 minutes
const DEFAULT_CACHE_DURATION = 5 * 60 * 1000;

export function DataCacheProvider({ children }: { children: ReactNode }) {
  const [cache, setCache] = useState<Map<string, CacheEntry<any>>>(new Map());

  const getCachedData = useCallback(<T,>(key: string): CacheEntry<T> | null => {
    return cache.get(key) || null;
  }, [cache]);

  const setCachedData = useCallback(<T,>(key: string, data: T) => {
    setCache(prevCache => {
      const newCache = new Map(prevCache);
      newCache.set(key, {
        data,
        timestamp: Date.now(),
        loading: false,
      });
      return newCache;
    });
  }, []);

  const setLoading = useCallback((key: string, loading: boolean) => {
    setCache(prevCache => {
      const newCache = new Map(prevCache);
      const existing = newCache.get(key);
      if (existing) {
        newCache.set(key, { ...existing, loading });
      } else {
        newCache.set(key, { data: null, timestamp: 0, loading });
      }
      return newCache;
    });
  }, []);

  const invalidateCache = useCallback((key: string) => {
    setCache(prevCache => {
      const newCache = new Map(prevCache);
      newCache.delete(key);
      return newCache;
    });
  }, []);

  const invalidateAll = useCallback(() => {
    setCache(new Map());
  }, []);

  const isCacheValid = useCallback((key: string, maxAge: number = DEFAULT_CACHE_DURATION): boolean => {
    const entry = cache.get(key);
    if (!entry || !entry.data) return false;

    const age = Date.now() - entry.timestamp;
    return age < maxAge;
  }, [cache]);

  return (
    <DataCacheContext.Provider
      value={{
        getCachedData,
        setCachedData,
        invalidateCache,
        invalidateAll,
        isCacheValid,
        setLoading,
      }}
    >
      {children}
    </DataCacheContext.Provider>
  );
}

export function useDataCache() {
  const context = useContext(DataCacheContext);
  if (context === undefined) {
    throw new Error('useDataCache must be used within a DataCacheProvider');
  }
  return context;
}

// Hook for fetching data with cache
export function useCachedFetch<T>(
  key: string,
  fetchFn: () => Promise<T>,
  options?: {
    maxAge?: number;
    refetchOnMount?: boolean;
  }
) {
  const { getCachedData, setCachedData, isCacheValid, setLoading } = useDataCache();
  const [error, setError] = useState<Error | null>(null);

  const cachedEntry = getCachedData<T>(key);
  const isValid = isCacheValid(key, options?.maxAge);

  const fetchData = useCallback(async (force: boolean = false) => {
    // If cache is valid and not forcing, return cached data
    if (!force && isValid && cachedEntry?.data) {
      return cachedEntry.data;
    }

    setLoading(key, true);
    setError(null);

    try {
      const data = await fetchFn();
      setCachedData(key, data);
      return data;
    } catch (err) {
      setError(err as Error);
      throw err;
    } finally {
      setLoading(key, false);
    }
  }, [key, fetchFn, isValid, cachedEntry, setCachedData, setLoading]);

  return {
    data: cachedEntry?.data || null,
    loading: cachedEntry?.loading || false,
    error,
    refetch: () => fetchData(true),
    fetchIfNeeded: () => fetchData(false),
  };
}
