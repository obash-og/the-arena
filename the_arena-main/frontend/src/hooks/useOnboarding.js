import { useState, useCallback } from 'react';
import api from '../services/api';

/**
 * Custom hook for managing user onboarding flow
 * Handles all onboarding-related API calls and state management
 * Task 25: Enhanced error handling and validation
 */
const useOnboarding = () => {
  // State management (Task 5.1)
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  /**
   * Generic retry wrapper for API calls
   * Task 25: Provide retry options for failed requests
   */
  const withRetry = useCallback(async (apiCall, maxRetries = 2) => {
    let lastError = null;
    
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await apiCall();
      } catch (err) {
        lastError = err;
        
        // Only retry if error is retryable and we have attempts left
        if (!err.isRetryable || attempt === maxRetries) {
          throw err;
        }
        
        // Wait before retrying (exponential backoff)
        const delay = Math.min(1000 * Math.pow(2, attempt), 5000);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
    
    throw lastError;
  }, []);

  /**
   * Fetch onboarding status (Task 5.2)
   * GET /api/onboarding/status/
   * Returns onboarding status and user data
   * Task 25: Handle network errors gracefully with retry
   */
  const fetchStatus = useCallback(async (retry = true) => {
    try {
      setLoading(true);
      setError(null);

      const apiCall = () => api.get('/onboarding/status/');
      const response = retry ? await withRetry(apiCall) : await apiCall();
      
      setStatus(response.data);

      return { success: true, data: response.data };
    } catch (err) {
      const errorMessage = err.message || 'Failed to fetch onboarding status';
      setError(errorMessage);
      return { 
        success: false, 
        error: errorMessage,
        isRetryable: err.isRetryable || false
      };
    } finally {
      setLoading(false);
    }
  }, [withRetry]);

  /**
   * Set username (Task 5.3)
   * POST /api/onboarding/username/
   * Handles validation errors
   * Task 25: Validate inputs before submission and display user-friendly errors
   */
  const setUsername = useCallback(async (username) => {
    try {
      // Client-side validation before API call
      if (!username || typeof username !== 'string') {
        const errorMessage = 'Username is required';
        setError(errorMessage);
        return { success: false, error: errorMessage };
      }

      const trimmedUsername = username.trim();
      
      if (trimmedUsername.length < 3) {
        const errorMessage = 'Username must be at least 3 characters';
        setError(errorMessage);
        return { success: false, error: errorMessage };
      }

      if (trimmedUsername.length > 30) {
        const errorMessage = 'Username must be no more than 30 characters';
        setError(errorMessage);
        return { success: false, error: errorMessage };
      }

      setLoading(true);
      setError(null);

      const response = await api.post('/onboarding/username/', { username: trimmedUsername });

      // Update status if available
      if (status) {
        setStatus({
          ...status,
          current_step: Math.max(status.current_step, 1),
          user_data: {
            ...status.user_data,
            username: trimmedUsername,
          },
        });
      }

      return { success: true, data: response.data };
    } catch (err) {
      const errorMessage = err.message || 'Failed to set username';
      setError(errorMessage);
      return { 
        success: false, 
        error: errorMessage,
        isRetryable: err.isRetryable || false
      };
    } finally {
      setLoading(false);
    }
  }, [status]);

  /**
   * Upload profile picture (Task 5.4)
   * POST /api/onboarding/profile-picture/
   * Creates FormData with image file and handles upload progress
   * Task 25: Validate file before upload and handle errors gracefully
   */
  const uploadProfilePicture = useCallback(async (file, onProgress = null) => {
    try {
      // Client-side validation before upload
      if (!file) {
        const errorMessage = 'No file selected';
        setError(errorMessage);
        return { success: false, error: errorMessage };
      }

      // Validate file type
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];
      if (!allowedTypes.includes(file.type)) {
        const errorMessage = 'Only JPEG, PNG, and GIF images are allowed';
        setError(errorMessage);
        return { success: false, error: errorMessage };
      }

      // Validate file size (5MB max)
      const maxSize = 5 * 1024 * 1024;
      if (file.size > maxSize) {
        const errorMessage = 'Image must be under 5MB';
        setError(errorMessage);
        return { success: false, error: errorMessage };
      }

      setLoading(true);
      setError(null);

      // Create FormData for file upload
      const formData = new FormData();
      formData.append('profile_picture', file);

      const response = await api.post('/onboarding/profile-picture/', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress: (progressEvent) => {
          if (onProgress && progressEvent.total) {
            const percentCompleted = Math.round(
              (progressEvent.loaded * 100) / progressEvent.total
            );
            onProgress(percentCompleted);
          }
        },
      });

      // Update status if available
      if (status) {
        setStatus({
          ...status,
          current_step: Math.max(status.current_step, 2),
          user_data: {
            ...status.user_data,
            profile_picture: response.data.profile_picture,
          },
        });
      }

      return { success: true, data: response.data };
    } catch (err) {
      const errorMessage = err.message || 'Failed to upload profile picture';
      setError(errorMessage);
      return { 
        success: false, 
        error: errorMessage,
        isRetryable: err.isRetryable || false
      };
    } finally {
      setLoading(false);
    }
  }, [status]);

  /**
   * Set full name (Task 5.5)
   * POST /api/onboarding/full-name/
   * Handles validation errors
   * Task 25: Validate inputs before submission
   */
  const setFullName = useCallback(async (firstName, lastName) => {
    try {
      // Client-side validation
      const trimmedFirstName = firstName?.trim() || '';
      const trimmedLastName = lastName?.trim() || '';

      if (trimmedFirstName.length > 50) {
        const errorMessage = 'First name must be no more than 50 characters';
        setError(errorMessage);
        return { success: false, error: errorMessage };
      }

      if (trimmedLastName.length > 50) {
        const errorMessage = 'Last name must be no more than 50 characters';
        setError(errorMessage);
        return { success: false, error: errorMessage };
      }

      setLoading(true);
      setError(null);

      const response = await api.post('/onboarding/full-name/', {
        first_name: trimmedFirstName,
        last_name: trimmedLastName,
      });

      // Update status if available
      if (status) {
        setStatus({
          ...status,
          current_step: Math.max(status.current_step, 3),
          user_data: {
            ...status.user_data,
            first_name: trimmedFirstName,
            last_name: trimmedLastName,
          },
        });
      }

      return { success: true, data: response.data };
    } catch (err) {
      const errorMessage = err.message || 'Failed to set full name';
      setError(errorMessage);
      return { 
        success: false, 
        error: errorMessage,
        isRetryable: err.isRetryable || false
      };
    } finally {
      setLoading(false);
    }
  }, [status]);

  /**
   * Set favorite leagues (Task 5.6)
   * POST /api/onboarding/leagues/
   * Passes league IDs array
   * Task 25: Validate inputs and handle errors
   */
  const setFavoriteLeagues = useCallback(async (leagueIds) => {
    try {
      // Client-side validation
      if (!Array.isArray(leagueIds)) {
        const errorMessage = 'League IDs must be an array';
        setError(errorMessage);
        return { success: false, error: errorMessage };
      }

      setLoading(true);
      setError(null);

      const response = await api.post('/onboarding/leagues/', {
        league_ids: leagueIds,
      });

      // Update status if available
      if (status) {
        setStatus({
          ...status,
          current_step: Math.max(status.current_step, 4),
        });
      }

      return { success: true, data: response.data };
    } catch (err) {
      const errorMessage = err.message || 'Failed to set favorite leagues';
      setError(errorMessage);
      return { 
        success: false, 
        error: errorMessage,
        isRetryable: err.isRetryable || false
      };
    } finally {
      setLoading(false);
    }
  }, [status]);

  /**
   * Complete onboarding (Task 5.8)
   * POST /api/onboarding/complete/
   * Marks onboarding as complete
   * Task 25: Handle errors gracefully
   */
  const completeOnboarding = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await api.post('/onboarding/complete/');

      // Update status if available
      if (status) {
        setStatus({
          ...status,
          onboarding_completed: true,
          current_step: 0,
        });
      }

      return { success: true, data: response.data };
    } catch (err) {
      const errorMessage = err.message || 'Failed to complete onboarding';
      setError(errorMessage);
      return { 
        success: false, 
        error: errorMessage,
        isRetryable: err.isRetryable || false
      };
    } finally {
      setLoading(false);
    }
  }, [status]);

  /**
   * Skip step (Task 5.9)
   * POST /api/onboarding/skip-step/
   * Passes step number
   * Task 25: Validate inputs and handle errors
   */
  const skipStep = useCallback(async (stepNumber) => {
    try {
      // Client-side validation
      if (typeof stepNumber !== 'number' || stepNumber < 0) {
        const errorMessage = 'Invalid step number';
        setError(errorMessage);
        return { success: false, error: errorMessage };
      }

      setLoading(true);
      setError(null);

      const response = await api.post('/onboarding/skip-step/', {
        step: stepNumber,
      });

      // Update status if available
      if (status) {
        setStatus({
          ...status,
          current_step: stepNumber,
        });
      }

      return { success: true, data: response.data };
    } catch (err) {
      const errorMessage = err.message || 'Failed to skip step';
      setError(errorMessage);
      return { 
        success: false, 
        error: errorMessage,
        isRetryable: err.isRetryable || false
      };
    } finally {
      setLoading(false);
    }
  }, [status]);

  return {
    status,
    loading,
    error,
    fetchStatus,
    setUsername,
    uploadProfilePicture,
    setFullName,
    setFavoriteLeagues,
    completeOnboarding,
    skipStep,
    setError,
  };
};

export default useOnboarding;
