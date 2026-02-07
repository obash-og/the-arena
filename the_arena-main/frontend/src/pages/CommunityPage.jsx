import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import CommunityHeader from '../components/communities/CommunityHeader';
import CommunityFeed from '../components/communities/CommunityFeed';
import Loader from '../components/shared/Loader';
import { useCommunity } from '../hooks/useCommunity';
import useSEO from '../hooks/useSEO';
import toast from '../utils/toast';
import usePageTitle from '../hooks/usePageTitle';

const CommunityPage = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    joinCommunity,
    leaveCommunity,
    requestJoinCommunity,
    fetchCommunity: fetchCommunityApi,
    fetchUserCommunities,
    error: hookError
  } = useCommunity();

  const [community, setCommunity] = useState(null);
  const [isMember, setIsMember] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [membershipLoading, setMembershipLoading] = useState(false);
  const [error, setError] = useState(null);

  usePageTitle(community ? community.name : 'Community');

  // SEO configuration - updates when community loads
  useSEO({
    title: community ? community.name : 'Community',
    description: community ? 
      (community.description || `Join the ${community.name} community on The Arena Hive`) : 
      'Explore sports communities on The Arena Hive',
    url: `${window.location.origin}/communities/${slug}`,
    type: 'website',
    image: community?.image_url || undefined,
    structuredData: community ? {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: community.name,
      description: community.description || `${community.name} community on The Arena Hive`,
      url: `${window.location.origin}/communities/${slug}`,
      logo: community.image_url || undefined,
      memberOf: {
        '@type': 'Organization',
        name: 'The Arena Hive'
      }
    } : undefined
  });

  useEffect(() => {
    loadCommunity();
    // Only check membership for authenticated users
    if (user) {
      checkMembership();
    } else {
      // Reset membership state for unauthenticated users
      setIsMember(false);
    }
  }, [slug, user]);

  useEffect(() => {
    if (hookError) {
      setError(hookError);
    }
  }, [hookError]);

  const loadCommunity = async () => {
    setIsLoading(true);
    const result = await fetchCommunityApi(slug);

    if (result.success) {
      setCommunity(result.data);
      setError(null);
      
      // Check if community is private and user is not authenticated
      if (result.data.is_private && !user) {
        setError('This community is private. Please sign in to view it.');
      }
    } else {
      if (result.error.includes('not found')) {
        setError('Community not found.');
      } else if (result.error.includes('private') || result.error.includes('403')) {
        setError('This community is private. Please sign in to view it.');
      } else {
        setError(result.error);
      }
    }

    setIsLoading(false);
  };

  const checkMembership = async () => {
    const result = await fetchUserCommunities();
    if (result.success) {
      const memberships = result.data.results || result.data;
      setIsMember(memberships.some(c => c.slug === slug));
    }
  };

  const handleJoin = async () => {
    // Note: Authentication check is handled by CommunityHeader via usePublicAccess hook
    // This function will only be called for authenticated users
    setMembershipLoading(true);
    
    // Optimistic update
    const previousMember = isMember;
    const previousCommunity = community;
    setIsMember(true);
    setCommunity(prev => ({
      ...prev,
      member_count: (prev.member_count || 0) + 1
    }));

    const result = await joinCommunity(slug);

    if (result.success) {
      // Success - optimistic update was correct
      setError(null);
    } else {
      // Rollback on failure
      setIsMember(previousMember);
      setCommunity(previousCommunity);
      setError(result.error);
    }

    setMembershipLoading(false);
  };

  const handleRequestJoin = async () => {
    // Handle join request for private communities
    setMembershipLoading(true);
    
    // Optimistic update
    const previousCommunity = community;
    setCommunity(prev => ({
      ...prev,
      join_request_status: 'pending'
    }));

    const result = await requestJoinCommunity(slug);

    if (result.success) {
      // Success - optimistic update was correct
      setError(null);
    } else {
      // Rollback on failure
      setCommunity(previousCommunity);
      setError(result.error);
    }

    setMembershipLoading(false);
  };

  const handleLeave = async () => {
    setMembershipLoading(true);
    
    // Optimistic update
    const previousMember = isMember;
    const previousCommunity = community;
    setIsMember(false);
    setCommunity(prev => ({
      ...prev,
      member_count: Math.max((prev.member_count || 0) - 1, 0)
    }));

    const result = await leaveCommunity(slug);

    if (result.success) {
      // Success - optimistic update was correct
      setError(null);
    } else {
      // Rollback on failure
      setIsMember(previousMember);
      setCommunity(previousCommunity);
      setError(result.error);
    }

    setMembershipLoading(false);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex justify-center items-center">
        <Loader size="lg" />
      </div>
    );
  }

  if (error && !community) {
    const isPrivateError = error.includes('private') || error.includes('sign in');
    
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex justify-center items-center">
        <div className="text-center max-w-md px-4">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            {error}
          </h2>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            {isPrivateError && !user && (
              <button
                onClick={() => navigate('/login', { state: { from: `/communities/${slug}` } })}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Sign In
              </button>
            )}
            <button
              onClick={() => navigate('/communities')}
              className="px-6 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
            >
              Back to Communities
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Back Button */}
        <button
          onClick={() => navigate('/communities')}
          className="mb-4 flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back to Communities
        </button>

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
            <p className="text-red-800 dark:text-red-200 mb-2">{error}</p>
            {(error.includes('private') || error.includes('sign in')) && !user && (
              <button
                onClick={() => navigate('/login', { state: { from: `/communities/${slug}` } })}
                className="text-sm text-red-700 dark:text-red-300 underline hover:text-red-900 dark:hover:text-red-100"
              >
                Sign in to access this community
              </button>
            )}
          </div>
        )}

        {/* Community Header */}
        {community && (
          <>
            <CommunityHeader
              community={community}
              isMember={isMember}
              onJoin={handleJoin}
              onLeave={handleLeave}
              onRequestJoin={handleRequestJoin}
              isLoading={membershipLoading}
            />

            {/* Access Denied Message for Private Communities */}
            {community.is_private && !isMember && !community.is_creator && community.join_request_status !== 'pending' && (
              <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-6 mb-6">
                <div className="flex items-start gap-3">
                  <svg
                    className="w-6 h-6 text-yellow-600 dark:text-yellow-500 flex-shrink-0 mt-0.5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                    />
                  </svg>
                  <div className="flex-1">
                    <h3 className="text-lg font-medium text-yellow-800 dark:text-yellow-300 mb-1">
                      Private Community
                    </h3>
                    <p className="text-sm text-yellow-700 dark:text-yellow-400">
                      This is a private community. You need to request to join and be approved by the community creator to view posts and participate.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Community Feed - Only show if member, creator, or public community */}
            {(isMember || community.is_creator || !community.is_private) && (
              <CommunityFeed
                communitySlug={slug}
                communityId={community.id}
                isMember={isMember || community.is_creator}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default CommunityPage;
