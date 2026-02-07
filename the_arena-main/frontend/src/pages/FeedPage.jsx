import { useEffect, useState, useCallback } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { useFeed } from "../contexts/FeedContext";
import { useAuth } from "../contexts/AuthContext";
import CenterFeed from "../components/dashboard/CenterFeed";
import DashboardLayout from "../components/layout/DashboardLayout";
import LeftSidebar from "../components/dashboard/LeftSidebar";
import RightSidebar from "../components/dashboard/RightSidebar";
import CreatePostModal from "../components/posts/CreatePostModal";
import PublicFeedBanner from "../components/dashboard/PublicFeedBanner";
import useSEO from "../hooks/useSEO";
import usePageTitle from "../hooks/usePageTitle";

const FeedPage = () => {
  usePageTitle("Feed");
  
  // SEO configuration for the feed page
  useSEO({
    title: "Feed",
    description:
      "Explore the latest sports predictions, discussions, and community posts on The Arena Hive. Join the conversation with fellow sports fans.",
    url: `${window.location.origin}/feed`,
    type: "website",
    structuredData: {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "The Arena Hive",
      url: window.location.origin,
      description: "The ultimate sports prediction and community platform",
      potentialAction: {
        "@type": "SearchAction",
        target: `${window.location.origin}/search?q={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
  });
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [isCreatePostModalOpen, setIsCreatePostModalOpen] = useState(false);
  const { isAuthenticated } = useAuth();

  const {
    filters,
    setHashtagFilter,
    setCommunityFilter,
    toggleLeagueFilter,
    toggleNetworkFilter,
    clearFilters,
    addPost,
  } = useFeed();

  // Apply filters from URL params
  const applyUrlFilters = useCallback(() => {
    const hashtag = searchParams.get("hashtag");
    const community = searchParams.get("community");
    const league = searchParams.get("league");
    const network = searchParams.get("network");

    // Clear all filters first
    clearFilters();

    // Apply URL param filters
    if (hashtag) {
      setHashtagFilter(hashtag);
    }

    if (community) {
      setCommunityFilter(community);
    }

    if (league) {
      // Support multiple leagues comma-separated
      const leagues = league.split(",");
      leagues.forEach((l) => toggleLeagueFilter(l.trim()));
    }

    if (network === "true") {
      toggleNetworkFilter();
    }
  }, [
    searchParams,
    clearFilters,
    setHashtagFilter,
    setCommunityFilter,
    toggleLeagueFilter,
    toggleNetworkFilter,
  ]);

  useEffect(() => {
    applyUrlFilters();
  }, [applyUrlFilters]);

  const handleCreatePost = () => {
    setIsCreatePostModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsCreatePostModalOpen(false);
  };

  const handlePostCreated = (newPost) => {
    addPost(newPost);
    setIsCreatePostModalOpen(false);
  };

  const handleClearFilters = () => {
    // Clear all filters and navigate to feed without params
    clearFilters();
    navigate("/feed");
  };

  return (
    <>
      <DashboardLayout
        leftSidebar={
          <LeftSidebar
            onCreatePost={handleCreatePost}
            isNetworkFilterActive={filters.network}
            onNetworkFilterToggle={toggleNetworkFilter}
            selectedLeagues={filters.leagues}
            onLeagueToggle={toggleLeagueFilter}
          />
        }
        rightSidebar={<RightSidebar />}
      >
        <div className="space-y-4">
          {/* Active Filters Display */}
          {(filters.hashtag ||
            filters.community ||
            filters.leagues.length > 0) && (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4">
              <div className="flex items-center justify-between">
                <div className="flex flex-wrap gap-2">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Active Filters:
                  </span>

                  {filters.hashtag && (
                    <span className="inline-flex items-center gap-1 px-3 py-1 bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 text-sm rounded-full">
                      #{filters.hashtag}
                      <button
                        onClick={() => setHashtagFilter(null)}
                        className="hover:text-primary-900 dark:hover:text-primary-100"
                      >
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M6 18L18 6M6 6l12 12"
                          />
                        </svg>
                      </button>
                    </span>
                  )}

                  {filters.community && (
                    <span className="inline-flex items-center gap-1 px-3 py-1 bg-secondary-100 dark:bg-secondary-900/30 text-secondary-700 dark:text-secondary-300 text-sm rounded-full">
                      Community: {filters.community}
                      <button
                        onClick={() => setCommunityFilter(null)}
                        className="hover:text-secondary-900 dark:hover:text-secondary-100"
                      >
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M6 18L18 6M6 6l12 12"
                          />
                        </svg>
                      </button>
                    </span>
                  )}

                  {filters.leagues.map((league) => (
                    <span
                      key={league}
                      className="inline-flex items-center gap-1 px-3 py-1 bg-accent-100 dark:bg-accent-900/30 text-accent-700 dark:text-accent-300 text-sm rounded-full"
                    >
                      {league}
                      <button
                        onClick={() => toggleLeagueFilter(league)}
                        className="hover:text-accent-900 dark:hover:text-accent-100"
                      >
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M6 18L18 6M6 6l12 12"
                          />
                        </svg>
                      </button>
                    </span>
                  ))}
                </div>

                <button
                  onClick={handleClearFilters}
                  className="text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 underline"
                >
                  Clear All
                </button>
              </div>
            </div>
          )}

          {/* Feed Content */}
          <CenterFeed />
        </div>
      </DashboardLayout>

      {/* Create Post Modal */}
      <CreatePostModal
        isOpen={isCreatePostModalOpen}
        onClose={handleCloseModal}
        onPostCreated={handlePostCreated}
      />
    </>
  );
};

export default FeedPage;
