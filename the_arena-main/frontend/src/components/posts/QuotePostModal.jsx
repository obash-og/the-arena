import { useState, useEffect } from 'react';
import Modal from '../shared/Modal';
import Button from '../shared/Button';
import ResponsiveImage from '../shared/ResponsiveImage';
import { postAPI } from '../../services/apiHelpers';
import { toast } from '../../utils/toast';
import { useAuth } from '../../contexts/AuthContext';

/**
 * QuotePostModal Component
 *
 * Allows users to quote posts with their own commentary.
 * Requirements: 2.1, 2.2, 2.3, 2.4, 2.5
 */
const QuotePostModal = ({ isOpen, onClose, originalPost, onQuoteSuccess }) => {
  const { user } = useAuth();
  const [commentary, setCommentary] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const MAX_COMMENTARY_LENGTH = 5000;
  const remainingChars = MAX_COMMENTARY_LENGTH - commentary.length;

  // Reset state when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setCommentary('');
      setError('');
    }
  }, [isOpen]);

  /**
   * Handle commentary input change
   * Requirements: 2.3, 2.4
   */
  const handleCommentaryChange = (e) => {
    const value = e.target.value;

    // Clear error when user starts typing
    if (error) {
      setError('');
    }

    // Enforce max length
    if (value.length <= MAX_COMMENTARY_LENGTH) {
      setCommentary(value);
    }
  };

  /**
   * Validate commentary before submission
   * Requirements: 2.1, 2.3, 2.4
   */
  const validateCommentary = () => {
    if (!commentary.trim()) {
      setError('Please add your commentary');
      return false;
    }

    if (commentary.length > MAX_COMMENTARY_LENGTH) {
      setError(`Commentary cannot exceed ${MAX_COMMENTARY_LENGTH} characters`);
      return false;
    }

    return true;
  };

  /**
   * Handle quote post creation
   * Requirements: 2.1, 2.2, 2.3, 2.4, 2.5
   */
  const handleSubmit = async () => {
    // Validate before submission
    if (!validateCommentary()) {
      return;
    }

    if (!user) {
      toast.error('Please sign in to quote posts');
      return;
    }

    if (isSubmitting) return;

    setIsSubmitting(true);
    setError('');

    try {
      const quotePost = await postAPI.createQuotePost(originalPost.id, commentary);

      toast.success('Quote post created successfully!');

      // Call success callback
      if (onQuoteSuccess) {
        onQuoteSuccess(quotePost);
      }

      // Close modal
      onClose();
    } catch (err) {
      console.error('Failed to create quote post:', err);

      // Handle specific error messages
      if (err.response?.data?.commentary) {
        setError(err.response.data.commentary[0]);
      } else if (err.response?.data?.original_post_id) {
        setError('Original post not found');
      } else if (err.message) {
        setError(err.message);
      } else {
        setError('Failed to create quote post. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  /**
   * Handle keyboard shortcuts
   * Requirements: 10.2, 10.3
   */
  const handleKeyDown = (e) => {
    // Submit on Ctrl/Cmd + Enter
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      handleSubmit();
    }
  };

  if (!originalPost) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Quote Post" size="lg">
      <div className="space-y-4">
        {/* Commentary Input */}
        <div>
          <label
            htmlFor="quote-commentary"
            className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
          >
            Add your commentary
          </label>
          <textarea
            id="quote-commentary"
            value={commentary}
            onChange={handleCommentaryChange}
            onKeyDown={handleKeyDown}
            placeholder="Share your thoughts about this post..."
            rows={4}
            className={`w-full px-3 py-2 border rounded-lg resize-none
                       bg-white dark:bg-gray-700
                       text-gray-900 dark:text-gray-100
                       placeholder-gray-400 dark:placeholder-gray-500
                       focus:outline-none focus:ring-2 focus:ring-primary-500
                       ${error ? 'border-red-500 dark:border-red-400' : 'border-gray-300 dark:border-gray-600'}`}
            aria-label="Quote post commentary"
            aria-describedby={error ? "commentary-error" : "commentary-counter"}
            aria-invalid={!!error}
            disabled={isSubmitting}
          />

          {/* Character Counter */}
          <div className="flex items-center justify-between mt-2">
            <div>
              {error && (
                <p
                  id="commentary-error"
                  className="text-sm text-red-600 dark:text-red-400"
                  role="alert"
                >
                  {error}
                </p>
              )}
            </div>
            <p
              id="commentary-counter"
              className={`text-sm ${
                remainingChars < 100
                  ? 'text-orange-600 dark:text-orange-400 font-medium'
                  : 'text-gray-500 dark:text-gray-400'
              }`}
              aria-live="polite"
            >
              {remainingChars.toLocaleString()} characters remaining
            </p>
          </div>
        </div>

        {/* Embedded Original Post Preview */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Quoting
          </label>
          <div
            className="border-2 border-gray-300 dark:border-gray-600 rounded-lg p-4
                       bg-gray-50 dark:bg-gray-800/50"
            role="article"
            aria-label="Original post preview"
          >
            {/* Original Post Author */}
            <div className="flex items-center gap-3 mb-3">
              {originalPost.author?.optimized_profile_picture || originalPost.author?.profile_picture ? (
                <ResponsiveImage
                  src={originalPost.author.profile_picture}
                  sizes={originalPost.author.optimized_profile_picture}
                  alt={`${originalPost.author.username}'s profile`}
                  className="w-10 h-10 rounded-full"
                  aspectRatio="1"
                  objectFit="cover"
                  lazy={false}
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-primary-100 dark:bg-primary-900/30
                              flex items-center justify-center">
                  <span className="text-primary-600 dark:text-primary-400 font-semibold text-lg">
                    {originalPost.author?.username?.[0]?.toUpperCase() || 'U'}
                  </span>
                </div>
              )}
              <div>
                <p className="font-semibold text-gray-900 dark:text-gray-100">
                  {originalPost.author?.username || 'Unknown User'}
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {new Date(originalPost.created_at).toLocaleDateString()}
                </p>
              </div>
            </div>

            {/* Original Post Content */}
            <div className="text-gray-700 dark:text-gray-300 mb-3 whitespace-pre-wrap break-words">
              {originalPost.content}
            </div>

            {/* Original Post Image */}
            {(originalPost.optimized_image || originalPost.image) && (
              <div className="mt-3 group">
                <ResponsiveImage
                  src={originalPost.image}
                  sizes={originalPost.optimized_image}
                  alt="Post content"
                  className="rounded-lg w-full max-h-64"
                  objectFit="cover"
                  lazy={false}
                  clickToView={true}
                />
              </div>
            )}

            {/* Original Post Video */}
            {originalPost.video_url && (
              <div className="mt-3 aspect-video">
                <iframe
                  src={originalPost.video_url}
                  title="Post video"
                  className="w-full h-full rounded-lg"
                  allowFullScreen
                />
              </div>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
          <Button
            onClick={onClose}
            variant="ghost"
            size="md"
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            variant="primary"
            size="md"
            loading={isSubmitting}
            disabled={isSubmitting || !commentary.trim()}
          >
            {isSubmitting ? 'Creating...' : 'Quote Post'}
          </Button>
        </div>

        {/* Keyboard Shortcut Hint */}
        <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
          Press Ctrl+⏎ (⌘+⏎ on Mac) to submit
        </p>
      </div>
    </Modal>
  );
};

export default QuotePostModal;
