import { useState, useCallback } from 'react';
import api from '../services/api';
import { toast } from '../utils/toast';

const useFanCam = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  /**
   * Upload fan-cam content (photo or video)
   */
  const uploadContent = useCallback(async (gameId, file, caption, contentType) => {
    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('media_file', file);
      formData.append('caption', caption);
      formData.append('game', gameId);
      formData.append('content_type', contentType);

      const response = await api.post('/fancam/', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      setLoading(false);
      toast.success('Content uploaded successfully!');
      return response.data;
    } catch (err) {
      let errorMessage = 'Failed to upload content';
      let availabilityInfo = null;

      // Handle 403 Forbidden responses for uploads outside availability window
      if (err.response?.status === 403) {
        const responseData = err.response.data;
        availabilityInfo = responseData?.availability;
        
        // Parse and display backend availability messages
        if (availabilityInfo?.message) {
          errorMessage = availabilityInfo.message;
        } else if (responseData?.error) {
          errorMessage = responseData.error;
        } else {
          errorMessage = 'Fan-Cam is not available for this match';
        }

        // Display toast notification with availability information
        const toastOptions = {};
        if (availabilityInfo?.window_start && availabilityInfo.status === 'upcoming') {
          const windowDate = new Date(availabilityInfo.window_start);
          toastOptions.info = `Opens ${windowDate.toLocaleString()}`;
        } else if (availabilityInfo?.window_end && availabilityInfo.status === 'closed') {
          toastOptions.info = 'The availability window has closed';
        }

        toast.error(errorMessage, 5000, toastOptions);
      } else {
        // Handle other error types
        errorMessage = err.response?.data?.error?.message || 
                      err.response?.data?.error || 
                      err.message || 
                      errorMessage;
        toast.error(errorMessage);
      }

      setError(errorMessage);
      setLoading(false);
      
      // Throw error with availability info attached for component-level handling
      const error = new Error(errorMessage);
      error.availability = availabilityInfo;
      error.status = err.response?.status;
      throw error;
    }
  }, []);

  /**
   * Fetch fan-cam content for a specific game
   */
  const fetchGameContent = useCallback(async (gameId) => {
    setLoading(true);
    setError(null);

    try {
      const response = await api.get(`/fancam/game/${gameId}/`);
      setLoading(false);
      return response.data;
    } catch (err) {
      let errorMessage = 'Failed to fetch content';

      // Handle 403 Forbidden responses for viewing content outside availability window
      if (err.response?.status === 403) {
        const responseData = err.response.data;
        const availabilityInfo = responseData?.availability;
        
        if (availabilityInfo?.message) {
          errorMessage = availabilityInfo.message;
        } else if (responseData?.error) {
          errorMessage = responseData.error;
        } else {
          errorMessage = 'Content is not available for this match';
        }

        // Display toast notification with availability information
        const toastOptions = {};
        if (availabilityInfo?.window_start && availabilityInfo.status === 'upcoming') {
          const windowDate = new Date(availabilityInfo.window_start);
          toastOptions.info = `Opens ${windowDate.toLocaleString()}`;
        } else if (availabilityInfo?.status === 'closed') {
          toastOptions.info = 'The availability window has closed';
        }

        toast.info(errorMessage, 4000, toastOptions);
      } else {
        errorMessage = err.response?.data?.error?.message || 
                      err.response?.data?.error || 
                      err.message || 
                      errorMessage;
      }

      setError(errorMessage);
      setLoading(false);
      throw new Error(errorMessage);
    }
  }, []);

  /**
   * Fetch live fan-cam feed
   */
  const fetchLiveFeed = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await api.get('/fancam/live/');
      setLoading(false);
      return response.data;
    } catch (err) {
      const errorMessage = err.response?.data?.error?.message || 'Failed to fetch live feed';
      setError(errorMessage);
      setLoading(false);
      throw new Error(errorMessage);
    }
  }, []);

  /**
   * React to fan-cam content
   */
  const reactToContent = useCallback(async (contentId, reactionType) => {
    setLoading(true);
    setError(null);

    try {
      const response = await api.post(
        `/fancam/${contentId}/react/`,
        {
          reaction_type: reactionType,
        },
        {
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );

      setLoading(false);
      return response.data;
    } catch (err) {
      const errorMessage = err.response?.data?.error?.message || 'Failed to react to content';
      setError(errorMessage);
      setLoading(false);
      throw new Error(errorMessage);
    }
  }, []);

  return {
    loading,
    error,
    uploadContent,
    fetchGameContent,
    fetchLiveFeed,
    reactToContent,
  };
};

export default useFanCam;
