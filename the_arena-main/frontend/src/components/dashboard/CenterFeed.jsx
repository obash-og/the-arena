import { useEffect, useRef, useCallback } from 'react';
import { useFeed } from '../../contexts/FeedContext';
import { useAuth } from '../../contexts/AuthContext';
import PostCard from '../posts/PostCard';
import QuotePostCard from '../posts/QuotePostCard';
import SignUpPrompt from './SignUpPrompt';
import Loader from '../shared/Loader';
import { FeedSkeleton } from '../shared/SkeletonLoader';
import { postAPI } from '../../services/apiHelpers';

const CenterFeed = () => {
  const {
    posts,
    loading,
    error,
    hasMore,
    filters,
    fetchPosts,
    loadMore,
    updatePost
  } = useFeed();

  const { isAuthenticated } = useAuth();
  const observerTarget = useRef(null);

  // Fetch posts on mount and when filters change
  // Use JSON.stringify to properly compare filter changes
  useEffect(() => {
    fetchPosts(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(filters)]);

  // Infinite scroll implementation
  const handleObserver = useCallback((entries) => {
    const [target] = entries;
    if (target.isIntersecting && hasMore && !loading) {
      loadMore();
    }
  }, [hasMore, loading, loadMore]);

  useEffect(() => {
    const element = observerTarget.current;
    const option = {
      root: null,
      rootMargin: '100px',
      threshold: 0,
    };

    const observer = new IntersectionObserver(handleObserver, option);

    if (element) {
      observer.observe(element);
    }

    return () => {
      if (element) {
        observer.unobserve(element);
      }
    };
  }, [handleObserver]);

  // Engagement handlers
  const handleUpvote = async (postId, postType = 'post') => {
    if (postType === 'quote_post') {
      await postAPI.upvoteQuotePost(postId);
    } else {
      await postAPI.upvotePost(postId);
    }
  };

  const handleDownvote = async (postId, postType = 'post') => {
    if (postType === 'quote_post') {
      await postAPI.downvoteQuotePost(postId);
    } else {
      await postAPI.downvotePost(postId);
    }
  };

  const handleLike = async (postId, postType = 'post') => {
    if (postType === 'quote_post') {
      await postAPI.likeQuotePost(postId);
    } else {
      await postAPI.likePost(postId);
    }
  };

  const handleSave = async (postId, shouldSave) => {
    try {
      if (shouldSave) {
        await postAPI.savePost(postId);
      } else {
        await postAPI.unsavePost(postId);
      }

      // Update post in feed
      updatePost(postId, {
        user_has_saved: shouldSave,
      });
    } catch (error) {
      console.error('Failed to save/unsave post:', error);
      throw error;
    }
  };

  const handleFollowChange = (userId, isFollowing) => {
    // Update posts to reflect follow status
    posts.forEach(post => {
      if (post.author?.id === userId) {
        updatePost(post.id, {
          author: {
            ...post.author,
            is_following: isFollowing,
          },
        });
      }
    });
  };

  // Error state
  if (error && posts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 px-4">
        <svg
          className="w-16 h-16 text-gray-400 dark:text-gray-600 mb-4"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
          Failed to load posts
        </h3>
        <p className="text-gray-600 dark:text-gray-400 text-center mb-4">
          {error}
        </p>
        <button
          onClick={() => fetchPosts(true)}
          className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
        >
          Try Again
        </button>
      </div>
    );
  }

  // Empty state
  if (!loading && posts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 px-4">
        <svg
          className="w-16 h-16 text-gray-400 dark:text-gray-600 mb-4"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z"
          />
        </svg>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
          No posts yet
        </h3>
        <p className="text-gray-600 dark:text-gray-400 text-center mb-4">
          {filters.network
            ? "Follow users and communities to see their posts here."
            : filters.leagues.length > 0 || filters.hashtag || filters.community
            ? "No posts match your current filters."
            : "Be the first to create a post!"}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Initial loading state with skeleton loaders */}
      {loading && posts.length === 0 && (
        <FeedSkeleton count={3} />
      )}

      {/* Posts with periodic SignUpPrompt for unauthenticated users */}
      {posts.map((post, index) => (
        <div key={`${post.type}-${post.id}`}>
          {post.type === 'quote_post' ? (
            <QuotePostCard
              quotePost={post}
              onUpvote={(postId) => handleUpvote(postId, 'quote_post')}
              onDownvote={(postId) => handleDownvote(postId, 'quote_post')}
              onLike={(postId) => handleLike(postId, 'quote_post')}
              onSave={handleSave}
              onFollowChange={handleFollowChange}
            />
          ) : (
            <PostCard
              post={post}
              onUpvote={(postId) => handleUpvote(postId, 'post')}
              onDownvote={(postId) => handleDownvote(postId, 'post')}
              onLike={(postId) => handleLike(postId, 'post')}
              onSave={handleSave}
              onFollowChange={handleFollowChange}
            />
          )}
          {/* Show SignUpPrompt every 25 posts for unauthenticated users */}
          {!isAuthenticated && (index + 1) % 25 === 0 && (
            <SignUpPrompt index={Math.floor((index + 1) / 10)} />
          )}
        </div>
      ))}

      {/* Infinite scroll trigger */}
      {hasMore && (
        <div ref={observerTarget} className="flex justify-center py-4">
          {loading && <Loader size="sm" />}
        </div>
      )}

      {/* End of feed message */}
      {!hasMore && posts.length > 0 && (
        <div className="text-center py-8">
          <p className="text-gray-500 dark:text-gray-400">
            You've reached the end of the feed
          </p>
        </div>
      )}
    </div>
  );
};

export default CenterFeed;
