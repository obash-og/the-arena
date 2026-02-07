import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import PostCard from '../components/posts/PostCard';
import { PostDetailSkeleton } from '../components/shared/SkeletonLoader';
import usePostEngagement from '../hooks/usePostEngagement';
import { postAPI } from '../services/apiHelpers';
import BasicLayout from '../components/layout/BasicLayout';
import useSEO from '../hooks/useSEO';
import usePublicAccess from '../hooks/usePublicAccess';
import usePageTitle from '../hooks/usePageTitle';

const PostDetailPage = () => {
  const { postId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const { requireAuth } = usePublicAccess();
  
  const [post, setPost] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isSaved, setIsSaved] = useState(false);

  usePageTitle(post ? `${post.author?.username}'s Post` : 'Post');

  // SEO configuration - updates when post loads
  useSEO({
    title: post ? `${post.author?.username}'s Post` : 'Post',
    description: post ? 
      (post.content?.substring(0, 160) || 'View this post on The Arena Hive') : 
      'View sports predictions and discussions on The Arena Hive',
    url: `${window.location.origin}/posts/${postId}`,
    type: 'article',
    image: post?.image_url || undefined,
    structuredData: post ? {
      '@context': 'https://schema.org',
      '@type': 'SocialMediaPosting',
      headline: post.content?.substring(0, 100) || 'Post on The Arena Hive',
      author: {
        '@type': 'Person',
        name: post.author?.username || 'Anonymous'
      },
      datePublished: post.created_at,
      image: post.image_url || undefined,
      interactionStatistic: [
        {
          '@type': 'InteractionCounter',
          interactionType: 'https://schema.org/LikeAction',
          userInteractionCount: post.like_count || 0
        },
        {
          '@type': 'InteractionCounter',
          interactionType: 'https://schema.org/CommentAction',
          userInteractionCount: post.comment_count || 0
        }
      ]
    } : undefined
  });

  const { engagement, toggleUpvote, toggleDownvote, toggleLike } = 
    usePostEngagement(post);

  const [showComments, setShowComments] = useState(false);

  const loadPost = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const data = await postAPI.getPost(postId);
      setPost(data);
      setIsSaved(data.user_has_saved || false);
      
      // Open comments if coming from auth prompt
      if (location.state?.openComments) {
        setShowComments(true);
      }
    } catch (err) {
      console.error('Failed to fetch post:', err);
      setError(err.response?.status === 404 
        ? 'Post not found' 
        : 'Failed to load post');
    } finally {
      setIsLoading(false);
    }
  }, [postId, location.state]);

  useEffect(() => {
    loadPost();
  }, [loadPost]);

  const handleUpvote = async () => {
    requireAuth(async () => {
      try {
        await toggleUpvote(postId);
        // Update local post state with engagement data
        setPost(prev => ({
          ...prev,
          upvote_count: engagement.upvoteCount,
          downvote_count: engagement.downvoteCount,
          user_has_upvoted: engagement.hasUpvoted,
          user_has_downvoted: engagement.hasDownvoted,
        }));
      } catch (err) {
        console.error('Failed to upvote:', err);
      }
    }, 'upvote', { postId });
  };

  const handleDownvote = async () => {
    requireAuth(async () => {
      try {
        await toggleDownvote(postId);
        // Update local post state with engagement data
        setPost(prev => ({
          ...prev,
          upvote_count: engagement.upvoteCount,
          downvote_count: engagement.downvoteCount,
          user_has_upvoted: engagement.hasUpvoted,
          user_has_downvoted: engagement.hasDownvoted,
        }));
      } catch (err) {
        console.error('Failed to downvote:', err);
      }
    }, 'downvote', { postId });
  };

  const handleLike = async () => {
    requireAuth(async () => {
      try {
        await toggleLike(postId);
        // Update local post state with engagement data
        setPost(prev => ({
          ...prev,
          like_count: engagement.likeCount,
          user_has_liked: engagement.hasLiked,
        }));
      } catch (err) {
        console.error('Failed to like:', err);
      }
    }, 'like', { postId });
  };

  const handleSave = async () => {
    requireAuth(async () => {
      try {
        if (isSaved) {
          await postAPI.unsavePost(postId);
          setIsSaved(false);
        } else {
          await postAPI.savePost(postId);
          setIsSaved(true);
        }
        
        // Update local post state
        setPost(prev => ({
          ...prev,
          user_has_saved: !isSaved,
        }));
      } catch (err) {
        console.error('Failed to save/unsave post:', err);
      }
    }, 'save', { postId });
  };

  const handleFollowChange = (isFollowing) => {
    // Update the post's author following state
    setPost(prev => ({
      ...prev,
      author: {
        ...prev.author,
        is_following: isFollowing,
      },
    }));
  };

  const handleDelete = () => {
    // Navigate back to dashboard after deletion
    navigate('/dashboard');
  };

  if (isLoading) {
    return (
      <BasicLayout>
        <PostDetailSkeleton />
      </BasicLayout>
    );
  }

  if (error || !post) {
    return (
      <BasicLayout>
        <div className="text-center py-12">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            {error || 'Post not found'}
          </h2>
          <button
            onClick={() => navigate(isAuthenticated ? '/dashboard' : '/')}
            className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
          >
            {isAuthenticated ? 'Back to Dashboard' : 'Back to Feed'}
          </button>
        </div>
      </BasicLayout>
    );
  }

  return (
    <BasicLayout>
      <div className="max-w-3xl mx-auto">
        {/* Back Button */}
        <button
          onClick={() => navigate(-1)}
          className="mb-6 flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back
        </button>

        {/* Post Card with full engagement */}
        <PostCard
          post={post}
          onUpvote={handleUpvote}
          onDownvote={handleDownvote}
          onLike={handleLike}
          onSave={handleSave}
          onFollowChange={handleFollowChange}
          onDelete={handleDelete}
          initialShowComments={showComments}
        />
      </div>
    </BasicLayout>
  );
};

export default PostDetailPage;

