import { useState } from "react";
import usePublicAccess from "../../hooks/usePublicAccess";

const PostEngagementFooter = ({
  post,
  onUpvote,
  onDownvote,
  onLike,
  onComment,
  onShare,
  onQuote,
  onSave,
  showComments = false,
}) => {
  const { requireAuth, isPublic } = usePublicAccess();
  const [counts, setCounts] = useState({
    upvotes: post.upvote_count || 0,
    downvotes: post.downvote_count || 0,
    likes: post.like_count || 0,
    comments: post.comment_count || 0,
    shares: post.share_count || 0,
  });

  const [userEngagement, setUserEngagement] = useState({
    hasUpvoted: post.user_has_upvoted || false,
    hasDownvoted: post.user_has_downvoted || false,
    hasLiked: post.user_has_liked || false,
    hasSaved: post.user_has_saved || false,
    hasShared: post.user_has_shared || false,
  });

  const handleUpvote = async (e) => {
    e.stopPropagation();

    // Check authentication before upvote action
    const canProceed = requireAuth(
      async () => {
        const wasUpvoted = userEngagement.hasUpvoted;
        const wasDownvoted = userEngagement.hasDownvoted;

        // Optimistic update
        setUserEngagement((prev) => ({
          ...prev,
          hasUpvoted: !wasUpvoted,
          hasDownvoted: false,
        }));

        setCounts((prev) => ({
          ...prev,
          upvotes: wasUpvoted ? prev.upvotes - 1 : prev.upvotes + 1,
          downvotes: wasDownvoted ? prev.downvotes - 1 : prev.downvotes,
        }));

        try {
          await onUpvote(post.id);
        } catch (error) {
          // Revert on error
          setUserEngagement((prev) => ({
            ...prev,
            hasUpvoted: wasUpvoted,
            hasDownvoted: wasDownvoted,
          }));
          setCounts((prev) => ({
            ...prev,
            upvotes: wasUpvoted ? prev.upvotes + 1 : prev.upvotes - 1,
            downvotes: wasDownvoted ? prev.downvotes + 1 : prev.downvotes,
          }));
        }
      },
      "upvote",
      { postId: post.id }
    );

    if (!canProceed) {
      // Auth prompt was shown, action will be executed after login
      return;
    }
  };

  const handleDownvote = async (e) => {
    e.stopPropagation();

    // Check authentication before downvote action
    const canProceed = requireAuth(
      async () => {
        const wasDownvoted = userEngagement.hasDownvoted;
        const wasUpvoted = userEngagement.hasUpvoted;

        // Optimistic update
        setUserEngagement((prev) => ({
          ...prev,
          hasDownvoted: !wasDownvoted,
          hasUpvoted: false,
        }));

        setCounts((prev) => ({
          ...prev,
          downvotes: wasDownvoted ? prev.downvotes - 1 : prev.downvotes + 1,
          upvotes: wasUpvoted ? prev.upvotes - 1 : prev.upvotes,
        }));

        try {
          await onDownvote(post.id);
        } catch (error) {
          // Revert on error
          setUserEngagement((prev) => ({
            ...prev,
            hasDownvoted: wasDownvoted,
            hasUpvoted: wasUpvoted,
          }));
          setCounts((prev) => ({
            ...prev,
            downvotes: wasDownvoted ? prev.downvotes + 1 : prev.downvotes - 1,
            upvotes: wasUpvoted ? prev.upvotes + 1 : prev.upvotes,
          }));
        }
      },
      "downvote",
      { postId: post.id }
    );

    if (!canProceed) {
      // Auth prompt was shown, action will be executed after login
      return;
    }
  };

  const handleLike = async (e) => {
    e.stopPropagation();

    // Check authentication before like action
    const canProceed = requireAuth(
      async () => {
        const wasLiked = userEngagement.hasLiked;

        // Optimistic update
        setUserEngagement((prev) => ({
          ...prev,
          hasLiked: !wasLiked,
        }));

        setCounts((prev) => ({
          ...prev,
          likes: wasLiked ? prev.likes - 1 : prev.likes + 1,
        }));

        try {
          await onLike(post.id);
        } catch (error) {
          // Revert on error
          setUserEngagement((prev) => ({
            ...prev,
            hasLiked: wasLiked,
          }));
          setCounts((prev) => ({
            ...prev,
            likes: wasLiked ? prev.likes + 1 : prev.likes - 1,
          }));
        }
      },
      "like",
      { postId: post.id }
    );

    if (!canProceed) {
      // Auth prompt was shown, action will be executed after login
      return;
    }
  };

  const handleComment = (e) => {
    e.stopPropagation();

    // Allow all users to view comment threads
    // Authentication check will be handled in CommentThread for input form
    if (onComment) {
      onComment(post.id);
    }
  };

  const handleShare = (e) => {
    e.stopPropagation();

    // Allow sharing for all users (authenticated and unauthenticated)
    if (onShare) {
      onShare(post.id, handleShareSuccess);
    }
  };

  const handleShareSuccess = (shareType, newShareCount) => {
    // Update share count after successful share
    if (newShareCount !== undefined) {
      setCounts((prev) => ({
        ...prev,
        shares: newShareCount,
      }));
    } else {
      // Increment if no specific count provided
      setCounts((prev) => ({
        ...prev,
        shares: prev.shares + 1,
      }));
    }

    // Update user engagement state for internal shares
    if (shareType === 'internal') {
      setUserEngagement((prev) => ({
        ...prev,
        hasShared: true,
      }));
    } else if (shareType === 'unshare') {
      setUserEngagement((prev) => ({
        ...prev,
        hasShared: false,
      }));
    }
  };

  const handleQuote = (e) => {
    e.stopPropagation();

    // Check authentication before quote action
    const canProceed = requireAuth(
      () => {
        if (onQuote) {
          onQuote(post.id);
        }
      },
      "quote",
      { postId: post.id }
    );

    if (!canProceed) {
      // Auth prompt was shown, action will be executed after login
      return;
    }
  };

  const handleSave = async (e) => {
    e.stopPropagation();

    // Check authentication before save action
    const canProceed = requireAuth(
      async () => {
        const wasSaved = userEngagement.hasSaved;

        // Optimistic update
        setUserEngagement((prev) => ({
          ...prev,
          hasSaved: !wasSaved,
        }));

        try {
          if (onSave) {
            await onSave(post.id, !wasSaved);
          }
        } catch (error) {
          // Revert on error
          setUserEngagement((prev) => ({
            ...prev,
            hasSaved: wasSaved,
          }));
        }
      },
      "save",
      { postId: post.id }
    );

    if (!canProceed) {
      // Auth prompt was shown, action will be executed after login
      return;
    }
  };

  return (
    <div className="px-4 py-3 border-t border-gray-200 dark:border-gray-700">
      <div className="flex items-center justify-between gap-1 sm:gap-2">
        {/* Upvote/Downvote */}
        {/* <div className="flex items-center gap-0.5 sm:gap-1">
          <button
            onClick={handleUpvote}
            className={`p-2 sm:p-2.5 rounded-lg transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center ${
              userEngagement.hasUpvoted
                ? "text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-900/30"
                : "text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 active:bg-gray-200 dark:active:bg-gray-700"
            }`}
            aria-label={isPublic ? "Sign in to upvote" : "Upvote"}
            title={isPublic ? "Sign in to upvote" : "Upvote"}
          >
            <svg
              className="w-5 h-5 sm:w-6 sm:h-6"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fillRule="evenodd"
                d="M14.707 12.707a1 1 0 01-1.414 0L10 9.414l-3.293 3.293a1 1 0 01-1.414-1.414l4-4a1 1 0 011.414 0l4 4a1 1 0 010 1.414z"
                clipRule="evenodd"
              />
            </svg>
          </button>
          <span className="text-sm sm:text-base font-medium text-gray-700 dark:text-gray-300 min-w-[2rem] text-center px-1">
            {counts.upvotes - counts.downvotes}
          </span>
          <button
            onClick={handleDownvote}
            className={`p-2 sm:p-2.5 rounded-lg transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center ${
              userEngagement.hasDownvoted
                ? "text-error-light dark:text-error-dark bg-red-50 dark:bg-red-900/30"
                : "text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 active:bg-gray-200 dark:active:bg-gray-700"
            }`}
            aria-label={isPublic ? "Sign in to downvote" : "Downvote"}
            title={isPublic ? "Sign in to downvote" : "Downvote"}
          >
            <svg
              className="w-5 h-5 sm:w-6 sm:h-6"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fillRule="evenodd"
                d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        </div> */}

        {/* Like */}
        <button
          onClick={handleLike}
          className={`flex items-center gap-1 sm:gap-2 p-2 sm:p-2.5 rounded-lg transition-colors min-w-[44px] min-h-[44px] ${
            userEngagement.hasLiked
              ? "text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-900/30"
              : "text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 active:bg-gray-200 dark:active:bg-gray-700"
          }`}
          aria-label={isPublic ? "Sign in to like" : "Like"}
          title={isPublic ? "Sign in to like" : "Like"}
        >
          <svg
            className="w-5 h-5 sm:w-6 sm:h-6"
            fill={userEngagement.hasLiked ? "currentColor" : "none"}
            stroke="currentColor"
            strokeWidth="1.5"
            viewBox="0 0 64 64"
          >
            <path d="M32,0C14.355,0,0,14.355,0,32s14.355,32,32,32c17.645,0,32-14.355,32-32S49.645,0,32,0z M61.624,36.731 l-3.885-6.439l2.681-7.88C61.439,25.425,62,28.647,62,32C62,33.61,61.869,35.189,61.624,36.731z M54.066,52.298 c-0.129-0.033-0.267-0.043-0.408-0.02L43.98,53.83c-0.021-0.118-0.057-0.236-0.123-0.345l-5.502-9.17l8.896-13.7h8.428 c0.023,0.108,0.047,0.215,0.105,0.312l5.236,8.678C59.761,44.41,57.335,48.748,54.066,52.298z M43.981,55.855l7.688-1.232 c-3.338,2.906-7.321,5.087-11.706,6.296L43.981,55.855z M12.65,9.1c5.056-4.279,11.541-6.913,18.628-7.082 c0.052,0.138,0.126,0.268,0.24,0.376l5.525,5.214l-2.185,8.156l-14.237,5.465c-0.052-0.042-0.093-0.094-0.154-0.126l-8.87-4.701 L12.65,9.1z M38.386,6.124l-4.283-4.042c3.916,0.273,7.628,1.293,10.989,2.931L38.386,6.124z M21.93,38.737l-0.816-15.554 L35.655,17.6l9.803,12.106l-8.483,13.063L21.93,38.737z M59.305,19.596c-0.031,0.054-0.072,0.098-0.093,0.159l-3.015,8.86h-9.048 L36.882,15.937l2.113-7.887l8.27-1.371c0.176-0.029,0.323-0.114,0.453-0.218C52.768,9.581,56.823,14.156,59.305,19.596z M10.311,11.307l-0.802,5.561L4.16,20.843C5.595,17.274,7.696,14.045,10.311,11.307z M3.056,24.127 c0.044-0.023,0.09-0.037,0.131-0.068l7.737-5.751l8.158,4.323l0.888,16.936c0.002,0.025,0.013,0.048,0.016,0.073l-7.71,7.629 c-0.066,0.065-0.105,0.145-0.149,0.222L4.734,44.32c-0.028-0.012-0.057-0.009-0.085-0.018C2.953,40.545,2,36.383,2,32 C2,29.275,2.372,26.638,3.056,24.127z M6.078,47.072l5.415,2.322l4.141,7.729C11.72,54.564,8.44,51.119,6.078,47.072z M18.837,58.951c-0.019-0.064-0.025-0.131-0.058-0.192l-5.317-9.924c0.076-0.043,0.155-0.08,0.22-0.145l8.027-7.942l14.507,3.888 l5.927,9.879c0.05,0.083,0.11,0.154,0.178,0.217l-5.449,6.867C35.285,61.859,33.659,62,32,62C27.28,62,22.814,60.901,18.837,58.951z" />
          </svg>
          {counts.likes > 0 && (
            <span className="text-sm sm:text-base font-medium">
              {counts.likes}
            </span>
          )}
        </button>

        {/* Comment */}
        <button
          onClick={handleComment}
          className={`flex items-center gap-1 sm:gap-2 p-2 sm:p-2.5 rounded-lg transition-colors min-w-[44px] min-h-[44px] ${
            showComments
              ? "text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-900/30"
              : "text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 active:bg-gray-200 dark:active:bg-gray-700"
          }`}
          aria-label={isPublic ? "Sign in to comment" : "Comment"}
          title={isPublic ? "Sign in to comment" : "Comment"}
        >
          <svg
            className="w-5 h-5 sm:w-6 sm:h-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
            />
          </svg>
          {counts.comments > 0 && (
            <span className="text-sm sm:text-base font-medium sm:inline">
              {counts.comments}
            </span>
          )}
        </button>

        {/* Share */}
        <button
          onClick={handleShare}
          className={`flex items-center gap-1 sm:gap-2 p-2 sm:p-2.5 rounded-lg transition-colors min-w-[44px] min-h-[44px] ${
            userEngagement.hasShared
              ? "text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-900/30"
              : "text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 active:bg-gray-200 dark:active:bg-gray-700"
          }`}
          aria-label={`Share post${counts.shares > 0 ? ` (${counts.shares} shares)` : ''}`}
          title="Share"
        >
          <svg
            className="w-5 h-5 sm:w-6 sm:h-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"
            />
          </svg>
        </button>

        {/* Quote - only show if quoting is allowed */}
        {post.allow_quoting !== false && onQuote && (
          <button
            onClick={handleQuote}
            className="p-2 sm:p-2.5 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 active:bg-gray-200 dark:active:bg-gray-700 transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
            aria-label={isPublic ? "Sign in to quote" : "Quote post"}
            title={isPublic ? "Sign in to quote" : "Quote post"}
          >
            <svg
              className="w-5 h-5 sm:w-6 sm:h-6"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              viewBox="0 0 24 24"
            >
              <path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1z" />
              <path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3c0 1 0 1 1 1z" />
            </svg>
          </button>
        )}

        {/* Save - only show for authenticated users */}
        {!isPublic && (
          <button
            onClick={handleSave}
            className={`p-2 sm:p-2.5 rounded-lg transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center ${
              userEngagement.hasSaved
                ? "text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-900/30"
                : "text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 active:bg-gray-200 dark:active:bg-gray-700"
            }`}
            aria-label={userEngagement.hasSaved ? "Unsave" : "Save"}
            title={userEngagement.hasSaved ? "Unsave" : "Save"}
          >
            <svg
              className="w-5 h-5 sm:w-6 sm:h-6"
              fill={userEngagement.hasSaved ? "currentColor" : "none"}
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"
              />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
};

export default PostEngagementFooter;
