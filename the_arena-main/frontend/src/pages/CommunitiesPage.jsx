import { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import BasicLayout from "../components/layout/BasicLayout";
import CommunitiesList from "../components/communities/CommunitiesList";
import { useCommunity } from "../hooks/useCommunity";
import useSEO from "../hooks/useSEO";
import useAuthPrompt from "../hooks/useAuthPrompt";
import usePageTitle from "../hooks/usePageTitle";

/**
 * CommunitiesPage - Public page for browsing communities
 * Requirements: 6.1, 6.2, 6.3, 6.4
 * - Accessible without authentication
 * - Shows only public communities for unauthenticated users
 * - Displays sign-in prompt on join attempts for unauthenticated users
 */
const CommunitiesPage = () => {
  usePageTitle("Communities");
  
  // SEO configuration
  useSEO({
    title: "Communities",
    description:
      "Discover and join sports communities on The Arena Hive. Connect with fans who share your passion for football, basketball, and more.",
    url: `${window.location.origin}/communities`,
    type: "website",
    structuredData: {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: "Sports Communities",
      description: "Browse and join sports fan communities",
      url: `${window.location.origin}/communities`,
    },
  });
  const { user, isAuthenticated } = useAuth();
  const { showAuthPrompt } = useAuthPrompt();
  const {
    joinCommunity,
    leaveCommunity,
    fetchCommunities: fetchCommunitiesApi,
    fetchUserCommunities,
    error: hookError,
  } = useCommunity();

  const [communities, setCommunities] = useState([]);
  const [userMemberships, setUserMemberships] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [membershipLoading, setMembershipLoading] = useState(null);
  const [selectedLeague, setSelectedLeague] = useState("all");
  const [error, setError] = useState(null);

  useEffect(() => {
    loadCommunities();
    if (user) {
      loadUserMemberships();
    }
  }, [user]);

  useEffect(() => {
    if (hookError) {
      setError(hookError);
    }
  }, [hookError]);

  const loadCommunities = async () => {
    setIsLoading(true);
    const result = await fetchCommunitiesApi();
    if (result.success) {
      // Backend filters to public communities for unauthenticated users (Requirement 6.2)
      setCommunities(result.data.results || result.data);
    } else {
      setError(result.error);
    }
    setIsLoading(false);
  };

  const loadUserMemberships = async () => {
    const result = await fetchUserCommunities();
    if (result.success) {
      const memberships = result.data.results || result.data;
      setUserMemberships(memberships.map((c) => c.slug));
    }
  };

  /**
   * Handle join community action
   * Requirement 6.4: Display sign-in prompt on join attempts for unauthenticated users
   */
  const handleJoin = async (slug) => {
    // Show auth prompt if not authenticated (Requirement 6.4)
    if (!isAuthenticated) {
      showAuthPrompt("joinCommunity", { communitySlug: slug });
      return;
    }

    setMembershipLoading(slug);
    
    // Optimistic update
    const previousMemberships = userMemberships;
    const previousCommunities = communities;
    setUserMemberships((prev) => [...prev, slug]);
    setCommunities((prev) =>
      prev.map((c) =>
        c.slug === slug
          ? { ...c, member_count: (c.member_count || 0) + 1 }
          : c
      )
    );

    const result = await joinCommunity(slug);

    if (result.success) {
      // Success - optimistic update was correct
      setError(null);
    } else {
      // Rollback on failure
      setUserMemberships(previousMemberships);
      setCommunities(previousCommunities);
      setError(result.error);
    }

    setMembershipLoading(null);
  };

  const handleLeave = async (slug) => {
    setMembershipLoading(slug);
    
    // Optimistic update
    const previousMemberships = userMemberships;
    const previousCommunities = communities;
    setUserMemberships((prev) => prev.filter((s) => s !== slug));
    setCommunities((prev) =>
      prev.map((c) =>
        c.slug === slug
          ? { ...c, member_count: Math.max((c.member_count || 0) - 1, 0) }
          : c
      )
    );

    const result = await leaveCommunity(slug);

    if (result.success) {
      // Success - optimistic update was correct
      setError(null);
    } else {
      // Rollback on failure
      setUserMemberships(previousMemberships);
      setCommunities(previousCommunities);
      setError(result.error);
    }

    setMembershipLoading(null);
  };

  return (
    <BasicLayout>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
          Communities
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          {isAuthenticated
            ? "Join communities to connect with fans who share your passion"
            : "Explore communities and sign in to join the conversation"}
        </p>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
          <p className="text-red-800 dark:text-red-200">{error}</p>
        </div>
      )}

      <CommunitiesList
        communities={communities}
        isLoading={isLoading}
        selectedLeague={selectedLeague}
        onLeagueChange={setSelectedLeague}
        onJoin={handleJoin}
        onLeave={handleLeave}
        userMemberships={userMemberships}
        membershipLoading={membershipLoading}
      />
    </BasicLayout>
  );
};

export default CommunitiesPage;
