import { useState, useCallback } from 'react';
import { shouldShowAuthPrompt, logError } from '../utils/errorHandler';
import useAuthPrompt from './useAuthPrompt';
import { useAuth } from '../contexts/AuthContext';

/**
 * Custom hook for handling errors in public access context
 * Task 24: Implement error handling for public access
 * Requirements: 3.1, 3.2, 3.3, 3.4
 * 
 * Provides error state management and automatic handling of auth-related errors
 */
const useErrorHandler = () => {
  const [error, setError] = useState(null);
  const { showAuthPrompt } = useAuthPrompt();
  const { isAuthenticated } = useAuth();

  /**
   * Handle an error with appropriate action
   * - Shows auth prompt for 401 on public pages
   * - Stores error for display
   * - Logs error for debugging
   * 
   * @param {object} err - Error object from API
   * @param {string} context - Context where error occurred
   * @param {object} actionData - Data for pending action (if auth required)
   */
  const handleError = useCallback((err, context = 'Unknown', actionData = null) => {
    // Log error for debugging
    logError(err, context);

    // Check if we should show auth prompt
    const isPublicPage = !isAuthenticated;
    if (shouldShowAuthPrompt(err, isPublicPage) && actionData) {
      // Show auth prompt instead of error message
      showAuthPrompt(actionData.type, actionData.data);
      return;
    }

    // Store error for display
    setError(err);
  }, [isAuthenticated, showAuthPrompt]);

  /**
   * Clear the current error
   */
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  /**
   * Wrap an async function with error handling
   * 
   * @param {function} fn - Async function to wrap
   * @param {string} context - Context for error logging
   * @param {object} actionData - Data for pending action (if auth required)
   * @returns {function} Wrapped function
   */
  const withErrorHandling = useCallback((fn, context, actionData = null) => {
    return async (...args) => {
      try {
        clearError();
        return await fn(...args);
      } catch (err) {
        handleError(err, context, actionData);
        throw err; // Re-throw so caller can handle if needed
      }
    };
  }, [handleError, clearError]);

  /**
   * Handle error from a promise
   * Useful for handling errors in useEffect or event handlers
   * 
   * @param {Promise} promise - Promise to handle
   * @param {string} context - Context for error logging
   * @param {object} actionData - Data for pending action (if auth required)
   * @returns {Promise} Original promise
   */
  const handlePromise = useCallback((promise, context, actionData = null) => {
    return promise.catch(err => {
      handleError(err, context, actionData);
      throw err;
    });
  }, [handleError]);

  return {
    error,
    setError,
    clearError,
    handleError,
    withErrorHandling,
    handlePromise,
  };
};

export default useErrorHandler;
