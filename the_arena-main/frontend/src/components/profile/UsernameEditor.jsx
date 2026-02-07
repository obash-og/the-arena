import { useState, useEffect, useCallback } from 'react';
import useDebounce from '../../hooks/useDebounce';
import api from '../../services/api';
import Input from '../shared/Input';
import Button from '../shared/Button';
import toast from '../../utils/toast';

/**
 * UsernameEditor Component
 * 
 * Allows users to edit their username with real-time validation,
 * availability checking, and rate limiting enforcement.
 * 
 * Features:
 * - Real-time format validation
 * - Debounced availability checking (500ms)
 * - Character count display (3-30 chars)
 * - Rate limiting UI (30-day cooldown)
 * - Countdown timer for next available change
 * - Loading states and error handling
 */
const UsernameEditor = ({ 
  currentUsername, 
  canChange, 
  nextChangeAvailable,
  usernameChangeCount = 0,
  onUsernameUpdate 
}) => {
  const [username, setUsername] = useState(currentUsername || '');
  const [isAvailable, setIsAvailable] = useState(null);
  const [isChecking, setIsChecking] = useState(false);
  const [error, setError] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  
  const debouncedUsername = useDebounce(username, 500);

  // Calculate time remaining until next change
  useEffect(() => {
    if (!canChange && nextChangeAvailable) {
      const updateTimeRemaining = () => {
        const now = new Date();
        const nextChange = new Date(nextChangeAvailable);
        const diff = nextChange - now;

        if (diff <= 0) {
          setTimeRemaining('');
          return;
        }

        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

        if (days > 0) {
          setTimeRemaining(`${days} day${days !== 1 ? 's' : ''}, ${hours} hour${hours !== 1 ? 's' : ''}`);
        } else if (hours > 0) {
          setTimeRemaining(`${hours} hour${hours !== 1 ? 's' : ''}, ${minutes} minute${minutes !== 1 ? 's' : ''}`);
        } else {
          setTimeRemaining(`${minutes} minute${minutes !== 1 ? 's' : ''}`);
        }
      };

      updateTimeRemaining();
      const interval = setInterval(updateTimeRemaining, 60000); // Update every minute

      return () => clearInterval(interval);
    }
  }, [canChange, nextChangeAvailable]);

  // Validate username format
  const validateFormat = useCallback((value) => {
    if (!value || value.length === 0) {
      return 'Username is required';
    }
    if (value.length < 3) {
      return 'Username must be at least 3 characters';
    }
    if (value.length > 30) {
      return 'Username must be 30 characters or less';
    }
    if (!/^[a-zA-Z0-9_-]+$/.test(value)) {
      return 'Username can only contain letters, numbers, underscores, and hyphens';
    }
    return null;
  }, []);

  // Check username availability
  const checkAvailability = useCallback(async (value) => {
    // Skip if same as current username
    if (value === currentUsername) {
      setIsAvailable(null);
      setError('');
      return;
    }

    // Validate format first
    const formatError = validateFormat(value);
    if (formatError) {
      setError(formatError);
      setIsAvailable(false);
      return;
    }

    setIsChecking(true);
    setError('');

    try {
      const response = await api.get('/users/username/check/', {
        params: { username: value }
      });

      if (response.data.available) {
        setIsAvailable(true);
        setError('');
        setStatusMessage(`Username ${value} is available`);
      } else {
        setIsAvailable(false);
        const errorMsg = response.data.message || 'Username is already taken';
        setError(errorMsg);
        setStatusMessage(errorMsg);
      }
    } catch (err) {
      setIsAvailable(false);
      const errorMsg = err.message || 'Failed to check availability';
      setError(errorMsg);
      setStatusMessage(errorMsg);
    } finally {
      setIsChecking(false);
    }
  }, [currentUsername, validateFormat]);

  // Check availability when debounced username changes
  useEffect(() => {
    if (debouncedUsername && debouncedUsername !== currentUsername) {
      checkAvailability(debouncedUsername);
    }
  }, [debouncedUsername, currentUsername, checkAvailability]);

  // Handle username input change
  const handleChange = (e) => {
    const value = e.target.value;
    setUsername(value);
    setIsAvailable(null);
    setStatusMessage('');
    
    // Immediate format validation
    const formatError = validateFormat(value);
    if (formatError) {
      setError(formatError);
      setStatusMessage(formatError);
    } else {
      setError('');
      setStatusMessage('Checking username availability...');
    }
  };

  // Handle username update
  const handleUpdate = async () => {
    if (!canChange) {
      toast.error('You cannot change your username yet');
      return;
    }

    if (username === currentUsername) {
      toast.info('Username is unchanged');
      return;
    }

    if (!isAvailable) {
      toast.error('Please choose an available username');
      return;
    }

    setIsUpdating(true);

    try {
      const response = await api.patch('/users/me/username/', {
        username: username
      });

      toast.success('Username updated successfully!');
      setStatusMessage(`Username successfully changed to ${username}`);
      
      // Call parent callback to update user data
      if (onUsernameUpdate) {
        onUsernameUpdate(response.data);
      }
    } catch (err) {
      const errorMessage = err.message || 'Failed to update username';
      setError(errorMessage);
      setStatusMessage(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsUpdating(false);
    }
  };

  // Handle keyboard events
  const handleKeyDown = (e) => {
    // Submit on Enter key
    if (e.key === 'Enter' && canSave) {
      e.preventDefault();
      handleUpdate();
    }
  };

  // Character count
  const charCount = username.length;
  const isValidLength = charCount >= 3 && charCount <= 30;

  // Determine if save button should be enabled
  const canSave = canChange && 
                  isAvailable === true && 
                  username !== currentUsername && 
                  !isUpdating &&
                  !isChecking;

  return (
    <div className="space-y-4">
      {/* Screen reader announcements */}
      <div 
        role="status" 
        aria-live="polite" 
        aria-atomic="true"
        className="sr-only"
      >
        {statusMessage}
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <label 
            htmlFor="username" 
            className="block text-sm font-medium text-gray-700 dark:text-gray-300"
          >
            Username
          </label>
          <span 
            className={`text-xs ${
              isValidLength 
                ? 'text-gray-500 dark:text-gray-400' 
                : 'text-error-light dark:text-error-dark'
            }`}
            aria-label={`Character count: ${charCount} of 30`}
          >
            {charCount}/30
          </span>
        </div>

        <div className="relative">
          <input
            type="text"
            id="username"
            name="username"
            value={username}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            disabled={!canChange || isUpdating}
            maxLength={30}
            className={`w-full px-4 py-2.5 rounded-lg border transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px] text-base ${
              error
                ? 'border-error-light focus:border-error-light focus:ring-error-light dark:border-error-dark dark:focus:border-error-dark dark:focus:ring-error-dark'
                : 'border-gray-300 focus:border-primary-500 focus:ring-primary-500 dark:border-gray-600 dark:focus:border-primary-400 dark:focus:ring-primary-400'
            } bg-white text-gray-900 dark:bg-gray-800 dark:text-white`}
            aria-describedby={error ? 'username-error username-help' : 'username-help'}
            aria-invalid={!!error}
            aria-label="Username input field"
          />
          
          {/* Status indicator */}
          {username !== currentUsername && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2">
              {isChecking && (
                <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400" aria-label="Checking username availability">
                  <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  <span className="text-xs">Checking...</span>
                </div>
              )}
              {!isChecking && isAvailable === true && (
                <div className="flex items-center gap-1 text-green-600 dark:text-green-400" aria-label="Username is available">
                  <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  <span className="text-xs font-medium">Available</span>
                </div>
              )}
              {!isChecking && isAvailable === false && error && (
                <div className="flex items-center gap-1 text-error-light dark:text-error-dark" aria-label="Username is not available">
                  <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                  <span className="text-xs font-medium">Taken</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Error message */}
        {error && (
          <p id="username-error" className="mt-1 text-sm text-error-light dark:text-error-dark">
            {error}
          </p>
        )}

        {/* Help text */}
        {!error && (
          <p id="username-help" className="mt-1 text-xs text-gray-600 dark:text-gray-300">
            3-30 characters. Letters, numbers, underscores, and hyphens only.
          </p>
        )}
      </div>

      {/* Rate limiting information */}
      {!canChange && nextChangeAvailable && (
        <div className="bg-yellow-50 dark:bg-yellow-900/30 border-2 border-yellow-400 dark:border-yellow-600 rounded-lg p-4" role="alert">
          <div className="flex items-start gap-3">
            <svg className="h-6 w-6 text-yellow-700 dark:text-yellow-300 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
              <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            <div className="flex-1">
              <h4 className="text-sm font-semibold text-yellow-900 dark:text-yellow-100 mb-1">
                Username Change Limit Reached
              </h4>
              <p className="text-sm text-yellow-800 dark:text-yellow-200">
                You can change your username again in <strong>{timeRemaining}</strong>
              </p>
              <p className="text-xs text-yellow-700 dark:text-yellow-300 mt-1">
                Next available: {new Date(nextChangeAvailable).toLocaleDateString('en-US', { 
                  year: 'numeric', 
                  month: 'long', 
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Change count info */}
      {usernameChangeCount > 0 && (
        <div className="text-xs text-gray-600 dark:text-gray-300">
          You have changed your username {usernameChangeCount} time{usernameChangeCount !== 1 ? 's' : ''}
        </div>
      )}

      {/* Save button */}
      <div className="flex justify-end">
        <Button
          onClick={handleUpdate}
          disabled={!canSave}
          loading={isUpdating}
          variant="primary"
          aria-label="Save username changes"
          aria-disabled={!canSave}
        >
          Save Username
        </Button>
      </div>
    </div>
  );
};

export default UsernameEditor;
