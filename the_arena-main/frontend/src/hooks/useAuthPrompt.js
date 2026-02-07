import { useState, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { postAPI } from '../services/apiHelpers';
import { api } from '../services/api';

/**
 * Custom hook for managing authentication prompts and pending actions
 * Handles storing actions that require authentication and executing them post-login
 * Requirements: 6.1, 6.2, 6.3, 6.4
 */
const useAuthPrompt = () => {
  // State management (Task 4.1)
  const [isOpen, setIsOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);
  const [error, setError] = useState(null);
  
  const navigate = useNavigate();

  // Load pending action from localStorage on mount
  useEffect(() => {
    const storedAction = localStorage.getItem('pendingAction');
    if (storedAction) {
      try {
        setPendingAction(JSON.parse(storedAction));
      } catch (err) {
        console.error('Failed to parse stored action:', err);
        localStorage.removeItem('pendingAction');
      }
    }
  }, []);

  /**
   * Show authentication prompt and store the intended action
   * Task 4.2: Implement showAuthPrompt function
   * Requirements: 3.1, 3.2, 3.3, 3.4, 4.1, 4.2
   * 
   * @param {string} actionType - Type of action (like, comment, join, save, etc.)
   * @param {object} actionData - Data needed to execute the action
   */
  const showAuthPrompt = useCallback((actionType, actionData) => {
    const action = {
      type: actionType,
      data: actionData,
      timestamp: new Date().toISOString(),
    };

    // Store action in state
    setPendingAction(action);
    
    // Store action in localStorage for persistence across page reloads
    localStorage.setItem('pendingAction', JSON.stringify(action));
    
    // Open the auth prompt modal
    setIsOpen(true);
    setError(null);
  }, []);

  /**
   * Execute the pending action after successful authentication
   * Task 4.3: Implement executePendingAction function
   * Requirements: 4.2, 4.3
   * 
   * @returns {Promise<object>} Result of action execution
   */
  const executePendingAction = useCallback(async () => {
    // Retrieve stored action from localStorage
    const storedAction = localStorage.getItem('pendingAction');
    
    if (!storedAction) {
      return { success: false, error: 'No pending action found' };
    }

    let action;
    try {
      action = JSON.parse(storedAction);
    } catch (err) {
      console.error('Failed to parse pending action:', err);
      localStorage.removeItem('pendingAction');
      return { success: false, error: 'Invalid pending action' };
    }

    try {
      setError(null);
      let result;

      // Execute action based on type
      switch (action.type) {
        case 'like':
          // Like a post
          await postAPI.likePost(action.data.postId);
          result = { success: true, message: 'Post liked successfully' };
          break;

        case 'upvote':
          // Upvote a post
          await postAPI.upvotePost(action.data.postId);
          result = { success: true, message: 'Post upvoted successfully' };
          break;

        case 'downvote':
          // Downvote a post
          await postAPI.downvotePost(action.data.postId);
          result = { success: true, message: 'Post downvoted successfully' };
          break;

        case 'save':
          // Save a post
          await postAPI.savePost(action.data.postId);
          result = { success: true, message: 'Post saved successfully' };
          break;

        case 'comment':
          // Navigate to post detail page with comment section open
          navigate(`/posts/${action.data.postId}`, { 
            state: { openComments: true } 
          });
          result = { success: true, message: 'Navigated to post' };
          break;

        case 'joinCommunity':
          // Join a public community
          await api.post(`/communities/${action.data.communitySlug}/join/`);
          result = { success: true, message: 'Joined community successfully' };
          break;

        case 'requestJoinCommunity':
          // Request to join a private community
          await api.post(`/communities/${action.data.communitySlug}/request-join/`);
          result = { success: true, message: 'Join request sent successfully' };
          break;

        case 'createPost':
          // Navigate to create post (could be modal or page)
          navigate('/', { state: { openCreatePost: true } });
          result = { success: true, message: 'Opening create post' };
          break;

        default:
          console.warn('Unknown action type:', action.type);
          result = { 
            success: false, 
            error: `Unknown action type: ${action.type}` 
          };
      }

      // Clear stored action after successful execution
      if (result.success) {
        localStorage.removeItem('pendingAction');
        setPendingAction(null);
      }

      return result;
    } catch (err) {
      // Handle errors during execution
      const errorMessage = err.message || 'Failed to execute action';
      console.error('Error executing pending action:', err);
      setError(errorMessage);
      
      // Clear the action even on error to prevent retry loops
      localStorage.removeItem('pendingAction');
      setPendingAction(null);
      
      return { 
        success: false, 
        error: errorMessage,
        details: err.details || null 
      };
    }
  }, [navigate]);

  /**
   * Clear the pending action without executing it
   * Task 4.4: Implement clearPendingAction function
   * Requirements: 4.4
   */
  const clearPendingAction = useCallback(() => {
    // Remove action from localStorage
    localStorage.removeItem('pendingAction');
    
    // Clear state
    setPendingAction(null);
    setError(null);
    
    // Close modal
    setIsOpen(false);
  }, []);

  /**
   * Check if there is a pending action
   */
  const hasPendingAction = useCallback(() => {
    return !!pendingAction || !!localStorage.getItem('pendingAction');
  }, [pendingAction]);

  return {
    // State
    isOpen,
    pendingAction,
    error,
    
    // Actions
    showAuthPrompt,
    executePendingAction,
    clearPendingAction,
    hasPendingAction,
    
    // Manual control (for advanced use cases)
    setIsOpen,
  };
};

export default useAuthPrompt;
