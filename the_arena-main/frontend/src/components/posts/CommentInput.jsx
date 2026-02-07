import { useState } from 'react';
import Button from '../shared/Button';
import Avatar from '../shared/Avatar';
import { useAuth } from '../../contexts/AuthContext';
import usePublicAccess from '../../hooks/usePublicAccess';

const CommentInput = ({ onSubmit, loading = false, placeholder = "Write a comment...", postId }) => {
  const { user, isAuthenticated } = useAuth();
  const { requireAuth } = usePublicAccess();
  const [content, setContent] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!content.trim() || loading) return;

    try {
      await onSubmit(content.trim());
      setContent('');
    } catch (error) {
      console.error('Failed to submit comment:', error);
    }
  };

  const handleKeyDown = (e) => {
    // Submit on Ctrl+Enter or Cmd+Enter
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      handleSubmit(e);
    }
  };

  const handleFocus = (e) => {
    // Show auth prompt if not authenticated
    if (!isAuthenticated) {
      e.preventDefault();
      e.target.blur();
      requireAuth(null, 'comment', { postId });
    }
  };

  const handleClick = () => {
    // Show auth prompt if not authenticated
    if (!isAuthenticated) {
      requireAuth(null, 'comment', { postId });
    }
  };

  // Show sign-in prompt for unauthenticated users
  if (!isAuthenticated) {
    return (
      <div 
        onClick={handleClick}
        className="flex gap-3 p-4 border-t border-gray-200 dark:border-gray-700 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
      >
        <div className="w-8 h-8 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center">
          <svg className="w-4 h-4 text-gray-400 dark:text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
        </div>
        
        <div className="flex-1">
          <div className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg 
                       bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400
                       cursor-pointer">
            Sign in to comment...
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex gap-3 p-4 border-t border-gray-200 dark:border-gray-700">
      <Avatar 
        src={user?.profile_picture} 
        alt={user?.full_name || user?.username || 'User'}
        fallback={user?.full_name || user?.username || 'User'}
        size="sm"
      />
      
      <div className="flex-1">
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={handleFocus}
          placeholder={placeholder}
          rows={2}
          maxLength={1000}
          disabled={loading}
          className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg 
                   bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100
                   placeholder-gray-400 dark:placeholder-gray-500
                   focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent
                   disabled:opacity-50 disabled:cursor-not-allowed
                   resize-none"
        />
        
        <div className="flex items-center justify-between mt-2">
          <span className="text-xs text-gray-500 dark:text-gray-400">
            {content.length}/1000
          </span>
          
          <Button
            type="submit"
            size="sm"
            disabled={!content.trim() || loading}
          >
            {loading ? 'Posting...' : 'Comment'}
          </Button>
        </div>
      </div>
    </form>
  );
};

export default CommentInput;
