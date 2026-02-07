import { useState } from 'react';
import TrendingHashtags from './TrendingHashtags';
import SuggestedUsers from './SuggestedUsers';
import HotDiscussions from './HotDiscussions';
import useResponsive from '../../hooks/useResponsive';

const RightSidebar = () => {
  const { isTablet } = useResponsive();
  const [isExpanded, setIsExpanded] = useState(!isTablet);

  return (
    <div className="space-y-4">
      {/* Tablet Collapse Toggle */}
      {isTablet && (
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="w-full flex items-center justify-between p-3 bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
          aria-label={isExpanded ? 'Collapse sidebar' : 'Expand sidebar'}
        >
          <span className="font-medium text-gray-900 dark:text-white">Discover</span>
          <svg
            className={`w-5 h-5 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>
      )}

      {/* Collapsible Content */}
      <div className={`space-y-4 ${isTablet && !isExpanded ? 'hidden' : ''}`}>
        {/* Trending Hashtags */}
        <TrendingHashtags />

        {/* Suggested Users */}
        <SuggestedUsers />

        {/* Hot Discussions */}
        <HotDiscussions />

      </div>
    </div>
  );
};

export default RightSidebar;
