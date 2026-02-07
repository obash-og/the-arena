import { useState, useCallback } from 'react';
import { api } from '../services/api';
import { toast } from '../utils/toast';

// Helper function to extract error message from API response
const getErrorMessage = (err, defaultMessage) => {
  // Check for network errors
  if (!err.response) {
    return 'Network error. Please check your connection and try again.';
  }
  
  // Task 11.3: Handle community deleted or unavailable (404 errors)
  if (err.response?.status === 404) {
    return 'This community is no longer available.';
  }
  
  // Extract error message from response
  return err.response?.data?.error || err.response?.data?.message || defaultMessage;
};

export const useCommunity = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const joinCommunity = useCallback(async (slug, communityName) => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.post(`/communities/${slug}/join/`);
      
      // Task 8.1: Create success toast for community join
      // Display message: "Successfully joined [Community Name]!"
      // Add "View Community" action link
      // Set duration to 3 seconds
      // Use success color scheme
      const displayName = communityName || response.data.community?.name || 'community';
      toast.success(
        `Successfully joined ${displayName}!`,
        3000,
        {
          action: {
            type: 'link',
            label: 'View Community',
            onClick: () => {
              window.location.href = `/communities/${slug}`;
            }
          }
        }
      );
      
      return { success: true, data: response.data };
    } catch (err) {
      console.error('Error joining community:', err);
      const errorMessage = getErrorMessage(err, 'Failed to join community');
      const errorStatus = err.response?.status;
      setError(errorMessage);
      
      // Task 11.3: Don't show "Try Again" button for 404 errors (community deleted)
      const showRetry = errorStatus !== 404;
      
      // Task 8.3: Create error toast for failed actions
      // Display error message from API response
      // Add "Try Again" action button
      // Set duration to 5 seconds
      // Use error color scheme
      toast.error(
        errorMessage,
        5000,
        showRetry ? {
          action: {
            type: 'button',
            label: 'Try Again',
            onClick: () => {
              // Retry the join action
              joinCommunity(slug, communityName);
            }
          }
        } : undefined
      );
      
      return { success: false, error: errorMessage, status: errorStatus };
    } finally {
      setLoading(false);
    }
  }, []);

  const leaveCommunity = useCallback(async (slug) => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.delete(`/communities/${slug}/leave/`);
      toast.success(response.data.message || 'Successfully left community');
      return { success: true, data: response.data };
    } catch (err) {
      console.error('Error leaving community:', err);
      const errorMessage = getErrorMessage(err, 'Failed to leave community');
      setError(errorMessage);
      toast.error(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchCommunities = useCallback(async (params = {}) => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.get('/communities/', { params });
      return { success: true, data: response.data };
    } catch (err) {
      console.error('Error fetching communities:', err);
      const errorMessage = getErrorMessage(err, 'Failed to fetch communities');
      setError(errorMessage);
      toast.error(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchCommunity = useCallback(async (slug) => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.get(`/communities/${slug}/`);
      return { success: true, data: response.data };
    } catch (err) {
      console.error('Error fetching community:', err);
      const errorMessage = getErrorMessage(err, 'Failed to fetch community');
      setError(errorMessage);
      toast.error(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchUserCommunities = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.get('/communities/my-communities/');
      return { success: true, data: response.data };
    } catch (err) {
      console.error('Error fetching user communities:', err);
      const errorMessage = getErrorMessage(err, 'Failed to fetch user communities');
      setError(errorMessage);
      toast.error(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchCommunityPosts = useCallback(async (slug, params = {}) => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.get(`/communities/${slug}/posts/`, { params });
      return { success: true, data: response.data };
    } catch (err) {
      console.error('Error fetching community posts:', err);
      const errorMessage = getErrorMessage(err, 'Failed to fetch community posts');
      setError(errorMessage);
      // Don't show toast for posts fetch errors - handle in component
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  }, []);

  const requestJoinCommunity = useCallback(async (slug, communityName) => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.post(`/communities/${slug}/request-join/`);
      
      // Task 8.2: Create success toast for join request
      // Display message: "Join request sent to [Community Name]"
      // Add info text: "You'll be notified when approved"
      // Set duration to 3 seconds
      // Use info color scheme
      const displayName = communityName || response.data.community?.name || 'community';
      toast.info(
        `Join request sent to ${displayName}`,
        3000,
        {
          info: "You'll be notified when approved"
        }
      );
      
      return { success: true, data: response.data };
    } catch (err) {
      console.error('Error requesting to join community:', err);
      const errorMessage = getErrorMessage(err, 'Failed to request to join community');
      const errorStatus = err.response?.status;
      setError(errorMessage);
      
      // Task 11.3: Don't show "Try Again" button for 404 errors (community deleted)
      const showRetry = errorStatus !== 404;
      
      // Task 8.3: Create error toast for failed actions
      // Display error message from API response
      // Add "Try Again" action button
      // Set duration to 5 seconds
      // Use error color scheme
      toast.error(
        errorMessage,
        5000,
        showRetry ? {
          action: {
            type: 'button',
            label: 'Try Again',
            onClick: () => {
              // Retry the request join action
              requestJoinCommunity(slug, communityName);
            }
          }
        } : undefined
      );
      
      return { success: false, error: errorMessage, status: errorStatus };
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchJoinRequests = useCallback(async (slug) => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.get(`/communities/${slug}/join-requests/`);
      return { success: true, data: response.data };
    } catch (err) {
      console.error('Error fetching join requests:', err);
      const errorMessage = getErrorMessage(err, 'Failed to fetch join requests');
      setError(errorMessage);
      toast.error(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  }, []);

  const approveJoinRequest = useCallback(async (requestId) => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.post(`/communities/join-requests/${requestId}/approve/`);
      toast.success(response.data.message || 'Join request approved successfully');
      return { success: true, data: response.data };
    } catch (err) {
      console.error('Error approving join request:', err);
      const errorMessage = getErrorMessage(err, 'Failed to approve join request');
      setError(errorMessage);
      toast.error(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  }, []);

  const rejectJoinRequest = useCallback(async (requestId) => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.post(`/communities/join-requests/${requestId}/reject/`);
      toast.success(response.data.message || 'Join request rejected');
      return { success: true, data: response.data };
    } catch (err) {
      console.error('Error rejecting join request:', err);
      const errorMessage = getErrorMessage(err, 'Failed to reject join request');
      setError(errorMessage);
      toast.error(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchMyJoinRequests = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.get('/communities/my-join-requests/');
      return { success: true, data: response.data };
    } catch (err) {
      console.error('Error fetching my join requests:', err);
      const errorMessage = getErrorMessage(err, 'Failed to fetch your join requests');
      setError(errorMessage);
      toast.error(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    loading,
    error,
    joinCommunity,
    leaveCommunity,
    fetchCommunities,
    fetchCommunity,
    fetchUserCommunities,
    fetchCommunityPosts,
    requestJoinCommunity,
    fetchJoinRequests,
    approveJoinRequest,
    rejectJoinRequest,
    fetchMyJoinRequests,
    clearError
  };
};
