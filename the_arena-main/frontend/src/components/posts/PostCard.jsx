import { useState, useCallback, useMemo, memo } from "react";
import PostHeader from "./PostHeader";
import PostBody from "./PostBody";
import PostEngagementFooter from "./PostEngagementFooter";
import CommentThread from "./CommentThread";
import ShareModal from "./ShareModal";
import QuotePostModal from "./QuotePostModal";
import EditPostModal from "./EditPostModal";
import { useAuth } from "../../contexts/AuthContext";
import usePostCreation from "../../hooks/usePostCreation";
import { useFeed } from "../../contexts/FeedContext";

const PostCard = memo(
  ({
    post,
    onUpvote,
    onDownvote,
    onLike,
    onSave,
    onFollowChange,
    onDelete,
    initialShowComments = false,
  }) => {
    const [showComments, setShowComments] = useState(initialShowComments);
    const [showShareModal, setShowShareModal] = useState(false);
    const [showQuoteModal, setShowQuoteModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

    // Local state for community membership (optimistic updates)
    // Task 10: Local state tracks optimistic updates from PostHeader
    const [localPost, setLocalPost] = useState(post);

    const { user } = useAuth();
    const { deletePost, loading: deleteLoading } = usePostCreation();
    const { removePost, updateCommunityMembership, addPost } = useFeed();

    // Memoize expensive computations
    const isAuthor = useMemo(() => {
      return (
        user &&
        post.author &&
        (user.id === post.author.id || user.id === post.author)
      );
    }, [user, post.author]);

    const postUrl = useMemo(() => {
      return `${window.location.origin}/posts/${post.id}`;
    }, [post.id]);

    // Memoize event handlers to prevent unnecessary re-renders
    const handleCommentClick = useCallback(() => {
      setShowComments((prev) => !prev);
    }, []);

    const handleShareClick = useCallback(() => {
      setShowShareModal(true);
    }, []);

    const handleQuoteClick = useCallback(() => {
      setShowQuoteModal(true);
    }, []);

    const handleEditClick = useCallback(() => {
      setShowEditModal(true);
    }, []);

    const handleDeleteClick = useCallback(() => {
      setShowDeleteConfirm(true);
    }, []);

    const handleConfirmDelete = useCallback(async () => {
      const result = await deletePost(post.id);
      if (result.success) {
        removePost(post.id);
        if (onDelete) {
          onDelete(post.id);
        }
      }
      setShowDeleteConfirm(false);
    }, [deletePost, post.id, removePost, onDelete]);


    const handleCommunityJoin = useCallback((communitySlug, isMember, joinRequestStatus = null) => {
      setLocalPost(prevPost => ({
        ...prevPost,
        is_member: isMember,
        join_request_status: joinRequestStatus,
      }));
      if (updateCommunityMembership) {
        updateCommunityMembership(communitySlug, isMember, joinRequestStatus);
      }

    }, [updateCommunityMembership]);

    return (
      <>
        <article className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-md transition-shadow w-full">
          {/* Post Header with Edit/Delete Options */}
          <div className="relative">
            <PostHeader
              post={localPost}
              onFollowChange={onFollowChange}
              onCommunityJoin={handleCommunityJoin}
            />

            {/* Edit/Delete Menu for Author */}
            {isAuthor && (
              <div className="absolute top-2 right-2 sm:top-4 sm:right-4">
                <div className="flex gap-1 sm:gap-2">
                  <button
                    onClick={handleEditClick}
                    className="p-2 sm:p-2.5 text-gray-600 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-gray-100 dark:hover:bg-gray-700 active:bg-gray-200 dark:active:bg-gray-600 rounded-full transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
                    aria-label="Edit post"
                    title="Edit post"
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
                        d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                      />
                    </svg>
                  </button>
                  <button
                    onClick={handleDeleteClick}
                    className="p-2 sm:p-2.5 text-gray-600 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-gray-100 dark:hover:bg-gray-700 active:bg-gray-200 dark:active:bg-gray-600 rounded-full transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
                    aria-label="Delete post"
                    title="Delete post"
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
                        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                      />
                    </svg>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Post Body */}
          <PostBody post={localPost} />

          {/* Engagement Footer */}
          <PostEngagementFooter
            post={localPost}
            onUpvote={onUpvote}
            onDownvote={onDownvote}
            onLike={onLike}
            onComment={handleCommentClick}
            onShare={handleShareClick}
            onQuote={handleQuoteClick}
            onSave={onSave}
            showComments={showComments}
          />

          {/* Comment Thread */}
          {showComments && <CommentThread postId={post.id} />}
        </article>

        {/* Share Modal */}
        <ShareModal
          isOpen={showShareModal}
          onClose={() => setShowShareModal(false)}
          post={localPost}
          onShareSuccess={(shareType, newShareCount) => {
            // Update local post share count
            const updatedShareCount = newShareCount !== undefined
              ? newShareCount
              : (localPost.share_count || 0) + (shareType === 'unshare' ? -1 : 1);

            setLocalPost(prev => ({
              ...prev,
              share_count: updatedShareCount,
              user_has_shared: shareType !== 'unshare',
            }));
          }}
        />

        {/* Quote Modal */}
        <QuotePostModal
          isOpen={showQuoteModal}
          onClose={() => setShowQuoteModal(false)}
          originalPost={localPost}
          onQuoteSuccess={(quotePost) => {
            // Add quote post to feed with type identifier
            addPost({
              ...quotePost,
              type: 'quote_post'
            });
          }}
        />

        {/* Edit Modal */}
        <EditPostModal
          isOpen={showEditModal}
          onClose={() => setShowEditModal(false)}
          post={post}
        />

        {/* Delete Confirmation Modal */}
        {showDeleteConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50">
            <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md w-full">
              <h3 className="text-lg font-semibold text-text-light dark:text-text-dark mb-4">
                Delete Post
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                Are you sure you want to delete this post? This action cannot be
                undone.
              </p>
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  disabled={deleteLoading}
                  className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmDelete}
                  disabled={deleteLoading}
                  className="px-4 py-2 bg-red-600 text-white hover:bg-red-700 rounded-lg transition-colors disabled:opacity-50"
                >
                  {deleteLoading ? "Deleting..." : "Delete"}
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }
);

PostCard.displayName = "PostCard";

export default PostCard;
