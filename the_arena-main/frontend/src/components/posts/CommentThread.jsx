import { useState, useEffect } from "react";
import { useAuth } from "../../contexts/AuthContext";
import CommentItem from "./CommentItem";
import CommentInput from "./CommentInput";
import Loader from "../shared/Loader";
import { commentAPI, postAPI } from "../../services/apiHelpers";

const CommentThread = ({ postId, postType = 'post' }) => {
  const { isAuthenticated } = useAuth();
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  // Fetch comments on mount
  useEffect(() => {
    fetchComments();
  }, [postId, postType]);

  const fetchComments = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = postType === 'quote_post' 
        ? await postAPI.getQuotePostComments(postId)
        : await commentAPI.getComments(postId);
      setComments(data || []);
    } catch (err) {
      setError("Failed to load comments");
      console.error("Failed to fetch comments:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddComment = async (content) => {
    try {
      setSubmitting(true);
      const newComment = postType === 'quote_post'
        ? await postAPI.addQuotePostComment(postId, content)
        : await commentAPI.addComment(postId, content);

      // Add new comment to the list
      setComments((prev) => [...prev, newComment]);
    } catch (err) {
      console.error("Failed to add comment:", err);
      throw err;
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateComment = async (commentId, content) => {
    try {
      const updatedComment = await commentAPI.updateComment(commentId, content);

      // Update comment in the list
      setComments((prev) =>
        prev.map((comment) =>
          comment.id === commentId ? updatedComment : comment
        )
      );
    } catch (err) {
      console.error("Failed to update comment:", err);
      throw err;
    }
  };

  const handleDeleteComment = async (commentId) => {
    try {
      await commentAPI.deleteComment(commentId);

      // Remove comment from the list
      setComments((prev) => prev.filter((comment) => comment.id !== commentId));
    } catch (err) {
      console.error("Failed to delete comment:", err);
      throw err;
    }
  };

  return (
    <div className="border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50">
      {/* Comment Input - Only show for authenticated users */}
      {isAuthenticated && (
        <CommentInput
          onSubmit={handleAddComment}
          loading={submitting}
          postId={postId}
        />
      )}

      {/* Loading State */}
      {loading && (
        <div className="flex justify-center py-8">
          <Loader />
        </div>
      )}

      {/* Error State */}
      {error && !loading && (
        <div className="p-4 text-center">
          <p className="text-sm text-error-light dark:text-error-dark mb-2">
            {error}
          </p>
          <button
            onClick={fetchComments}
            className="text-sm text-primary-600 dark:text-primary-400 hover:underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* Comments List */}
      {!loading && !error && (
        <>
          {comments.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                No comments yet. Be the first to comment!
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200 dark:divide-gray-700">
              {comments.map((comment) => (
                <CommentItem
                  key={comment.id}
                  comment={comment}
                  onUpdate={handleUpdateComment}
                  onDelete={handleDeleteComment}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default CommentThread;
