import { useState } from "react";
import CreatePostButton from "./CreatePostButton";
import NetworkFilter from "./NetworkFilter";
import LeagueFilters from "./LeagueFilters";
import MyCommunitiesList from "./MyCommunitiesList";
import QuickLinks from "./QuickLinks";
import useResponsive from "../../hooks/useResponsive";
import { useAuth } from "../../contexts/AuthContext";

const LeftSidebar = ({
  onCreatePost,
  isNetworkFilterActive,
  onNetworkFilterToggle,
  selectedLeagues,
  onLeagueToggle,
}) => {
  const { isTablet } = useResponsive();
  const { isAuthenticated } = useAuth();
  const [isExpanded, setIsExpanded] = useState(!isTablet);

  return (
    <div className="space-y-4">
      {/* Tablet Collapse Toggle */}
      {isTablet && (
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="w-full flex items-center justify-between p-3 bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
          aria-label={isExpanded ? "Collapse sidebar" : "Expand sidebar"}
        >
          <span className="font-medium text-gray-900 dark:text-white">
            Filters
          </span>
          <svg
            className={`w-5 h-5 transition-transform text-gray-900 dark:text-white ${
              isExpanded ? "rotate-180" : ""
            }`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 9l-7 7-7-7"
            />
          </svg>
        </button>
      )}

      {/* Collapsible Content */}
      <div className={`space-y-4 ${isTablet && !isExpanded ? "hidden" : ""}`}>

        {/* Network Filter */}
        {/* {isAuthenticated && (
          <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 p-2">
            <NetworkFilter
              isActive={isNetworkFilterActive}
              onClick={onNetworkFilterToggle}
            />
          </div>
        )} */}

        {/* Quick Links - Desktop and Tablet only */}
        <div className="hidden md:block">
          <QuickLinks />
        </div>

        {/* League Filters */}
        <div className="bg-white dark:bg-gray-900 rounded-lg">
          <LeagueFilters
            selectedLeagues={selectedLeagues}
            onLeagueToggle={onLeagueToggle}
          />
        </div>

        {/* My Communities */}
        <div className="bg-white dark:bg-gray-900 rounded-lg">
          <MyCommunitiesList />
        </div>
      </div>
    </div>
  );
};

export default LeftSidebar;
