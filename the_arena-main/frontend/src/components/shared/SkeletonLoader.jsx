/**
 * SkeletonLoader Component
 * 
 * Provides skeleton loading states for various content types.
 * Used to improve perceived performance while content is loading.
 * 
 * Requirements: 1.4 - Optimize initial load time with skeleton loaders
 */

/**
 * Base skeleton element with shimmer animation
 */
const Skeleton = ({ className = '', variant = 'default' }) => {
  const variants = {
    default: 'bg-gray-200 dark:bg-gray-700',
    light: 'bg-gray-100 dark:bg-gray-800',
    card: 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700',
  };

  return (
    <div
      className={`animate-pulse ${variants[variant]} rounded ${className}`}
      role="status"
      aria-label="Loading"
    >
      <span className="sr-only">Loading...</span>
    </div>
  );
};

/**
 * Skeleton for PostCard component
 */
export const PostCardSkeleton = () => {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4 space-y-4">
      {/* Header */}
      <div className="flex items-start gap-3">
        {/* Avatar */}
        <Skeleton className="w-10 h-10 rounded-full flex-shrink-0" />
        
        <div className="flex-1 space-y-2">
          {/* Author name */}
          <Skeleton className="h-4 w-32" />
          {/* Timestamp */}
          <Skeleton className="h-3 w-24" />
        </div>
      </div>

      {/* Content */}
      <div className="space-y-2">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-4 w-4/6" />
      </div>

      {/* Image placeholder (optional) */}
      <Skeleton className="h-64 w-full" />

      {/* Footer actions */}
      <div className="flex items-center gap-4 pt-2">
        <Skeleton className="h-8 w-16" />
        <Skeleton className="h-8 w-16" />
        <Skeleton className="h-8 w-16" />
        <Skeleton className="h-8 w-16" />
      </div>
    </div>
  );
};

/**
 * Skeleton for CommunityCard component
 */
export const CommunityCardSkeleton = () => {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
      {/* Banner */}
      <Skeleton className="h-24 w-full rounded-none" />
      
      <div className="p-4 space-y-3">
        {/* Icon and name */}
        <div className="flex items-center gap-3">
          <Skeleton className="w-12 h-12 rounded-lg flex-shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>

        {/* Description */}
        <div className="space-y-2">
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-4/5" />
        </div>

        {/* Stats */}
        <div className="flex items-center gap-4">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-3 w-20" />
        </div>

        {/* Join button */}
        <Skeleton className="h-10 w-full" />
      </div>
    </div>
  );
};

/**
 * Skeleton for LeaderboardTable row
 */
export const LeaderboardRowSkeleton = () => {
  return (
    <div className="flex items-center gap-4 p-4 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
      {/* Rank */}
      <Skeleton className="w-8 h-6" />
      
      {/* Avatar */}
      <Skeleton className="w-10 h-10 rounded-full flex-shrink-0" />
      
      {/* User info */}
      <div className="flex-1 space-y-2">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-3 w-24" />
      </div>
      
      {/* Score */}
      <Skeleton className="w-16 h-6" />
    </div>
  );
};

/**
 * Skeleton for UserResult in search
 */
export const UserResultSkeleton = () => {
  return (
    <div className="flex items-center gap-4 p-4">
      {/* Avatar */}
      <Skeleton className="w-12 h-12 rounded-full flex-shrink-0" />
      
      {/* User info */}
      <div className="flex-1 space-y-2">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-3 w-32" />
      </div>
      
      {/* Follow button */}
      <Skeleton className="w-24 h-9" />
    </div>
  );
};

/**
 * Skeleton for CommunityResult in search
 */
export const CommunityResultSkeleton = () => {
  return (
    <div className="flex items-center gap-4 p-4">
      {/* Icon */}
      <Skeleton className="w-12 h-12 rounded-lg flex-shrink-0" />
      
      {/* Community info */}
      <div className="flex-1 space-y-2">
        <Skeleton className="h-4 w-48" />
        <Skeleton className="h-3 w-36" />
        <Skeleton className="h-3 w-28" />
      </div>
      
      {/* Join button */}
      <Skeleton className="w-24 h-9" />
    </div>
  );
};

/**
 * Skeleton for feed with multiple posts
 */
export const FeedSkeleton = ({ count = 3 }) => {
  return (
    <div className="space-y-4">
      {Array.from({ length: count }).map((_, index) => (
        <PostCardSkeleton key={index} />
      ))}
    </div>
  );
};

/**
 * Skeleton for communities grid
 */
export const CommunitiesGridSkeleton = ({ count = 6 }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: count }).map((_, index) => (
        <CommunityCardSkeleton key={index} />
      ))}
    </div>
  );
};

/**
 * Skeleton for leaderboard table
 */
export const LeaderboardSkeleton = ({ count = 10 }) => {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
      {Array.from({ length: count }).map((_, index) => (
        <LeaderboardRowSkeleton key={index} />
      ))}
    </div>
  );
};

/**
 * Skeleton for search results
 */
export const SearchResultsSkeleton = () => {
  return (
    <div className="space-y-8">
      {/* Users section */}
      <div>
        <Skeleton className="h-6 w-32 mb-4" />
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 divide-y divide-gray-200 dark:divide-gray-700">
          {Array.from({ length: 3 }).map((_, index) => (
            <UserResultSkeleton key={index} />
          ))}
        </div>
      </div>

      {/* Posts section */}
      <div>
        <Skeleton className="h-6 w-32 mb-4" />
        <div className="space-y-4">
          {Array.from({ length: 2 }).map((_, index) => (
            <PostCardSkeleton key={index} />
          ))}
        </div>
      </div>

      {/* Communities section */}
      <div>
        <Skeleton className="h-6 w-32 mb-4" />
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 divide-y divide-gray-200 dark:divide-gray-700">
          {Array.from({ length: 2 }).map((_, index) => (
            <CommunityResultSkeleton key={index} />
          ))}
        </div>
      </div>
    </div>
  );
};

/**
 * Skeleton for post detail page
 */
export const PostDetailSkeleton = () => {
  return (
    <div className="space-y-6">
      {/* Main post */}
      <PostCardSkeleton />

      {/* Comments section */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4">
        <Skeleton className="h-6 w-32 mb-4" />
        
        {/* Comment input */}
        <div className="mb-6">
          <Skeleton className="h-24 w-full" />
        </div>

        {/* Comments */}
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="flex gap-3">
              <Skeleton className="w-8 h-8 rounded-full flex-shrink-0" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-4/5" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/**
 * Skeleton for MiniLeagueCard component
 */
export const MiniLeagueCardSkeleton = () => {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex-1 space-y-2">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-5 w-20" />
        </div>
        <Skeleton className="w-12 h-12 rounded-full flex-shrink-0" />
      </div>

      {/* Description */}
      <div className="space-y-2">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4" />
      </div>

      {/* Stats */}
      <div className="flex items-center gap-4">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-4 w-20" />
      </div>

      {/* Creator info */}
      <div className="pt-3 border-t border-gray-200 dark:border-gray-700">
        <Skeleton className="h-3 w-32" />
      </div>
    </div>
  );
};

/**
 * Skeleton for mini-leagues grid
 */
export const MiniLeaguesGridSkeleton = ({ count = 6 }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: count }).map((_, index) => (
        <MiniLeagueCardSkeleton key={index} />
      ))}
    </div>
  );
};

/**
 * Inline loading indicator for interactions
 */
export const InlineLoader = ({ size = 'sm' }) => {
  const sizes = {
    xs: 'w-3 h-3 border',
    sm: 'w-4 h-4 border-2',
    md: 'w-6 h-6 border-2',
  };

  return (
    <div
      className={`${sizes[size]} border-gray-300 dark:border-gray-600 border-t-primary-600 dark:border-t-primary-400 rounded-full animate-spin`}
      role="status"
      aria-label="Loading"
    >
      <span className="sr-only">Loading...</span>
    </div>
  );
};

export default Skeleton;
