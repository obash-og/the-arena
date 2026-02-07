import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';

const MyCommunitiesList = () => {
  const { isAuthenticated } = useAuth();
  const [communities, setCommunities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isExpanded, setIsExpanded] = useState(true);

  useEffect(() => {
    // Only fetch if user is authenticated
    if (isAuthenticated) {
      fetchMyCommunities();
    } else {
      setLoading(false);
    }
  }, [isAuthenticated]);

  const fetchMyCommunities = async () => {
    try {
      const response = await api.get('/communities/my-communities/');
      setCommunities(response.data.results || response.data);
    } catch (error) {
      console.error('Failed to fetch communities:', error);
    } finally {
      setLoading(false);
    }
  };

  // Don't render for unauthenticated users
  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="border border-gray-200 dark:border-gray-800 rounded-lg overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 dark:bg-gray-800/50 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
      >
        <span className="font-semibold text-gray-900 dark:text-white">My Communities</span>
        <svg
          className={`w-5 h-5 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Communities List */}
      {isExpanded && (
        <div className="p-2">
          {loading ? (
            <div className="px-3 py-4 text-center text-sm text-gray-500 dark:text-gray-400">
              Loading...
            </div>
          ) : communities.length === 0 ? (
            <div className="px-3 py-4 text-center">
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">
                You haven't joined any communities yet
              </p>
              <Link
                to="/communities"
                className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
              >
                Explore Communities
              </Link>
            </div>
          ) : (
            <div className="space-y-1">
              {communities.map((community) => (
                <Link
                  key={community.id}
                  to={`/communities/${community.slug}`}
                  className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                >
                  {community.logo ? (
                    <img
                      src={community.logo}
                      alt={community.name}
                      className="w-8 h-8 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                      <span className="text-white text-xs font-bold">
                        {community.name.charAt(0)}
                      </span>
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                      {community.name}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {community.member_count} members
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default MyCommunitiesList;
