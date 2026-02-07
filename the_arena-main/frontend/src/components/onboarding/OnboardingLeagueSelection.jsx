import { memo, useState, useEffect } from 'react';
import Button from '../shared/Button';
import ErrorDisplay from '../shared/ErrorDisplay';
import { getAllLeagues } from '../../services/managementApi';
import useOnboarding from '../../hooks/useOnboarding';

/**
 * OnboardingLeagueSelection Component
 * Allows users to select their favorite leagues during onboarding
 * Displays all 5 European leagues with logos and names
 * Supports multi-select functionality
 * 
 * Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 9.1
 * 
 * @param {Array<number>} initialSelectedLeagues - Initial selected league IDs
 * @param {Function} onContinue - Callback when user continues with selected leagues
 * @param {Function} onBack - Callback when user goes back
 */
const OnboardingLeagueSelection = memo(({ 
  initialSelectedLeagues = [], 
  onContinue
}) => {
  // State management
  const [leagues, setLeagues] = useState([]);
  const [selectedLeagueIds, setSelectedLeagueIds] = useState(initialSelectedLeagues);
  const [loadingLeagues, setLoadingLeagues] = useState(true);
  const [fetchError, setFetchError] = useState(null);
  const [showConfirmation, setShowConfirmation] = useState(false);

  // Get onboarding hook for API calls
  const { setFavoriteLeagues, loading } = useOnboarding();

  /**
   * Fetch all leagues on component mount (Subtask 13.1)
   * Requirement 5.1: Display all 5 European leagues
   * Task 25: Handle network errors gracefully with retry
   */
  const fetchLeagues = async () => {
    try {
      setLoadingLeagues(true);
      setFetchError(null);
      
      const data = await getAllLeagues();
      // Ensure data is an array
      const leaguesArray = Array.isArray(data) ? data : (data?.results || []);
      setLeagues(leaguesArray);
    } catch (error) {
      console.error('Failed to fetch leagues:', error);
      const errorMessage = error.message || 'Failed to load leagues. Please try again.';
      setFetchError(errorMessage);
    } finally {
      setLoadingLeagues(false);
    }
  };

  useEffect(() => {
    fetchLeagues();
  }, []);

  /**
   * Toggle league selection (Subtask 13.2)
   * Requirement 5.2: Allow selecting multiple leagues
   */
  const toggleLeague = (leagueId) => {
    setSelectedLeagueIds(prev => {
      if (prev.includes(leagueId)) {
        // Remove if already selected
        return prev.filter(id => id !== leagueId);
      } else {
        // Add if not selected
        return [...prev, leagueId];
      }
    });
  };

  /**
   * Handle continue button click (Subtask 13.3)
   * Requirement 5.3: Validate at least one league selected
   * Requirement 5.4: Show confirmation if proceeding without selection
   * Requirement 5.5: Call useOnboarding setFavoriteLeagues
   */
  const handleContinue = async () => {
    // If no leagues selected, show confirmation (Requirement 5.4)
    if (selectedLeagueIds.length === 0) {
      setShowConfirmation(true);
      return;
    }

    // Save selected leagues
    try {
      const result = await setFavoriteLeagues(selectedLeagueIds);
      
      if (result.success && onContinue) {
        onContinue(selectedLeagueIds, result.data?.user);
      }
    } catch (error) {
      console.error('Failed to save favorite leagues:', error);
    }
  };

  /**
   * Handle confirmation to proceed without selection
   */
  const handleConfirmProceed = async () => {
    setShowConfirmation(false);
    
    // Proceed without saving leagues
    if (onContinue) {
      onContinue([]);
    }
  };

  /**
   * Cancel confirmation dialog
   */
  const handleCancelConfirmation = () => {
    setShowConfirmation(false);
  };

  // Loading state
  if (loadingLeagues) {
    return (
      <div className="space-y-6">
        <div className="text-center space-y-2">
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
            Choose Your Favorite Leagues
          </h2>
          <p className="text-base sm:text-lg text-gray-600 dark:text-gray-300">
            Loading leagues...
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
            Choose Your Favorite Leagues
          </h2>
        </div>
        
        <ErrorDisplay
          error={fetchError}
          onRetry={fetchLeagues}
          isRetryable={true}
          title="Unable to Load Leagues"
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
          id="league-selection-heading"
        >
          Choose Your Favorite Leagues
        </h2>
        <p 
          className="text-base sm:text-lg text-gray-600 dark:text-gray-300"
          id="league-selection-description"
        >
          Select the leagues you want to follow (you can select multiple)
        </p>
      </header>

      {/* League Cards Grid (Subtask 13.1) - Task 26: Add entrance animations */}
      <div 
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 animate-fade-in-up animation-delay-200"
        role="group"
        aria-labelledby="league-selection-heading"
        aria-describedby="league-selection-description league-selection-count"
      >
        {leagues.map((league) => {
          const isSelected = selectedLeagueIds.includes(league.id);
          
          return (
            <button
              key={league.id}
              onClick={() => toggleLeague(league.id)}
              className={`
                relative p-4 sm:p-6 rounded-xl border-2 transition-all duration-200
                hover:scale-105 hover:shadow-lg
                active:scale-95
                focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500
                min-h-[120px] sm:min-h-[140px]
                touch-manipulation
                ${isSelected
                  ? 'border-blue-600 bg-blue-50 dark:bg-blue-900/30 dark:border-blue-400'
                  : 'border-gray-300 bg-white dark:bg-gray-800 dark:border-gray-600 hover:border-gray-400'
                }
              `}
              aria-pressed={isSelected}
              aria-label={`${isSelected ? 'Deselect' : 'Select'} ${league.name} league`}
              aria-describedby={`league-${league.id}-name`}
            >
              {/* Selection Indicator (Subtask 13.2) - Touch-friendly size */}
              <div className="absolute top-2 right-2 sm:top-3 sm:right-3" aria-hidden="true">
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

              {/* League Logo */}
              <div className="flex justify-center mb-3 sm:mb-4">
                {league.logo ? (
                  <img
                    src={league.logo}
                    alt={`${league.name} logo`}
                    className="w-14 h-14 sm:w-16 sm:h-16 lg:w-20 lg:h-20 object-contain"
                  />
                ) : (
                  <div className="w-14 h-14 sm:w-16 sm:h-16 lg:w-20 lg:h-20 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center">
                    <span className="text-xl sm:text-2xl lg:text-3xl font-bold text-white">
                      {league.code}
                    </span>
                  </div>
                )}
              </div>

              {/* League Name */}
              <h3 
                id={`league-${league.id}-name`}
                className={`
                  text-base sm:text-lg lg:text-xl font-semibold text-center
                  ${isSelected
                    ? 'text-blue-900 dark:text-blue-100'
                    : 'text-gray-900 dark:text-white'
                  }
                `}
              >
                {league.name}
              </h3>

              {/* League Code */}
              <p className={`
                text-xs sm:text-sm text-center mt-1
                ${isSelected
                  ? 'text-blue-700 dark:text-blue-300'
                  : 'text-gray-500 dark:text-gray-400'
                }
              `}>
                {league.code}
              </p>
            </button>
          );
        })}
      </div>

      {/* Selection Counter */}
      <div className="text-center">
        <p 
          id="league-selection-count"
          className="text-sm text-gray-600 dark:text-gray-400"
          aria-live="polite"
          aria-atomic="true"
        >
          {selectedLeagueIds.length === 0 ? (
            'No leagues selected'
          ) : selectedLeagueIds.length === 1 ? (
            '1 league selected'
          ) : (
            `${selectedLeagueIds.length} leagues selected`
          )}
        </p>
      </div>

      {/* Confirmation Dialog (Requirement 5.4) */}
      {showConfirmation && (
        <div 
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirmation-title"
          aria-describedby="confirmation-description"
        >
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl max-w-md w-full p-6 space-y-4 animate-scale-in">
            <div className="flex items-start gap-3">
              <svg 
                className="w-6 h-6 text-yellow-500 flex-shrink-0 mt-0.5" 
                fill="none" 
                viewBox="0 0 24 24" 
                stroke="currentColor"
                aria-hidden="true"
              >
                <path 
                  strokeLinecap="round" 
                  strokeLinejoin="round" 
                  strokeWidth={2} 
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" 
                />
              </svg>
              <div className="flex-1">
                <h3 
                  id="confirmation-title"
                  className="text-lg font-semibold text-gray-900 dark:text-white mb-2"
                >
                  No Leagues Selected
                </h3>
                <p 
                  id="confirmation-description"
                  className="text-sm text-gray-600 dark:text-gray-300"
                >
                  You haven't selected any leagues. Selecting leagues helps us personalize your experience. Are you sure you want to continue without selecting?
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Button
                variant="secondary"
                onClick={handleCancelConfirmation}
                className="w-full sm:flex-1"
              >
                Go Back
              </Button>
              <Button
                variant="primary"
                onClick={handleConfirmProceed}
                className="w-full sm:flex-1"
              >
                Continue Anyway
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Navigation Buttons (Subtask 13.3) */}
      <nav 
        className="flex flex-col gap-3 pt-4"
        aria-label="League selection navigation"
      >
        {/* Continue Button (Requirement 5.3) */}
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

      {/* CSS for animations - Task 26: Enhanced animations */}
      <style>{`
        @keyframes scale-in {
          from {
            opacity: 0;
            transform: scale(0.95);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }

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

        .animate-scale-in {
          animation: scale-in 0.2s ease-out forwards;
        }

        .animate-fade-in-down {
          animation: fade-in-down 0.5s ease-out forwards;
        }

        .animate-fade-in-up {
          animation: fade-in-up 0.5s ease-out forwards;
        }

        .animation-delay-200 {
          animation-delay: 0.2s;
          opacity: 0;
        }
      `}</style>
    </div>
  );
});

OnboardingLeagueSelection.displayName = 'OnboardingLeagueSelection';

export default OnboardingLeagueSelection;
