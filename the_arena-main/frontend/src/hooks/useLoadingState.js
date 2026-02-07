import { useState, useCallback } from 'react';

/**
 * useLoadingState Hook
 * 
 * Manages loading states for async operations.
 * Provides a clean way to track loading status for multiple operations.
 * 
 * Requirements: 1.4 - Show loading indicators for interactions
 */
const useLoadingState = (initialState = {}) => {
  const [loadingStates, setLoadingStates] = useState(initialState);

  /**
   * Set loading state for a specific key
   */
  const setLoading = useCallback((key, isLoading) => {
    setLoadingStates((prev) => ({
      ...prev,
      [key]: isLoading,
    }));
  }, []);

  /**
   * Check if a specific key is loading
   */
  const isLoading = useCallback(
    (key) => {
      return loadingStates[key] || false;
    },
    [loadingStates]
  );

  /**
   * Check if any operation is loading
   */
  const isAnyLoading = useCallback(() => {
    return Object.values(loadingStates).some((state) => state === true);
  }, [loadingStates]);

  /**
   * Wrap an async function with loading state management
   */
  const withLoading = useCallback(
    (key, asyncFn) => {
      return async (...args) => {
        setLoading(key, true);
        try {
          const result = await asyncFn(...args);
          return result;
        } finally {
          setLoading(key, false);
        }
      };
    },
    [setLoading]
  );

  /**
   * Reset all loading states
   */
  const resetLoading = useCallback(() => {
    setLoadingStates({});
  }, []);

  return {
    loadingStates,
    setLoading,
    isLoading,
    isAnyLoading,
    withLoading,
    resetLoading,
  };
};

export default useLoadingState;
