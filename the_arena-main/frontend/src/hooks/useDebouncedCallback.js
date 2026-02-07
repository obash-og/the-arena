import { useCallback, useRef, useEffect } from 'react';

/**
 * Custom hook for debouncing callback functions
 * Returns a debounced version of the callback that delays invoking
 * until after the specified delay has passed
 * 
 * @param {Function} callback - The function to debounce
 * @param {number} delay - Delay in milliseconds (default: 500ms)
 * @returns {Function} - The debounced callback function
 * 
 * @example
 * const handleSearch = useDebouncedCallback((searchTerm) => {
 *   searchAPI(searchTerm);
 * }, 500);
 * 
 * <input onChange={(e) => handleSearch(e.target.value)} />
 */
const useDebouncedCallback = (callback, delay = 500) => {
  const timeoutRef = useRef(null);
  const callbackRef = useRef(callback);

  // Update callback ref when callback changes
  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  // Clean up timeout on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const debouncedCallback = useCallback(
    (...args) => {
      // Clear existing timeout
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      // Set new timeout
      timeoutRef.current = setTimeout(() => {
        callbackRef.current(...args);
      }, delay);
    },
    [delay]
  );

  // Add cancel method to clear pending timeout
  debouncedCallback.cancel = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
  }, []);

  return debouncedCallback;
};

export default useDebouncedCallback;
