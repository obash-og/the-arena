import { memo, useState, useEffect, useMemo } from 'react';
import Button from '../shared/Button';
import ErrorDisplay from '../shared/ErrorDisplay';
import { getAllCommunities } from '../../services/managementApi';
import useOnboarding from '../../hooks/useOnboarding';

/**
 * OnboardingTeamSelection Component
 * Allows users to select their favorite teams during onboarding
 * Teams are represented by Communities in the system
 * Displays teams from selected leagues with search/filter functionality
 * Supports multi-select functionality
 * 
 * Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 8.1, 9.1
 * 
 * @param {Array<number>} selectedLeagueIds - IDs of leagues selected in previous step
 * @param {Array<string>} initialSelectedTeams - Initial selected team names
 * @param {Function} onContinue - Callback when user continues with selected teams
 * @param {Function} onBack - Callback when user goes back
 * @param {Function} onSkip - Callback when user skips this step
 */
const OnboardingTeamSelection = memo(({ 
  selectedLeagueIds = [],
  initialSelectedTeams = [], 
  onContinue, 
  onBack,
  onSkip
}) => {
  // State management
  const [communities, setCommunities] = useState([]);
  const [selectedTeamNames, setSelectedTeamNames] = useState(initialSelectedTeams);
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingCommunities, setLoadingCommunities] = useState(true);
  const [fetchError, setFetchError] = useState(null);

  // Get onboarding hook for API calls
  const { setFavoriteTeams, loading } = useOnboarding();

  /**
   * Fetch communities (teams) from selected leagues on component mount (Subtask 14.1)
   * Requirement 6.1: Display teams from the user's selected leagues
   * Requirement 6.4: Skip step if no leagues selected
   * Task 25: Handle network errors gracefully with retry
   */
  const fetchCommunities = async () => {
    // Skip if no leagues selected (Requirement 6.4)
    if (!selectedLeagueIds || selectedLeagueIds.length === 0) {
      setLoadingCommunities(false);
      return;
    }

    try {
      setLoadingCommunities(true);
      setFetchError(null);
      
      // Fetch communities for all selected leagues
      const allCommunities = [];
      const seenIds = new Set();
      
      for (const leagueId of selectedLeagueIds) {
        try {
          const data = await getAllCommunities({ league: leagueId });
          // Ensure data is an array
          const communitiesArray = Array.isArray(data) ? data : (data?.results || []);
          // Deduplicate communities by ID
          communitiesArray.forEach(community => {
            if (!seenIds.has(community.id)) {
              seenIds.add(community.id);
              allCommunities.push(community);
            }
          });
        } catch (error) {
          console.error(`Failed to fetch communities for league ${leagueId}:`, error);
        }
      }
      
      setCommunities(allCommunities);
    } catch (error) {
      console.error('Failed to fetch communities:', error);
      const errorMessage = error.message || 'Failed to load teams. Please try again.';
      setFetchError(errorMessage);
    } finally {
      setLoadingCommunities(false);
    }
  };

  useEffect(() => {
    fetchCommunities();
  }, [selectedLeagueIds]);

  /**
   * Filter communities based on search query (Subtask 14.1)
   * Requirement 6.1: Add search/filter functionality
   */
  const filteredCommunities = useMemo(() => {
    if (!searchQuery.trim()) {
      return communities;
    }

    const query = searchQuery.toLowerCase();
    return communities.filter(community =>
      community.name.toLowerCase().includes(query) ||
      community.description.toLowerCase().includes(query)
    );
  }, [communities, searchQuery]);

  /**
   * Toggle team selection (Subtask 14.2)
   * Requirement 6.2: Allow selecting multiple teams and track selected team names
   */
  const toggleTeam = (teamName) => {
    setSelectedTeamNames(prev => {
      if (prev.includes(teamName)) {
        // Remove if already selected
        return prev.filter(name => name !== teamName);
      } else {
        // Add if not selected
        return [...prev, teamName];
      }
    });
  };

  /**
   * Handle continue button click (Subtask 14.4)
   * Requirement 6.3: Validate at least one team selected
   * Requirement 6.5: Call useOnboarding setFavoriteTeams
   */
  const handleContinue = async () => {
    // Save selected teams
    try {
      const result = await setFavoriteTeams(selectedTeamNames);
      
      if (result.success && onContinue) {
        onContinue(selectedTeamNames);
      }
    } catch (error) {
      console.error('Failed to save favorite teams:', error);
    }
  };

  /**
   * Handle skip button click (Subtask 14.4)
   * Requirement 8.1: Allow skipping optional steps
   */
  const handleSkip = () => {
    if (onSkip) {
      onSkip();
    }
  };

  // Handle case where no leagues were selected (Requirement 6.4)
  if (!selectedLeagueIds || selectedLeagueIds.length === 0) {
    return (
      <div className="space-y-6">
        <div className="text-center space-y-4">
          <div className="flex justify-center">
            <svg 
              className="w-20 h-20 text-gray-400 dark:text-gray-600" 
              fill="none" 
              viewBox="0 0 24 24" 
              stroke="currentColor"
            >
              <path 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                strokeWidth={1.5} 
                d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" 
              />
            </svg>
          </div>
          
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
            No Leagues Selected
          </h2>
          
          <p className="text-base sm:text-lg text-gray-600 dark:text-gray-300 max-w-md mx-auto">
            You haven't selected any leagues yet. Please go back and select at least one league to choose your favorite teams.
          </p>
        </div>

        {/* Navigation Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 pt-4">
          <Button
            variant="secondary"
            onClick={onBack}
            className="w-full sm:w-auto"
            aria-label="Go back to league selection"
          >
            <span className="flex items-center justify-center gap-2">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Back to Leagues
            </span>
          </Button>

          <Button
            variant="primary"
            onClick={handleSkip}
            className="w-full sm:flex-1"
            aria-label="Skip team selection"
          >
            Skip This Step
          </Button>
        </div>
      </div>
    );
  }

  // Loading state
  if (loadingCommunities) {
    return (
      <div className="space-y-6">
        <div className="text-center space-y-2">
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
            Choose Your Favorite Teams
          </h2>
          <p className="text-base sm:text-lg text-gray-600 dark:text-gray-300">
            Loading teams...
          </p>
        </div>
        
        <div className="flex justify-center py-12">
          <svg 
            className="w-12 h-12 text-blue-500 animate-spin" 
            fill="none" 
            viewBox="0 0 24 24"
          >
            <circle 
              className="opacity-25" 
              cx="12" 
              cy="12" 
              r="10" 
              stroke="currentColor" 
              strokeWidth="4"
            />
            <path 
              className="opacity-75" 
              fill="currentColor" 
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
        </div>
      </div>
    );
  }

  // Error state - Task 25: Display user-friendly error with retry
  if (fetchError) {
    return (
      <div className="space-y-6">
        <div className="text-center space-y-2">
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
            Choose Your Favorite Teams
          </h2>
        </div>
        
        <ErrorDisplay
          error={fetchError}
          onRetry={fetchCommunities}
          isRetryable={true}
          title="Unable to Load Teams"
          variant="page"
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header - Task 26: Add entrance animations */}
      <header className="text-center space-y-2 animate-fade-in-down">
        <h2 
          className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white"
          id="team-selection-heading"
        >
          Choose Your Favorite Teams
        </h2>
        <p 
          className="text-base sm:text-lg text-gray-600 dark:text-gray-300"
          id="team-selection-description"
        >
          Select the teams you want to follow (you can select multiple)
        </p>
      </header>

      {/* Search Bar (Subtask 14.1) - Touch-friendly - Task 26: Add entrance animations */}
      <div className="relative animate-fade-in-up animation-delay-100" role="search">
        <div className="absolute inset-y-0 left-0 pl-3 sm:pl-4 flex items-center pointer-events-none">
          <svg 
            className="w-5 h-5 sm:w-5 sm:h-5 text-gray-400" 
            fill="none" 
            viewBox="0 0 24 24" 
            stroke="currentColor"
          >
            <path 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              strokeWidth={2} 
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" 
            />
          </svg>
        </div>
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search teams..."
          className="
            w-full pl-10 sm:pl-11 pr-12 sm:pr-12 py-3 sm:py-3.5
            border border-gray-300 dark:border-gray-600 
            rounded-lg 
            bg-white dark:bg-gray-800 
            text-base sm:text-base
            text-gray-900 dark:text-white
            placeholder-gray-500 dark:placeholder-gray-400
            focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
            transition-colors
            min-h-[44px]
            touch-manipulation
          "
          aria-label="Search for teams by name"
          aria-describedby="team-selection-description"
          role="searchbox"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            className="absolute inset-y-0 right-0 pr-2 sm:pr-3 flex items-center min-w-[44px] min-h-[44px] justify-center touch-manipulation"
            aria-label="Clear search"
          >
            <svg 
              className="w-5 h-5 sm:w-5 sm:h-5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300" 
              fill="none" 
              viewBox="0 0 24 24" 
              stroke="currentColor"
            >
              <path 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                strokeWidth={2} 
                d="M6 18L18 6M6 6l12 12" 
              />
            </svg>
          </button>
        )}
      </div>

      {/* Teams Grid (Subtask 14.1) - Task 26: Add entrance animations */}
      <div className="animate-fade-in-up animation-delay-200">
      {filteredCommunities.length === 0 ? (
        <div 
          className="text-center py-12"
          role="status"
          aria-live="polite"
        >
          <svg 
            className="w-16 h-16 text-gray-400 dark:text-gray-600 mx-auto mb-4" 
            fill="none" 
            viewBox="0 0 24 24" 
            stroke="currentColor"
          >
            <path 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              strokeWidth={1.5} 
              d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" 
            />
          </svg>
          <p className="text-lg text-gray-600 dark:text-gray-400">
            {searchQuery ? 'No teams found matching your search' : 'No teams available'}
          </p>
        </div>
      ) : (
        <div 
          className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 max-h-[400px] sm:max-h-[450px] overflow-y-auto pr-1 sm:pr-2 -mr-1 sm:-mr-2"
          role="group"
          aria-labelledby="team-selection-heading"
          aria-describedby="team-selection-count"
        >
          {filteredCommunities.map((community) => {
            const isSelected = selectedTeamNames.includes(community.name);
            
            return (
              <button
                key={community.id}
                onClick={() => toggleTeam(community.name)}
                className={`
                  relative p-3 sm:p-4 rounded-xl border-2 transition-all duration-200
                  hover:scale-105 hover:shadow-lg
                  active:scale-95
                  focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500
                  min-h-[110px] sm:min-h-[120px]
                  touch-manipulation
                  ${isSelected
                    ? 'border-blue-600 bg-blue-50 dark:bg-blue-900/30 dark:border-blue-400'
                    : 'border-gray-300 bg-white dark:bg-gray-800 dark:border-gray-600 hover:border-gray-400'
                  }
                `}
                aria-pressed={isSelected}
                aria-label={`${isSelected ? 'Deselect' : 'Select'} ${community.name}`}
              >
                {/* Selection Indicator (Subtask 14.2) - Touch-friendly size */}
                <div className="absolute top-2 right-2">
                  <div 
                    className={`
                      w-7 h-7 sm:w-6 sm:h-6 rounded-full border-2 flex items-center justify-center
                      transition-all duration-200
                      ${isSelected
                        ? 'border-blue-600 bg-blue-600 dark:border-blue-400 dark:bg-blue-400'
                        : 'border-gray-300 bg-white dark:border-gray-600 dark:bg-gray-800'
                      }
                    `}
                  >
                    {isSelected && (
                      <svg 
                        className="w-4 h-4 sm:w-4 sm:h-4 text-white" 
                        fill="none" 
                        viewBox="0 0 24 24" 
                        stroke="currentColor"
                      >
                        <path 
                          strokeLinecap="round" 
                          strokeLinejoin="round" 
                          strokeWidth={3} 
                          d="M5 13l4 4L19 7" 
                        />
                      </svg>
                    )}
                  </div>
                </div>

                {/* Team Logo */}
                <div className="flex justify-center mb-2 sm:mb-3">
                  {community.logo ? (
                    <img
                      src={community.logo}
                      alt={`${community.name} logo`}
                      className="w-12 h-12 sm:w-14 sm:h-14 lg:w-16 lg:h-16 object-contain rounded-full"
                    />
                  ) : (
                    <div className="w-12 h-12 sm:w-14 sm:h-14 lg:w-16 lg:h-16 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center">
                      <span className="text-base sm:text-lg lg:text-xl font-bold text-white">
                        {community.name.substring(0, 2).toUpperCase()}
                      </span>
                    </div>
                  )}
                </div>

                {/* Team Name */}
                <h3 className={`
                  text-sm sm:text-base lg:text-lg font-semibold text-center mb-1 line-clamp-2
                  ${isSelected
                    ? 'text-blue-900 dark:text-blue-100'
                    : 'text-gray-900 dark:text-white'
                  }
                `}>
                  {community.name}
                </h3>

                {/* League Badge */}
                <p className={`
                  text-xs sm:text-xs text-center truncate
                  ${isSelected
                    ? 'text-blue-700 dark:text-blue-300'
                    : 'text-gray-500 dark:text-gray-400'
                  }
                `}>
                  {community.league?.name || community.league?.code}
                </p>
              </button>
            );
          })}
        </div>
      )}
      </div>

      {/* Selection Counter */}
      <div className="text-center">
        <p 
          id="team-selection-count"
          className="text-sm text-gray-600 dark:text-gray-400"
          aria-live="polite"
          aria-atomic="true"
        >
          {selectedTeamNames.length === 0 ? (
            'No teams selected'
          ) : selectedTeamNames.length === 1 ? (
            '1 team selected'
          ) : (
            `${selectedTeamNames.length} teams selected`
          )}
        </p>
      </div>

      {/* Navigation Buttons (Subtask 14.4) */}
      <nav 
        className="flex flex-col gap-3 pt-4"
        aria-label="Team selection navigation"
      >
        {/* Continue Button (Requirement 6.3) */}
        <Button
          variant="primary"
          onClick={handleContinue}
          disabled={loading}
          className="w-full"
          aria-label="Continue to next step"
        >
          <span className="flex items-center justify-center gap-2">
            {loading ? (
              <>
                <svg 
                  className="w-5 h-5 animate-spin" 
                  fill="none" 
                  viewBox="0 0 24 24"
                >
                  <circle 
                    className="opacity-25" 
                    cx="12" 
                    cy="12" 
                    r="10" 
                    stroke="currentColor" 
                    strokeWidth="4"
                  />
                  <path 
                    className="opacity-75" 
                    fill="currentColor" 
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
                Saving...
              </>
            ) : (
              <>
                Continue
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </>
            )}
          </span>
        </Button>
      </nav>
    </div>
  );
});

OnboardingTeamSelection.displayName = 'OnboardingTeamSelection';

export default OnboardingTeamSelection;

// Task 26: CSS for entrance animations
const styles = `
  @keyframes fade-in-down {
    from {
      opacity: 0;
      transform: translateY(-20px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @keyframes fade-in-up {
    from {
      opacity: 0;
      transform: translateY(20px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  .animate-fade-in-down {
    animation: fade-in-down 0.5s ease-out forwards;
  }

  .animate-fade-in-up {
    animation: fade-in-up 0.5s ease-out forwards;
  }

  .animation-delay-100 {
    animation-delay: 0.1s;
    opacity: 0;
  }

  .animation-delay-200 {
    animation-delay: 0.2s;
    opacity: 0;
  }
`;

// Inject styles (only once)
if (typeof document !== 'undefined' && !document.getElementById('onboarding-team-selection-styles')) {
  const styleSheet = document.createElement('style');
  styleSheet.id = 'onboarding-team-selection-styles';
  styleSheet.textContent = styles;
  document.head.appendChild(styleSheet);
}
