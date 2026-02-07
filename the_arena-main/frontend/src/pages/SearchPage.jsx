import { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { globalSearch, postAPI } from '../services/apiHelpers';
import UserResult from '../components/search/UserResult';
import CommunityResult from '../components/search/CommunityResult';
import PostCard from '../components/posts/PostCard';
import { SearchResultsSkeleton } from '../components/shared/SkeletonLoader';
import BasicLayout from '../components/layout/BasicLayout';
import useSEO from '../hooks/useSEO';
import useAuthPrompt from '../hooks/useAuthPrompt';
import usePublicAccess from '../hooks/usePublicAccess';
import usePageTitle from '../hooks/usePageTitle';

const SearchPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const query = searchParams.get('q') || '';
  const hashtag = searchParams.get('hashtag') || '';
  
  usePageTitle(query ? `Search: ${query}` : 'Search');
  
  // SEO configuration
  useSEO({
    title: query ? `Search: ${query}` : 'Search',
    description: query ? 
      `Search results for "${query}" on The Arena Hive. Find posts, communities, and users.` : 
      'Search for sports content, communities, and fans on The Arena Hive.',
    url: `${window.location.origin}/search${query ? `?q=${encodeURIComponent(query)}` : ''}`,
    type: 'website'
  });
  const { requireAuth, isPublic } = usePublicAccess();

  const [results, setResults] = useState({
    users: [],
    posts: [],
    communities: [],
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const performSearch = useCallback(async () => {
    const searchTerm = hashtag ? `#${hashtag}` : query;
    
    if (!searchTerm.trim()) {
      setResults({ users: [], posts: [], communities: [] });
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const searchResults = await globalSearch(searchTerm);
      setResults(searchResults);
    } catch (err) {
      console.error('Search failed:', err);
      setError('Failed to perform search. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [query, hashtag]);

  useEffect(() => {
    performSearch();
  }, [performSearch]);

  const handlePostEngagement = (postId) => {
    // Handler for post engagement actions with auth checks
    return {
      onUpvote: async () => {
        requireAuth(
          async () => {
            try {
              await postAPI.upvotePost(postId);
            } catch (err) {
              console.error('Failed to upvote:', err);
            }
          },
          'upvote',
          { postId }
        );
      },
      onDownvote: async () => {
        requireAuth(
          async () => {
            try {
              await postAPI.downvotePost(postId);
            } catch (err) {
              console.error('Failed to downvote:', err);
            }
          },
          'downvote',
          { postId }
        );
      },
      onLike: async () => {
        requireAuth(
          async () => {
            try {
              await postAPI.likePost(postId);
            } catch (err) {
              console.error('Failed to like:', err);
            }
          },
          'like',
          { postId }
        );
      },
      onSave: async () => {
        requireAuth(
          async () => {
            try {
              await postAPI.savePost(postId);
            } catch (err) {
              console.error('Failed to save:', err);
            }
          },
          'save',
          { postId }
        );
      },
    };
  };

  const totalResults = results.users.length + results.posts.length + results.communities.length;
  const searchTerm = hashtag ? `#${hashtag}` : query;

  if (!searchTerm.trim()) {
    return (
      <BasicLayout>
        <div className="max-w-4xl mx-auto">
          <button
            onClick={() => navigate(-1)}
            className="mb-6 flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back
          </button>

          <div className="text-center py-12">
            <svg className="w-16 h-16 mx-auto text-gray-400 dark:text-gray-600 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-2">
              Start Your Search
            </h2>
            <p className="text-gray-600 dark:text-gray-400">
              Enter a search term to find users, posts, and communities
            </p>
          </div>
        </div>
      </BasicLayout>
    );
  }

  return (
    <BasicLayout>
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <button
            onClick={() => navigate(-1)}
            className="mb-4 flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back
          </button>

          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Search Results for "{searchTerm}"
          </h1>
          {!loading && (
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              {totalResults} result{totalResults !== 1 ? 's' : ''} found
            </p>
          )}
        </div>

        {/* Public Access Banner */}
        {isPublic && totalResults > 0 && (
          <div className="mb-6 bg-gradient-to-r from-primary-50 to-accent-50 dark:from-primary-900/20 dark:to-accent-900/20 border border-primary-200 dark:border-primary-800 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <svg className="w-5 h-5 text-primary-600 dark:text-primary-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div className="flex-1">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-1">
                  Join The Arena Hive to interact
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                  Sign up to follow users, join communities, and engage with posts
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => navigate('/register')}
                    className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white text-sm font-medium rounded-lg transition-colors"
                  >
                    Create Account
                  </button>
                  <button
                    onClick={() => navigate('/login')}
                    className="px-4 py-2 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 text-sm font-medium rounded-lg border border-gray-300 dark:border-gray-600 transition-colors"
                  >
                    Sign In
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <SearchResultsSkeleton />
        )}

        {/* Error State */}
        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-6">
            <p className="text-red-800 dark:text-red-200">{error}</p>
          </div>
        )}

        {/* Results */}
        {!loading && !error && totalResults === 0 && (
          <div className="text-center py-12">
            <svg className="w-16 h-16 mx-auto text-gray-400 dark:text-gray-600 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
              No Results Found
            </h2>
            <p className="text-gray-600 dark:text-gray-400">
              Try adjusting your search terms or searching for something else
            </p>
          </div>
        )}

        {!loading && !error && totalResults > 0 && (
          <div className="space-y-8">
            {/* Users Section */}
            {results.users.length > 0 && (
              <section>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                    Users ({results.users.length})
                  </h2>
                </div>
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 divide-y divide-gray-200 dark:divide-gray-700">
                  {results.users.map((user) => (
                    <UserResult key={user.id} user={user} />
                  ))}
                </div>
              </section>
            )}

            {/* Posts Section */}
            {results.posts.length > 0 && (
              <section>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                    Posts ({results.posts.length})
                  </h2>
                </div>
                <div className="space-y-4">
                  {results.posts.map((post) => {
                    const handlers = handlePostEngagement(post.id);
                    return (
                      <PostCard
                        key={post.id}
                        post={post}
                        {...handlers}
                      />
                    );
                  })}
                </div>
              </section>
            )}

            {/* Communities Section */}
            {results.communities.length > 0 && (
              <section>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                    Communities ({results.communities.length})
                  </h2>
                </div>
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 divide-y divide-gray-200 dark:divide-gray-700">
                  {results.communities.map((community) => (
                    <CommunityResult key={community.id} community={community} />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </BasicLayout>
  );
};

export default SearchPage;

