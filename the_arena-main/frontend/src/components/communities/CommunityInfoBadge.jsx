import { memo } from 'react';
import { Link } from 'react-router-dom';
import Avatar from '../shared/Avatar';
import CommunityJoinWidget from './CommunityJoinWidget';

/**
 * CommunityInfoBadge - A compact component that displays community information
 * with an optional join widget, designed for use in post cards.
 * 
 * @param {Object} community - Community object with slug, name, logo, and is_private fields
 * @param {boolean} isMember - Whether the current user is a member of the community
 * @param {string} joinRequestStatus - Status of join request ('pending', 'approved', 'rejected', or null)
 * @param {boolean} isAuthenticated - Whether the user is authenticated
 * @param {Function} onJoin - Callback for joining a public community
 * @param {Function} onRequestJoin - Callback for requesting to join a private community
 * @param {Function} onSignIn - Callback for unauthenticated users to sign in
 * @param {boolean} loading - Whether a join action is in progress
 * @param {boolean} showJoinButton - Whether to show the join widget (default: true)
 */
const CommunityInfoBadge = memo(({
  community,
  isMember = false,
  joinRequestStatus = null,
  isAuthenticated = false,
  onJoin,
  onRequestJoin,
  onSignIn,
  loading = false,
  showJoinButton = true,
}) => {
  // Handle missing community data gracefully
  if (!community) {
    return null;
  }

  return (
    <div className="flex items-center justify-between gap-2 sm:gap-3 flex-wrap sm:flex-nowrap">
      {/* Community Info with Link */}
      <Link
        to={`/communities/${community.slug}`}
        className="flex items-center gap-2 min-w-0 flex-1 group touch-target"
        aria-label={`View ${community.name} community`}
      >
        {/* Community Avatar with Joined Badge Overlay */}
        <div className="relative flex-shrink-0">
          <Avatar
            src={community.logo}
            alt={community.name}
            fallback={community.name}
            size="sm"
            className="w-8 h-8 sm:w-10 sm:h-10"
          />
          
          {/* Joined Indicator Badge - Overlays bottom-right of avatar */}
          {isMember && (
            <div 
              className="absolute -bottom-0.5 -right-0.5 bg-green-500 dark:bg-green-600 rounded-full p-0.5 border border-white dark:border-gray-800"
              role="status"
              aria-label={`You are a member of ${community.name}`}
              title={`You are a member of ${community.name}`}
            >
              <svg
                className="w-2 h-2 text-white"
                fill="currentColor"
                viewBox="0 0 20 20"
                aria-hidden="true"
              >
                <path
                  fillRule="evenodd"
                  d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
          )}
        </div>
        
        {/* Community Name - Task 12: Make community info readable on small screens */}
        <div className="min-w-0 flex-1">
          <span className="text-xs sm:text-sm font-semibold text-gray-900 dark:text-white truncate block group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors duration-200">
            {community.name}
          </span>
        </div>
      </Link>

      {/* Join Widget - Task 12: Ensure appropriately sized for mobile - Only show if not a member */}
      {showJoinButton && !isMember && (
        <div className="flex-shrink-0">
          <CommunityJoinWidget
            community={community}
            isMember={isMember}
            joinRequestStatus={joinRequestStatus}
            isAuthenticated={isAuthenticated}
            onJoin={onJoin}
            onRequestJoin={onRequestJoin}
            onSignIn={onSignIn}
            loading={loading}
          />
        </div>
      )}
    </div>
  );
});

CommunityInfoBadge.displayName = 'CommunityInfoBadge';

export default CommunityInfoBadge;
