import { useState } from 'react';
import { Link } from 'react-router-dom';
import Avatar from '../shared/Avatar';
import Button from '../shared/Button';
import CommunityInfoBadge from '../communities/CommunityInfoBadge';
import { userAPI } from '../../services/apiHelpers';
import { useAuth } from '../../contexts/AuthContext';
import { useCommunity } from '../../hooks/useCommunity';
import useAuthPrompt from '../../hooks/useAuthPrompt';

const PostHeader = ({ post, onFollowChange, onCommunityJoin, isAuthor, onEditClick, onDeleteClick }) => {
  const { user: currentUser, isAuthenticated } = useAuth();
  const { joinCommunity, requestJoinCommunity, loading: communityLoading } = useCommunity();
  const { showAuthPrompt } = useAuthPrompt();

  const [isFollowing, setIsFollowing] = useState(post.author?.is_following || false);
  const [loading, setLoading] = useState(false);
  const [isMember, setIsMember] = useState(post.is_member || false);
  const [joinRequestStatus, setJoinRequestStatus] = useState(post.join_request_status || null);
  // Task 11.2: Local loading state to prevent concurrent join attempts
  const [joinInProgress, setJoinInProgress] = useState(false);
  // Task 11.3: Track if community is unavailable (deleted or 404)
  const [communityUnavailable, setCommunityUnavailable] = useState(false);

  // Check if this is the current user's post
  const isOwnPost = currentUser && post.author && (
    currentUser.id === post.author.id ||
    currentUser.id === post.author
  );

  const handleFollowClick = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (loading) return;

    try {
      setLoading(true);

      await userAPI.followUser(post.author.id);
      setIsFollowing(true);

      if (onFollowChange) {
        onFollowChange(post.author.id, true);
      }
    } catch (error) {
      console.error('Failed to follow:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUnfollowClick = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (loading) return;

    try {
      setLoading(true);

      await userAPI.unfollowUser(post.author.id);
      setIsFollowing(false);

      if (onFollowChange) {
        onFollowChange(post.author.id, false);
      }
    } catch (error) {
      console.error('Failed to unfollow:', error);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Handle joining a public community with optimistic updates
   * Requirements: 3.1, 3.2, 3.3, 3.4, 5.1, 5.2, 5.4
   * Task 10: Implement optimistic UI updates
   * Task 11.2: Prevent concurrent join attempts
   */
  const handleJoinCommunity = async () => {
    // Task 11.2: Prevent multiple simultaneous join requests
    if (!post.community || communityLoading || joinInProgress) return;

    // Store previous state for rollback on failure
    const previousIsMember = isMember;
    const previousJoinRequestStatus = joinRequestStatus;

    try {
      // Task 11.2: Disable button during join process
      setJoinInProgress(true);

      // Optimistic update: Update button state immediately on click (Task 10)
      // Requirements: 5.1 - Show loading indicator during join process
      setIsMember(true);

      // Notify parent component about the optimistic join
      if (onCommunityJoin) {
        onCommunityJoin(post.community.slug, true);
      }

      // Call useCommunity hook's joinCommunity function with community name for toast
      // Task 8.1: Pass community name for enhanced toast notification
      // Show loading spinner during API call (Task 10) - handled by communityLoading state
      const result = await joinCommunity(post.community.slug, post.community.name);

      if (result.success) {
        // Update to final state on success (Task 10)
        // Button already shows "Joined" from optimistic update
        // Display success toast notification (Requirements: 5.2)
        // Toast is now handled by useCommunity hook with enhanced features (Task 8.1)
      } else {
        // Task 11.3: Hide join button if community no longer exists
        if (result.status === 404) {
          setCommunityUnavailable(true);
        }

        // Revert to original state if API call fails (Task 10)
        // Requirements: 5.4 - Update state within 1 second to reflect status
        setIsMember(previousIsMember);
        setJoinRequestStatus(previousJoinRequestStatus);

        // Notify parent to rollback
        if (onCommunityJoin) {
          onCommunityJoin(post.community.slug, previousIsMember, previousJoinRequestStatus);
        }
      }
      // Handle errors - useCommunity hook already shows error toast (Requirements: 5.4, Task 8.3)
    } catch (error) {
      console.error('Error joining community:', error);

      // Task 11.3: Hide join button if community no longer exists
      if (error.response?.status === 404) {
        setCommunityUnavailable(true);
      }

      // Revert to original state if API call fails (Task 10)
      // Requirements: 5.4 - Update state within 1 second to reflect status
      setIsMember(previousIsMember);
      setJoinRequestStatus(previousJoinRequestStatus);

      // Notify parent to rollback
      if (onCommunityJoin) {
        onCommunityJoin(post.community.slug, previousIsMember, previousJoinRequestStatus);
      }

      // Error toast is already handled by useCommunity hook
    } finally {
      // Task 11.2: Re-enable button after join process completes
      setJoinInProgress(false);
    }
  };

  /**
   * Handle requesting to join a private community with optimistic updates
   * Requirements: 4.1, 4.2, 4.3, 4.4, 5.1, 5.2, 5.4
   * Task 10: Implement optimistic UI updates
   * Task 11.2: Prevent concurrent join attempts
   */
  const handleRequestJoin = async () => {
    // Task 11.2: Prevent multiple simultaneous join requests
    if (!post.community || communityLoading || joinInProgress) return;

    // Store previous state for rollback on failure
    const previousIsMember = isMember;
    const previousJoinRequestStatus = joinRequestStatus;

    try {
      // Task 11.2: Disable button during join process
      setJoinInProgress(true);

      // Optimistic update: Update button state immediately on click (Task 10)
      // Requirements: 5.1 - Show loading indicator during join process
      setJoinRequestStatus('pending');

      // Notify parent component about the optimistic request
      if (onCommunityJoin) {
        onCommunityJoin(post.community.slug, false, 'pending');
      }

      // Call useCommunity hook's requestJoinCommunity function with community name for toast
      // Task 8.2: Pass community name for enhanced toast notification
      // Show loading spinner during API call (Task 10) - handled by communityLoading state
      const result = await requestJoinCommunity(post.community.slug, post.community.name);

      if (result.success) {
        // Update to final state on success (Task 10)
        // Button already shows "Pending" from optimistic update
        // Display request sent toast notification (Requirements: 5.2)
        // Toast is now handled by useCommunity hook with enhanced features (Task 8.2)
      } else {
        // Task 11.3: Hide join button if community no longer exists
        if (result.status === 404) {
          setCommunityUnavailable(true);
        }

        // Revert to original state if API call fails (Task 10)
        // Requirements: 5.4 - Update state within 1 second to reflect status
        setIsMember(previousIsMember);
        setJoinRequestStatus(previousJoinRequestStatus);

        // Notify parent to rollback
        if (onCommunityJoin) {
          onCommunityJoin(post.community.slug, previousIsMember, previousJoinRequestStatus);
        }
      }
      // Handle errors - useCommunity hook already shows error toast (Requirements: 5.4, Task 8.3)
    } catch (error) {
      console.error('Error requesting to join community:', error);

      // Task 11.3: Hide join button if community no longer exists
      if (error.response?.status === 404) {
        setCommunityUnavailable(true);
      }

      // Revert to original state if API call fails (Task 10)
      // Requirements: 5.4 - Update state within 1 second to reflect status
      setIsMember(previousIsMember);
      setJoinRequestStatus(previousJoinRequestStatus);

      // Notify parent to rollback
      if (onCommunityJoin) {
        onCommunityJoin(post.community.slug, previousIsMember, previousJoinRequestStatus);
      }

      // Error toast is already handled by useCommunity hook
    } finally {
      // Task 11.2: Re-enable button after join process completes
      setJoinInProgress(false);
    }
  };

  /**
   * Handle unauthenticated user trying to join
   * Requirements: 6.1, 6.2, 6.3, 6.4
   */
  const handleSignIn = () => {
    if (!post.community) return;

    // Determine the action type based on community visibility
    const actionType = post.community.is_private ? 'requestJoinCommunity' : 'joinCommunity';

    // Store intended join action using useAuthPrompt hook (Requirements: 6.1, 6.3)
    showAuthPrompt(actionType, {
      communitySlug: post.community.slug,
    });

    // Show sign-in modal (Requirements: 6.2)
    // The useAuthPrompt hook sets isOpen to true, which should trigger the modal
    // Execute join action after successful authentication (Requirements: 6.3)
    // This is handled by the useAuthPrompt hook's executePendingAction function
    // Clear stored action after completion (Requirements: 6.4)
    // This is handled by the useAuthPrompt hook's executePendingAction function
  };

  // Get author data - handle both object and ID cases
  const author = typeof post.author === 'object' ? post.author : null;

  // If this is a community post, render with CommunityInfoBadge
  if (post.community) {
    return (
      <div className="p-3 sm:p-4 space-y-2 sm:space-y-3">
        {/* Community Info with Join Widget - Task 12: Responsive layout */}
        <CommunityInfoBadge
          community={post.community}
          isMember={isMember}
          joinRequestStatus={joinRequestStatus}
          isAuthenticated={isAuthenticated}
          onJoin={handleJoinCommunity}
          onRequestJoin={handleRequestJoin}
          onSignIn={handleSignIn}
          loading={communityLoading || joinInProgress}
          showJoinButton={!communityUnavailable}
        />

        {/* Author and timestamp info - Task 12: Adjust for different screen sizes */}
        {author && (author.full_name || author.username) && (
          <div className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm text-gray-500 dark:text-gray-400 flex-wrap">
            <Link
              to={`/profile/${author.id}`}
              className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors truncate max-w-[150px] sm:max-w-none"
            >
              Posted by {author.full_name || author.username}
            </Link>
            <span className="hidden sm:inline">•</span>
            <span className="text-xs whitespace-nowrap">
              {new Date(post.created_at).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
          </div>
        )}
      </div>
    );
  }

  // For non-community posts, render the original layout
  const displayName = author?.full_name || author?.username || 'User';
  const displayAvatar = author?.profile_picture;
  const linkTo = `/profile/${author?.id || post.author}`;

  return (
    <div className="flex items-center justify-between p-4">
      <Link to={linkTo} className="flex items-center gap-3 hover:opacity-80 transition-opacity">
        <Avatar
          src={displayAvatar}
          alt={displayName}
          fallback={displayName}
          size="md"
        />
        <div>
          <h3 className="font-semibold text-gray-900 dark:text-gray-100">
            {displayName}
          </h3>
          {author?.username && (
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {author.username}
            </p>
          )}
          <p className="text-xs text-gray-400 dark:text-gray-500">
            {new Date(post.created_at).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </p>
        </div>
      </Link>

      {/* {currentUser && !isOwnPost && (
        <Button
          variant={isFollowing ? 'secondary' : 'primary'}
          size="sm"
          onClick={isFollowing ? handleUnfollowClick : handleFollowClick}
          disabled={loading}
          aria-label={isFollowing ? 'Unfollow user' : 'Follow user'}
        >
          {loading ? 'Loading...' : isFollowing ? 'Unfollow' : 'Follow'}
        </Button>
      )} */}
    </div>
  );
};

export default PostHeader;
