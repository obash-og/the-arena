import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import useAuthPrompt from './useAuthPrompt';
import useErrorHandler from './useErrorHandler';

/**
 * Custom hook for managing public access and gating authenticated actions
 * Provides a wrapper function to check authentication before executing actions
 * Task 24: Enhanced with error handling for public access
 * Requirements: 3.1, 3.2, 3.3, 3.4
 */
const usePublicAccess = () => {
  const { isAuthenticated } = useAuth();
  const { showAuthPrompt } = useAuthPrompt();
  const { handleError } = useErrorHandler();
  const navigate = useNavigate();

  /**
   * Wrapper function that checks authentication before executing an action
   * If not authenticated, redirects to login page and stores the action
   * If authenticated, executes the action immediately with error handling
   * 
   * @param {Function} action - The action to execute if authenticated
   * @param {string} actionType - Type of action for storage (like, comment, join, etc.)
   * @param {object} actionData - Data needed to execute the action later
   * @returns {Promise<boolean>} - Returns true if action was executed, false if redirect happened
   */
  const requireAuth = useCallback(async (action, actionType, actionData) => {
    // Check authentication status before action
    if (!isAuthenticated) {
      // Store the pending action for execution after login
      showAuthPrompt(actionType, actionData);
      
      // Redirect to login page
      navigate('/login');
      return false;
    }
    
    // Execute action if authenticated with error handling
    if (typeof action === 'function') {
      try {
        await action();
        return true;
      } catch (err) {
        // Handle error with context
        handleError(err, `Action: ${actionType}`, { type: actionType, data: actionData });
        return false;
      }
    }
    return true;
  }, [isAuthenticated, showAuthPrompt, handleError, navigate]);

  /**
   * Flag indicating if the current user is viewing in public mode
   * Useful for conditional rendering of UI elements
   */
  const isPublic = !isAuthenticated;

  return {
    requireAuth,
    isPublic,
    isAuthenticated,
  };
};

export default usePublicAccess;
