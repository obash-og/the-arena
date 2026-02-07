import { Link } from 'react-router-dom';
import Avatar from '../shared/Avatar';
import Button from '../shared/Button';
import JoinRequestBadge from './JoinRequestBadge';
import usePublicAccess from '../../hooks/usePublicAccess';
import { useCommunity } from '../../hooks/useCommunity';

const CommunityCard = ({ community, onJoin, onLeave, isMember, isLoading }) => {
  const { requireAuth, isPublic } = usePublicAccess();
  const { requestJoinCommunity } = useCommunity();

  const handleMembershipToggle = async () => {
    if (isMember) {
      // Leave action doesn't need auth check (user is already authenticated if they're a member)
      onLeave(community.slug);
    } else {
      // Check authentication before join/request action
      const canProceed = requireAuth(
        async () => {
          // If private community, request to join instead of joining directly
          if (community.is_private) {
            await requestJoinCommunity(community.slug);
          } else {
            onJoin(community.slug);
          }
        },
        'joinCommunity',
        { communitySlug: community.slug }
      );

      if (!canProceed) {
        // Auth prompt was shown, action will be executed after login
        return;
      }
    }
  };

  // Determine button text and state
  const getButtonConfig = () => {
    if (isMember) {
      return { text: 'Leave', variant: 'secondary' };
    }
    
    if (community.join_request_status === 'pending') {
      return { text: 'Pending', variant: 'secondary', disabled: true };
    }
    
    if (community.is_private) {
      return { text: 'Request to Join', variant: 'primary' };
    }
    
    return { text: 'Join Community', variant: 'primary' };
  };

  const buttonConfig = getButtonConfig();

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow">
      <Link to={`/communities/${community.slug}`} className="block">
        <div className="flex items-start gap-4 mb-4">
          <Avatar
            src={community.logo}
            alt={community.name}
            size="lg"
            className="flex-shrink-0"
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2 mb-1">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white truncate">
                {community.name}
              </h3>
              {/* Visibility Badge */}
              {community.is_private ? (
                <span className="flex-shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300">
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                    />
                  </svg>
                  Private
                </span>
              ) : (
                <span className="flex-shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300">
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                  Public
                </span>
              )}
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {community.league?.name || community.league}
            </p>
          </div>
        </div>

        <p className="text-sm text-gray-600 dark:text-gray-300 mb-4 line-clamp-2">
          {community.description}
        </p>

        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-500 dark:text-gray-400">
            {community.member_count?.toLocaleString() || 0} members
          </span>
          {/* Show join request status badge if applicable */}
          {community.join_request_status && community.join_request_status !== 'approved' && (
            <JoinRequestBadge status={community.join_request_status} />
          )}
        </div>
      </Link>

      {!isPublic && <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
        <Button
          onClick={handleMembershipToggle}
          variant={buttonConfig.variant}
          size="sm"
          fullWidth
          loading={isLoading}
          disabled={buttonConfig.disabled || isLoading}
          title={isPublic && !isMember ? 'Sign in to join this community' : undefined}
        >
          {buttonConfig.text}
        </Button>
      </div>}
    </div>
  );
};

export default CommunityCard;
