import { useState, useCallback, useMemo, memo } from "react";
import { Link } from "react-router-dom";
import PostHeader from "./PostHeader";
import PostEngagementFooter from "./PostEngagementFooter";
import EmbeddedPost from "./EmbeddedPost";
import CommentThread from "./CommentThread";
import ShareModal from "./ShareModal";
import { useAuth } from "../../contexts/AuthContext";

/**
 * QuotePostCard Component
 * 
 * Displays a quote post with user commentary above the embedded original post.
 * Requirements: 2.5, 2.6, 2.7
 */
const QuotePostCard = memo(
  ({
    quotePost,
    onUpvote,
    onDownvote,
    onLike,
    onSave,
    onFollowChange,
    initialShowComments = false,
  }) => {
    const [showComments, setShowComments] = useState(initialShowComments);
    const [showShareModal, setShowShareModal] = useState(false);
    const [localQuotePost, setLocalQuotePost] = useState(quotePost);

    const { user } = useAuth();

    const isAuthor = useMemo(() => {
      return (
        user &&
        quotePost.author &&
        (user.id === quotePost.author.id || user.id === quotePost.author)
      );
    }, [user, quotePost.author]);

    const handleCommentClick = useCallback(() => {
      setShowComments((prev) => !prev);
    }, []);

    const handleShareClick = useCallback(() => {
      setShowShareModal(true);
    }, []);

    // Render hashtags as links
    const renderContentWithHashtags = (text) => {
      if (!text) return null;

      const parts = text.split(/(#\w+)/g);
      
      return parts.map((part, index) => {
        if (part.startsWith('#')) {
          const hashtag = part.substring(1);
          return (
            <Link
              key={index}
              to={`/feed?hashtag=${hashtag}`}
              className="text-primary-600 dark:text-primary-400 hover:underline font-medium"
              onClick={(e) => e.stopPropagation()}
            >
              {part}
            </Link>
          );
        }
        return <span key={index}>{part}</span>;
      });
    };

    return (
      <>
        <article className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-md transition-shadow w-full">
          {/* Quote Post Header */}
          <PostHeader 
            post={{
              ...localQuotePost,
              // Map quote post fields to post fields for header display
              id: localQuotePost.id,
              author: localQuotePost.author,
              created_at: localQuotePost.created_at,
              community: null, // Quote posts don't have communities
            }} 
            onFollowChange={onFollowChange}
          />

          {/* Quote Post Body - User Commentary */}
          <div className="px-4 pb-3">
            {/* Commentary */}
            {localQuotePost.commentary && (
              <p className="text-gray-900 dark:text-gray-100 whitespace-pre-wrap break-words mb-4">
                {renderContentWithHashtags(localQuotePost.commentary)}
              </p>
            )}

            {/* Embedded Original Post */}
            <div className="mt-3">
              <EmbeddedPost 
                post={localQuotePost.original_post}
                onClick={() => {
                  // Navigation is handled by the Link in EmbeddedPost
                }}
              />
            </div>
          </div>

          {/* Engagement Footer */}
          <PostEngagementFooter
            post={{
              ...localQuotePost,
              // Map quote post engagement fields from API
              upvote_count: localQuotePost.upvote_count || 0,
              downvote_count: localQuotePost.downvote_count || 0,
              like_count: localQuotePost.like_count || 0,
              comment_count: localQuotePost.comment_count || 0,
              share_count: localQuotePost.share_count || 0,
              user_has_upvoted: localQuotePost.user_has_upvoted || false,
              user_has_downvoted: localQuotePost.user_has_downvoted || false,
              user_has_liked: localQuotePost.user_has_liked || false,
              user_has_saved: false,
              user_has_shared: false,
            }}
            onUpvote={onUpvote}
            onDownvote={onDownvote}
            onLike={onLike}
            onComment={handleCommentClick}
            onShare={handleShareClick}
            onSave={onSave}
            showComments={showComments}
          />

          {/* Comment Thread */}
          {showComments && <CommentThread postId={quotePost.id} postType="quote_post" />}
        </article>

        {/* Share Modal */}
        <ShareModal
          isOpen={showShareModal}
          onClose={() => setShowShareModal(false)}
          post={{
            ...localQuotePost,
            // Ensure post has required fields for ShareModal
            id: localQuotePost.id,
            author: localQuotePost.author,
            content: localQuotePost.commentary,
            share_count: localQuotePost.share_count || 0,
            user_has_shared: false,
          }}
          onShareSuccess={(shareType) => {
            setLocalQuotePost(prev => ({
              ...prev,
              share_count: (prev.share_count || 0) + (shareType === 'unshare' ? -1 : 1),
            }));
          }}
        />
      </>
    );
  }
);

QuotePostCard.displayName = "QuotePostCard";

export default QuotePostCard;
