import { createContext, useContext, useState, useCallback } from 'react';
import LoadingProgress from '../components/shared/LoadingProgress';

/**
 * LoadingContext
 * 
 * Global loading state management for the application.
 * Provides a centralized way to show/hide loading indicators.
 * 
 * Requirements: 1.4 - Show loading indicators for interactions
 */
const LoadingContext = createContext();

export const useLoading = () => {
  const context = useContext(LoadingContext);
  if (!context) {
    throw new Error('useLoading must be used within LoadingProvider');
  }
  return context;
};

export const LoadingProvider = ({ children }) => {
  const [loadingOperations, setLoadingOperations] = useState(new Set());

  /**
   * Start a loading operation
   */
  const startLoading = useCallback((operationId = 'default') => {
    setLoadingOperations((prev) => new Set(prev).add(operationId));
  }, []);

  /**
   * Stop a loading operation
   */
  const stopLoading = useCallback((operationId = 'default') => {
    setLoadingOperations((prev) => {
      const next = new Set(prev);
      next.delete(operationId);
      return next;
    });
  }, []);

  /**
   * Check if any operation is loading
   */
  const isLoading = loadingOperations.size > 0;

  /**
   * Check if a specific operation is loading
   */
  const isOperationLoading = useCallback(
    (operationId) => {
      return loadingOperations.has(operationId);
    },
    [loadingOperations]
  );

  /**
   * Wrap an async function with loading state
   */
  const withLoading = useCallback(
    (asyncFn, operationId = 'default') => {
      return async (...args) => {
        startLoading(operationId);
        try {
          const result = await asyncFn(...args);
          return result;
        } finally {
          stopLoading(operationId);
        }
      };
    },
    [startLoading, stopLoading]
  );

  const value = {
    isLoading,
    isOperationLoading,
    startLoading,
    stopLoading,
    withLoading,
  };

  return (
    <LoadingContext.Provider value={value}>
      <LoadingProgress isLoading={isLoading} />
      {children}
    </LoadingContext.Provider>
  );
};

export default LoadingContext;
