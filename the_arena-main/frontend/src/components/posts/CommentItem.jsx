import { useState } from 'react';
import { Link } from 'react-router-dom';
import Avatar from '../shared/Avatar';
import Button from '../shared/Button';
import { useAuth } from '../../contexts/AuthContext';

const CommentItem = ({ comment, onUpdate, onDelete }) => {
  const { user } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(comment.content);
  const [loading, setLoading] = useState(false);

  const isOwnComment = user?.id === comment.author?.id;

  const handleUpdate = async () => {
    if (!editContent.trim() || loading) return;

    try {
      setLoading(true);
      await onUpdate(comment.id, editContent.trim());
      setIsEditing(false);
    } catch (error) {
      console.error('Failed to update comment:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this comment?')) {
      return;
    }

    try {
      setLoading(true);
      await onDelete(comment.id);
    } catch (error) {
      console.error('Failed to delete comment:', error);
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setEditContent(comment.content);
    setIsEditing(false);
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now - date) / 1000);

    if (diffInSeconds < 60) return 'just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;

    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
    });
  };

  return (
    <div className="flex gap-3 p-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
      <Link to={`/profile/${comment.author?.id}`}>
        <Avatar
          src={comment.author?.profile_picture}
          alt={comment.author?.full_name || comment.author?.username || 'User'}
          fallback={comment.author?.full_name || comment.author?.username || 'User'}
          size="sm"
        />
      </Link>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          {(comment.author?.full_name || comment.author?.username) && (
            <Link
              to={`/profile/${comment.author?.id}`}
              className="font-semibold text-sm text-gray-900 dark:text-gray-100 hover:underline"
            >
              {comment.author.full_name || comment.author.username}
            </Link>
          )}

          {comment.author?.username && (
            <span className="text-xs text-gray-500 dark:text-gray-400">
              {comment.author.username}
            </span>
          )}

          <span className="text-xs text-gray-500 dark:text-gray-400">
            {formatDate(comment.created_at)}
          </span>

          {new Date(comment.updated_at) - new Date(comment.created_at) > 1000 && (
            <span className="text-xs text-gray-400 dark:text-gray-500 italic">
              (edited)
            </span>
          )}
        </div>

        {isEditing ? (
          <div className="space-y-2">
            <textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              maxLength={1000}
              rows={3}
              disabled={loading}
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg
                       bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100
                       focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent
                       disabled:opacity-50 disabled:cursor-not-allowed
                       resize-none"
            />

            <div className="flex items-center gap-2">
              <Button
                size="sm"
                onClick={handleUpdate}
                disabled={!editContent.trim() || loading}
              >
                {loading ? 'Saving...' : 'Save'}
              </Button>

              <Button
                size="sm"
                variant="ghost"
                onClick={handleCancel}
                disabled={loading}
              >
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <>
            <p className="text-sm text-gray-900 dark:text-gray-100 whitespace-pre-wrap break-words">
              {comment.content}
            </p>

            {isOwnComment && (
              <div className="flex items-center gap-3 mt-2">
                <button
                  onClick={() => setIsEditing(true)}
                  disabled={loading}
                  className="text-xs text-gray-500 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400
                           disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Edit
                </button>

                <button
                  onClick={handleDelete}
                  disabled={loading}
                  className="text-xs text-gray-500 dark:text-gray-400 hover:text-error-light dark:hover:text-error-dark
                           disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Delete
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default CommentItem;
