import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import Avatar from '../shared/Avatar';

const HotDiscussions = () => {
  const [discussions, setDiscussions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchHotDiscussions();
  }, []);

  const fetchHotDiscussions = async () => {
    try {
      // Fetch hot discussions using improved algorithm
      // Algorithm considers engagement (upvotes, comments, likes) and time decay
      const response = await api.get('/posts/hot_discussions/', {
        params: {
          limit: 5,
        },
      });
      setDiscussions(response.data.results || response.data);
    } catch (error) {
      console.error('Failed to fetch hot discussions:', error);
      setDiscussions([]);
    } finally {
      setLoading(false);
    }
  };

  const truncateText = (text, maxLength = 60) => {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  };

  // Don't render if loading is complete and there are no discussions
  if (!loading && discussions.length === 0) {
    return null;
  }

  return (
    <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-800">
        <h3 className="font-semibold text-gray-900 dark:text-white">Trending Discussions</h3>
      </div>

      <div className="p-4">
        {loading ? (
          <div className="text-center text-sm text-gray-500 dark:text-gray-400">
            Loading...
          </div>
        ) : (
          <div className="space-y-3">
            {discussions.map((post) => (
              <Link
                key={post.id}
                to={`/posts/${post.id}`}
                className="block p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                <div className="flex items-start gap-2 mb-2">
                  <Avatar
                    src={post.author?.profile_picture}
                    sizes={post.author?.optimized_profile_picture}
                    alt={post.author?.full_name || post.author?.username || 'User'}
                    size="sm"
                  />
                  <div className="flex-1 min-w-0">
                    {post.author?.full_name && (
                      <p className="text-xs font-medium text-gray-900 dark:text-white">
                        {post.author.full_name}
                      </p>
                    )}
                    {post.author?.username && (
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {post.author.username}
                      </p>
                    )}
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {post.community?.name || 'General'}
                    </p>
                  </div>
                </div>
                <p className="text-sm text-gray-700 dark:text-gray-300 mb-2">
                  {truncateText(post.content)}
                </p>
                <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-gray-400">
                  <span className="flex items-center gap-1">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                    </svg>
                    {post.comment_count || 0} comments
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default HotDiscussions;
