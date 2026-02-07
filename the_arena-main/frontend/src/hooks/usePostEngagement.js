import { useState, useCallback } from 'react';
import { postAPI } from '../services/apiHelpers';

/**
 * Custom hook for managing post engagement (upvote, downvote, like)
 * Implements optimistic UI updates with error rollback
 */
const usePostEngagement = (initialPost) => {
  const [engagement, setEngagement] = useState({
    upvoteCount: initialPost?.upvote_count || 0,
    downvoteCount: initialPost?.downvote_count || 0,
    likeCount: initialPost?.like_count || 0,
    hasUpvoted: initialPost?.user_has_upvoted || false,
    hasDownvoted: initialPost?.user_has_downvoted || false,
    hasLiked: initialPost?.user_has_liked || false,
  });

  const [loading, setLoading] = useState({
    upvote: false,
    downvote: false,
    like: false,
  });

  /**
   * Toggle upvote on a post
   * If already upvoted, removes the upvote
   * If downvoted, removes downvote and adds upvote
   */
  const toggleUpvote = useCallback(async (postId) => {
    if (loading.upvote) return;

    const previousState = { ...engagement };
    const wasUpvoted = engagement.hasUpvoted;
    const wasDownvoted = engagement.hasDownvoted;

    // Optimistic update
    setEngagement(prev => ({
      ...prev,
      hasUpvoted: !wasUpvoted,
      hasDownvoted: false,
      upvoteCount: wasUpvoted ? prev.upvoteCount - 1 : prev.upvoteCount + 1,
      downvoteCount: wasDownvoted ? prev.downvoteCount - 1 : prev.downvoteCount,
    }));

    setLoading(prev => ({ ...prev, upvote: true }));

    try {
      await postAPI.upvotePost(postId);
    } catch (error) {
      // Rollback on error
      setEngagement(previousState);
      console.error('Failed to toggle upvote:', error);
      throw error;
    } finally {
      setLoading(prev => ({ ...prev, upvote: false }));
    }
  }, [engagement, loading.upvote]);

  /**
   * Toggle downvote on a post
   * If already downvoted, removes the downvote
   * If upvoted, removes upvote and adds downvote
   */
  const toggleDownvote = useCallback(async (postId) => {
    if (loading.downvote) return;

    const previousState = { ...engagement };
    const wasDownvoted = engagement.hasDownvoted;
    const wasUpvoted = engagement.hasUpvoted;

    // Optimistic update
    setEngagement(prev => ({
      ...prev,
      hasDownvoted: !wasDownvoted,
      hasUpvoted: false,
      downvoteCount: wasDownvoted ? prev.downvoteCount - 1 : prev.downvoteCount + 1,
      upvoteCount: wasUpvoted ? prev.upvoteCount - 1 : prev.upvoteCount,
    }));

    setLoading(prev => ({ ...prev, downvote: true }));

    try {
      await postAPI.downvotePost(postId);
    } catch (error) {
      // Rollback on error
      setEngagement(previousState);
      console.error('Failed to toggle downvote:', error);
      throw error;
    } finally {
      setLoading(prev => ({ ...prev, downvote: false }));
    }
  }, [engagement, loading.downvote]);

  /**
   * Toggle like on a post
   * If already liked, removes the like
   */
  const toggleLike = useCallback(async (postId) => {
    if (loading.like) return;

    const previousState = { ...engagement };
    const wasLiked = engagement.hasLiked;

    // Optimistic update
    setEngagement(prev => ({
      ...prev,
      hasLiked: !wasLiked,
      likeCount: wasLiked ? prev.likeCount - 1 : prev.likeCount + 1,
    }));

    setLoading(prev => ({ ...prev, like: true }));

    try {
      await postAPI.likePost(postId);
    } catch (error) {
      // Rollback on error
      setEngagement(previousState);
      console.error('Failed to toggle like:', error);
      throw error;
    } finally {
      setLoading(prev => ({ ...prev, like: false }));
    }
  }, [engagement, loading.like]);

  /**
   * Get the net score (upvotes - downvotes)
   */
  const getNetScore = useCallback(() => {
    return engagement.upvoteCount - engagement.downvoteCount;
  }, [engagement.upvoteCount, engagement.downvoteCount]);

  /**
   * Update engagement state from external source
   * Useful when receiving updates from API or WebSocket
   */
  const updateEngagement = useCallback((updates) => {
    setEngagement(prev => ({
      ...prev,
      ...updates,
    }));
  }, []);

  return {
    engagement,
    loading,
    toggleUpvote,
    toggleDownvote,
    toggleLike,
    getNetScore,
    updateEngagement,
  };
};

export default usePostEngagement;
