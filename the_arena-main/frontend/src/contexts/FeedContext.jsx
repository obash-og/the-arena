import { createContext, useContext, useState, useCallback } from 'react';
import { api } from '../services/api';

const FeedContext = createContext();

export const useFeed = () => {
  const context = useContext(FeedContext);
  if (!context) {
    throw new Error('useFeed must be used within a FeedProvider');
  }
  return context;
};

export const FeedProvider = ({ children }) => {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [hasMore, setHasMore] = useState(true);
  const [nextPage, setNextPage] = useState(null);

  // Filter state
  const [filters, setFilters] = useState({
    leagues: [],
    network: false,
    hashtag: null,
    community: null,
  });

  // Fetch posts with current filters
  const fetchPosts = useCallback(async (reset = false) => {
    // Prevent fetching if already loading or if we have a rate limit error
    if (loading) {
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const params = {
        page: reset ? 1 : nextPage,
      };

      // Apply filters
      if (filters.leagues.length > 0) {
        params.league = filters.leagues.join(',');
      }
      if (filters.network) {
        params.network = 'true';
      }
      if (filters.hashtag) {
        params.hashtag = filters.hashtag;
      }
      if (filters.community) {
        params.community = filters.community;
      }

      // Fetch both regular posts and quote posts in parallel, handling 404s gracefully
      const [postsResult, quotePostsResult] = await Promise.allSettled([
        api.get('/posts/', { params }),
        api.get('/quote-posts/', { params })
      ]);

      // Handle posts response
      let regularPosts = [];
      let hasMorePosts = false;
      if (postsResult.status === 'fulfilled') {
        regularPosts = postsResult.value.data.results || postsResult.value.data;
        hasMorePosts = !!postsResult.value.data.next;
      } else if (postsResult.reason?.status !== 404) {
        // Only throw if it's not a 404 (no more pages)
        throw postsResult.reason;
      }

      // Handle quote posts response
      let quotePosts = [];
      let hasMoreQuotePosts = false;
      if (quotePostsResult.status === 'fulfilled') {
        quotePosts = quotePostsResult.value.data.results || quotePostsResult.value.data;
        hasMoreQuotePosts = !!quotePostsResult.value.data.next;
      } else if (quotePostsResult.reason?.status !== 404) {
        // Only throw if it's not a 404 (no more pages)
        throw quotePostsResult.reason;
      }

      // Transform quote posts to have a type identifier and merge with regular posts
      const transformedQuotePosts = quotePosts.map(qp => ({
        ...qp,
        type: 'quote_post',
        // Use quote post's created_at for sorting
        created_at: qp.created_at
      }));

      const transformedRegularPosts = regularPosts.map(p => ({
        ...p,
        type: 'post'
      }));

      // Merge and sort by created_at
      const allPosts = [...transformedRegularPosts, ...transformedQuotePosts].sort(
        (a, b) => new Date(b.created_at) - new Date(a.created_at)
      );

      if (reset) {
        setPosts(allPosts);
      } else {
        setPosts(prev => [...prev, ...allPosts]);
      }

      // Check if there's more data from either endpoint
      setHasMore(hasMorePosts || hasMoreQuotePosts);
      setNextPage((hasMorePosts || hasMoreQuotePosts) ? (params.page || 1) + 1 : null);
    } catch (err) {
      // Check if it's a rate limit error
      const isRateLimitError = err.status === 429 || err.message?.includes('rate_limit');
      
      if (isRateLimitError) {
        setError('Rate limit exceeded. Please wait a moment before trying again.');
        setHasMore(false); // Stop trying to load more
      } else {
        setError(err.message || 'Failed to fetch posts');
      }
      
      console.error('Failed to fetch posts:', err);
    } finally {
      setLoading(false);
    }
  }, [filters, nextPage, loading]);

  // Load more posts (pagination)
  const loadMore = useCallback(() => {
    if (!loading && hasMore) {
      fetchPosts(false);
    }
  }, [loading, hasMore, fetchPosts]);

  // Refresh feed (reset and fetch)
  const refreshFeed = useCallback(() => {
    setNextPage(1);
    fetchPosts(true);
  }, [fetchPosts]);

  // Filter by league
  const toggleLeagueFilter = useCallback((leagueCode) => {
    setFilters(prev => {
      const leagues = prev.leagues.includes(leagueCode)
        ? prev.leagues.filter(l => l !== leagueCode)
        : [...prev.leagues, leagueCode];
      return { ...prev, leagues };
    });
    setNextPage(1);
    setPosts([]); // Clear posts when filter changes
    setHasMore(true); // Reset hasMore
  }, []);

  // Filter by network
  const toggleNetworkFilter = useCallback(() => {
    setFilters(prev => ({ ...prev, network: !prev.network }));
    setNextPage(1);
    setPosts([]); // Clear posts when filter changes
    setHasMore(true); // Reset hasMore
  }, []);

  // Filter by hashtag
  const setHashtagFilter = useCallback((hashtag) => {
    setFilters(prev => ({ ...prev, hashtag }));
    setNextPage(1);
    setPosts([]); // Clear posts when filter changes
    setHasMore(true); // Reset hasMore
  }, []);

  // Filter by community
  const setCommunityFilter = useCallback((community) => {
    setFilters(prev => ({ ...prev, community }));
    setNextPage(1);
    setPosts([]); // Clear posts when filter changes
    setHasMore(true); // Reset hasMore
  }, []);

  // Clear all filters
  const clearFilters = useCallback(() => {
    setFilters({
      leagues: [],
      network: false,
      hashtag: null,
      community: null,
    });
    setNextPage(1);
    setPosts([]); // Clear posts when filter changes
    setHasMore(true); // Reset hasMore
  }, []);

  // Add a new post to the feed (prevent duplicates)
  const addPost = useCallback((post) => {
    setPosts(prev => {
      // Check if post already exists (check both id and type for quote posts)
      const exists = prev.some(p => p.id === post.id && p.type === post.type);
      if (exists) {
        return prev;
      }
      // Add type if not present
      const postWithType = {
        ...post,
        type: post.type || 'post'
      };
      return [postWithType, ...prev];
    });
  }, []);

  // Update a post in the feed
  const updatePost = useCallback((postId, updates) => {
    setPosts(prev =>
      prev.map(post => (post.id === postId ? { ...post, ...updates } : post))
    );
  }, []);

  // Remove a post from the feed
  const removePost = useCallback((postId) => {
    setPosts(prev => prev.filter(post => post.id !== postId));
  }, []);

  // Update membership status for all posts from a specific community
  // This ensures state consistency when a user joins a community
  // Requirements: 3.1, 3.2, 3.3, 5.2
  const updateCommunityMembership = useCallback((communitySlug, isMember, joinRequestStatus = null) => {
    setPosts(prev =>
      prev.map(post => {
        // Only update posts from the specified community
        if (post.community && post.community.slug === communitySlug) {
          return {
            ...post,
            is_member: isMember,
            join_request_status: joinRequestStatus,
          };
        }
        return post;
      })
    );
  }, []);

  const value = {
    // State
    posts,
    loading,
    error,
    hasMore,
    filters,

    // Actions
    fetchPosts,
    loadMore,
    refreshFeed,
    toggleLeagueFilter,
    toggleNetworkFilter,
    setHashtagFilter,
    setCommunityFilter,
    clearFilters,
    addPost,
    updatePost,
    removePost,
    updateCommunityMembership,
  };

  return <FeedContext.Provider value={value}>{children}</FeedContext.Provider>;
};

export default FeedContext;
