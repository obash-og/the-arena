import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiSearch, FiX, FiUser, FiUsers, FiMessageSquare } from '../shared/Icons';
import useDebounce from '../../hooks/useDebounce';
import { getSearchSuggestions, trackSearchAnalytics } from '../../services/apiHelpers';

/**
 * Enhanced Search Bar Component with suggestions dropdown
 * Features:
 * - Debounced search input (300ms)
 * - Categorized search suggestions (Posts, Users, Communities, Hashtags)
 * - Keyboard navigation (arrow keys, enter, escape)
 * - Click outside to close
 * - Loading and error states
 */
const SearchBar = ({ className = '', isMobile = false }) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [error, setError] = useState(null);

  const searchRef = useRef(null);
  const inputRef = useRef(null);

  // Debounce search query to avoid excessive API calls
  const debouncedQuery = useDebounce(query, 300);

  // Fetch search suggestions when debounced query changes
  useEffect(() => {
    const fetchSuggestions = async () => {
      if (!debouncedQuery.trim()) {
        setSuggestions(null);
        setShowSuggestions(false);
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        // Fetch suggestions from API
        const data = await getSearchSuggestions(debouncedQuery, 5);

        setSuggestions(data);
        setShowSuggestions(true);
        setSelectedIndex(-1);
      } catch (err) {
        console.error('Search suggestions error:', err);

        // Graceful fallback: show empty results instead of error
        // This provides better UX than showing an error message
        const fallbackMessage = err.status === 401
          ? 'Please log in to search'
          : err.status === 429
          ? 'Too many requests. Please wait a moment.'
          : 'Search temporarily unavailable';

        setError(fallbackMessage);
        setSuggestions({ posts: [], users: [], communities: [], hashtags: [] });
      } finally {
        setIsLoading(false);
      }
    };

    fetchSuggestions();
  }, [debouncedQuery]);

  // Click outside to close
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setShowSuggestions(false);
        setSelectedIndex(-1);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Get all suggestion items as flat array for keyboard navigation
  const getAllSuggestions = useCallback(() => {
    if (!suggestions) return [];

    const items = [];

    if (suggestions.posts?.length > 0) {
      suggestions.posts.forEach(post => items.push({ type: 'post', data: post }));
    }
    if (suggestions.users?.length > 0) {
      suggestions.users.forEach(user => items.push({ type: 'user', data: user }));
    }
    if (suggestions.communities?.length > 0) {
      suggestions.communities.forEach(community => items.push({ type: 'community', data: community }));
    }
    if (suggestions.hashtags?.length > 0) {
      suggestions.hashtags.forEach(hashtag => items.push({ type: 'hashtag', data: hashtag }));
    }

    return items;
  }, [suggestions]);

  // Handle keyboard navigation
  const handleKeyDown = (e) => {
    if (!showSuggestions) {
      if (e.key === 'Enter') {
        handleSearch(e);
      }
      return;
    }

    const allSuggestions = getAllSuggestions();

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev =>
          prev < allSuggestions.length - 1 ? prev + 1 : 0
        );
        break;

      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev =>
          prev > 0 ? prev - 1 : allSuggestions.length - 1
        );
        break;

      case 'Home':
        e.preventDefault();
        setSelectedIndex(0);
        break;

      case 'End':
        e.preventDefault();
        setSelectedIndex(allSuggestions.length - 1);
        break;

      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0 && selectedIndex < allSuggestions.length) {
          handleSuggestionClick(allSuggestions[selectedIndex]);
        } else {
          handleSearch(e);
        }
        break;

      case 'Escape':
        e.preventDefault();
        setShowSuggestions(false);
        setSelectedIndex(-1);
        inputRef.current?.blur();
        break;

      case 'Tab':
        // Allow tab to close suggestions and move to next element
        setShowSuggestions(false);
        setSelectedIndex(-1);
        break;

      default:
        break;
    }
  };

  // Handle search form submission
  const handleSearch = (e) => {
    e.preventDefault();
    if (query.trim()) {
      // Track analytics for full search submission
      trackSearchAnalytics(query, 'full_search', null);

      navigate(`/search?q=${encodeURIComponent(query)}`);
      setShowSuggestions(false);
      setSelectedIndex(-1);
      inputRef.current?.blur();
    }
  };

  // Handle suggestion click
  const handleSuggestionClick = (suggestion) => {
    const { type, data } = suggestion;

    // Track analytics for suggestion selection
    trackSearchAnalytics(query, type, data.id || data.tag);

    switch (type) {
      case 'post':
        navigate(`/posts/${data.id}`);
        break;
      case 'user':
        navigate(`/profile/${data.id}`);
        break;
      case 'community':
        navigate(`/communities/${data.slug}`);
        break;
      case 'hashtag':
        navigate(`/search?q=${encodeURIComponent('#' + data.tag)}`);
        break;
      default:
        break;
    }

    setShowSuggestions(false);
    setSelectedIndex(-1);
    setQuery('');
  };

  // Clear search
  const handleClear = () => {
    setQuery('');
    setSuggestions(null);
    setShowSuggestions(false);
    setSelectedIndex(-1);
    inputRef.current?.focus();
  };

  // Check if there are any suggestions
  const hasSuggestions = suggestions && (
    suggestions.posts?.length > 0 ||
    suggestions.users?.length > 0 ||
    suggestions.communities?.length > 0 ||
    suggestions.hashtags?.length > 0
  );

  return (
    <div ref={searchRef} className={`relative ${className}`}>
      <form onSubmit={handleSearch}>
        <div className="relative">
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            onFocus={() => query.trim() && suggestions && setShowSuggestions(true)}
            placeholder={isMobile ? "Search..." : "Search posts, users, communities..."}
            className={`w-full px-4 ${isMobile ? 'py-3' : 'py-2'} pl-10 ${query ? 'pr-10' : 'pr-4'} bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-gray-900 dark:text-white ${isMobile ? 'text-base min-h-[44px]' : 'text-sm'}`}
            aria-label="Search"
            aria-expanded={showSuggestions}
            aria-autocomplete="list"
            aria-controls="search-suggestions"
            aria-activedescendant={selectedIndex >= 0 ? `suggestion-${selectedIndex}` : undefined}
          />

          {/* Search Icon */}
          <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />

          {/* Clear Button */}
          {query && (
            <button
              type="button"
              onClick={handleClear}
              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 p-1"
              aria-label="Clear search"
            >
              <FiX className="w-4 h-4" />
            </button>
          )}
        </div>
      </form>

      {/* Search Suggestions Dropdown */}
      {showSuggestions && (
        <div
          id="search-suggestions"
          role="listbox"
          className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg max-h-96 overflow-y-auto z-50"
        >
          {isLoading && (
            <div className="p-4 text-center text-gray-500 dark:text-gray-400">
              <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500"></div>
              <p className="mt-2 text-sm">Loading suggestions...</p>
            </div>
          )}

          {!isLoading && error && (
            <div className="p-4 text-center text-red-500 dark:text-red-400">
              <p className="text-sm">{error}</p>
            </div>
          )}

          {!isLoading && !error && !hasSuggestions && (
            <div className="p-4 text-center text-gray-500 dark:text-gray-400">
              <p className="text-sm">No results found for "{query}"</p>
              <p className="text-xs mt-1">Try different keywords</p>
            </div>
          )}

          {!isLoading && !error && hasSuggestions && (
            <div className="py-2">
              {/* Posts Section */}
              {suggestions.posts?.length > 0 && (
                <SuggestionSection
                  title="Posts"
                  icon={<FiMessageSquare className="w-4 h-4" />}
                  items={suggestions.posts}
                  renderItem={(post, index) => (
                    <SuggestionItem
                      key={`post-${post.id}`}
                      itemId={`suggestion-${index}`}
                      isSelected={selectedIndex === index}
                      onClick={() => handleSuggestionClick({ type: 'post', data: post })}
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                          {post.title}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                          by {post.author}
                        </p>
                      </div>
                    </SuggestionItem>
                  )}
                  startIndex={0}
                />
              )}

              {/* Users Section */}
              {suggestions.users?.length > 0 && (
                <SuggestionSection
                  title="Users"
                  icon={<FiUser className="w-4 h-4" />}
                  items={suggestions.users}
                  renderItem={(user, index) => {
                    const itemIndex = (suggestions.posts?.length || 0) + index;
                    return (
                      <SuggestionItem
                        key={`user-${user.id}`}
                        itemId={`suggestion-${itemIndex}`}
                        isSelected={selectedIndex === itemIndex}
                        onClick={() => handleSuggestionClick({ type: 'user', data: user })}
                      >
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <div className="w-8 h-8 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center flex-shrink-0">
                            {user.avatar ? (
                              <img src={user.avatar} alt={user.username} className="w-full h-full rounded-full object-cover" />
                            ) : (
                              <FiUser className="w-4 h-4 text-gray-500" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                              {user.username}
                            </p>
                            {user.badge && (
                              <p className="text-xs text-blue-600 dark:text-blue-400">
                                {user.badge}
                              </p>
                            )}
                          </div>
                        </div>
                      </SuggestionItem>
                    );
                  }}
                  startIndex={suggestions.posts?.length || 0}
                />
              )}

              {/* Communities Section */}
              {suggestions.communities?.length > 0 && (
                <SuggestionSection
                  title="Communities"
                  icon={<FiUsers className="w-4 h-4" />}
                  items={suggestions.communities}
                  renderItem={(community, index) => {
                    const itemIndex = (suggestions.posts?.length || 0) + (suggestions.users?.length || 0) + index;
                    return (
                      <SuggestionItem
                        key={`community-${community.id}`}
                        itemId={`suggestion-${itemIndex}`}
                        isSelected={selectedIndex === itemIndex}
                        onClick={() => handleSuggestionClick({ type: 'community', data: community })}
                      >
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                            {community.name}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            {community.member_count} members
                          </p>
                        </div>
                      </SuggestionItem>
                    );
                  }}
                  startIndex={(suggestions.posts?.length || 0) + (suggestions.users?.length || 0)}
                />
              )}

              {/* Hashtags Section */}
              {suggestions.hashtags?.length > 0 && (
                <SuggestionSection
                  title="Hashtags"
                  icon={<span className="text-sm font-bold">#</span>}
                  items={suggestions.hashtags}
                  renderItem={(hashtag, index) => {
                    const itemIndex = (suggestions.posts?.length || 0) + (suggestions.users?.length || 0) + (suggestions.communities?.length || 0) + index;
                    return (
                      <SuggestionItem
                        key={`hashtag-${hashtag.tag}`}
                        itemId={`suggestion-${itemIndex}`}
                        isSelected={selectedIndex === itemIndex}
                        onClick={() => handleSuggestionClick({ type: 'hashtag', data: hashtag })}
                      >
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 dark:text-white">
                            #{hashtag.tag}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            {hashtag.post_count} posts
                          </p>
                        </div>
                      </SuggestionItem>
                    );
                  }}
                  startIndex={(suggestions.posts?.length || 0) + (suggestions.users?.length || 0) + (suggestions.communities?.length || 0)}
                />
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// Suggestion Section Component
const SuggestionSection = ({ title, icon, items, renderItem, startIndex }) => {
  if (!items || items.length === 0) return null;

  return (
    <div className="mb-2 last:mb-0">
      <div className="px-4 py-2 flex items-center gap-2 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider bg-gray-50 dark:bg-gray-900">
        {icon}
        <span>{title}</span>
      </div>
      <div>
        {items.map((item, index) => renderItem(item, index))}
      </div>
    </div>
  );
};

// Suggestion Item Component
const SuggestionItem = ({ children, isSelected, onClick, itemId }) => {
  return (
    <button
      type="button"
      role="option"
      aria-selected={isSelected}
      onClick={onClick}
      id={itemId}
      className={`w-full px-4 py-3 flex items-center gap-3 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-left focus:outline-none focus:bg-gray-100 dark:focus:bg-gray-700 ${
        isSelected ? 'bg-gray-100 dark:bg-gray-700' : ''
      }`}
    >
      {children}
    </button>
  );
};

export default SearchBar;
