import { useState, useEffect } from 'react';
import api from '../services/api';

const useFollow = (userId, initialFollowing = false) => {
  const [isFollowing, setIsFollowing] = useState(initialFollowing);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Check follow status on mount
  useEffect(() => {
    const checkFollowStatus = async () => {
      if (!userId) return;

      try {
        // This would ideally be a dedicated endpoint to check follow status
        // For now, we'll rely on the initial state
        setIsFollowing(initialFollowing);
      } catch (err) {
        console.error('Failed to check follow status:', err);
      }
    };

    checkFollowStatus();
  }, [userId, initialFollowing]);

  const followUser = async (userIdParam, confirmedPermanent = false) => {
    const targetUserId = userIdParam || userId;
    if (!targetUserId || loading) return { success: false, error: 'Invalid user ID' };

    try {
      setLoading(true);
      setError(null);

      await api.post(`/users/${targetUserId}/follow/`, {
        confirmed_permanent: confirmedPermanent
      });
      
      // Only update local state if following the component's userId
      if (targetUserId === userId) {
        setIsFollowing(true);
      }

      return { success: true };
    } catch (err) {
      const errorMessage = err.message || 'Failed to follow user';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  const unfollowUser = async () => {
    if (!userId || loading) return;

    try {
      setLoading(true);
      setError(null);

      await api.delete(`/users/${userId}/follow/`);
      setIsFollowing(false);

      return { success: true };
    } catch (err) {
      const errorMessage = err.message || 'Failed to unfollow user';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  const toggleFollow = async () => {
    if (isFollowing) {
      return await unfollowUser();
    } else {
      return await followUser();
    }
  };

  return {
    isFollowing,
    loading,
    error,
    followUser,
    unfollowUser,
    toggleFollow,
  };
};

export default useFollow;
