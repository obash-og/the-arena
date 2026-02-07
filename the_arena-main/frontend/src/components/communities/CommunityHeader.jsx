import Avatar from '../shared/Avatar';
import Button from '../shared/Button';
import JoinRequestBadge from './JoinRequestBadge';
import usePublicAccess from '../../hooks/usePublicAccess';

const CommunityHeader = ({ 
  community, 
  isMember, 
  onJoin, 
  onLeave,
  onRequestJoin,
  isLoading 
}) => {
  const { requireAuth, isPublic } = usePublicAccess();

  const handleMembershipToggle = () => {
    if (isMember) {
      // Leave action doesn't need auth check (user is already authenticated if they're a member)
      onLeave();
    } else {
      // Check authentication before join/request action
      const canProceed = requireAuth(
        () => {
          // If private community, request to join instead of joining directly
          if (community.is_private) {
            onRequestJoin();
          } else {
            onJoin();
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
      return { text: 'Leave Community', variant: 'secondary', disabled: false };
    }
    
    if (community.join_request_status === 'pending') {
      return { text: 'Request Pending', variant: 'secondary', disabled: true };
    }
    
    if (community.is_private) {
      return { text: 'Request to Join', variant: 'primary', disabled: false };
    }
    
    if (isPublic) {
      return { text: 'Sign in to Join', variant: 'primary', disabled: false };
    }
    
    return { text: 'Join Community', variant: 'primary', disabled: false };
  };

  const buttonConfig = getButtonConfig();

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mb-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
        <Avatar
          src={community.logo}
          alt={community.name}
          size="xl"
          className="flex-shrink-0"
        />
        
        <div className="flex-1 min-w-0">
          <div className="flex items-start gap-3 mb-2">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
              {community.name}
            </h1>
            {/* Visibility Indicator */}
            {community.is_private ? (
              <span className="flex-shrink-0 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                  />
                </svg>
                Private Community
              </span>
            ) : (
              <span className="flex-shrink-0 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 border border-green-300 dark:border-green-700">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                Public Community
              </span>
            )}
          </div>
          
          <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600 dark:text-gray-400 mb-3">
            <span className="flex items-center gap-1">
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z" />
              </svg>
              {community.member_count?.toLocaleString() || 0} members
            </span>
            
            <span className="flex items-center gap-1">
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
              </svg>
              {community.league?.name || community.league}
            </span>

            {/* Show join request status if applicable */}
            {community.join_request_status && community.join_request_status !== 'approved' && (
              <JoinRequestBadge status={community.join_request_status} />
            )}
          </div>
          
          <p className="text-gray-700 dark:text-gray-300 mb-4">
            {community.description}
          </p>
          
          <Button
            onClick={handleMembershipToggle}
            variant={buttonConfig.variant}
            disabled={buttonConfig.disabled || isLoading}
            className="w-full sm:w-auto"
            title={isPublic && !isMember ? 'Sign in to join this community' : undefined}
          >
            {isLoading ? 'Loading...' : buttonConfig.text}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default CommunityHeader;
