import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import BasicLayout from '../components/layout/BasicLayout';
import MiniLeagueCard from '../components/leaderboard/MiniLeagueCard';
import Button from '../components/shared/Button';
import ErrorDisplay from '../components/shared/ErrorDisplay';
import { MiniLeaguesGridSkeleton } from '../components/shared/SkeletonLoader';
import useMiniLeagues from '../hooks/useMiniLeagues';
import usePageTitle from '../hooks/usePageTitle';

/**
 * MiniLeaguesPage Component
 *
 * Displays a list of all mini-leagues the user is a member of.
 * Provides navigation to create new leagues or join existing ones.
 *
 * Requirements: 5.2, 9.1, 9.2
 */
const MiniLeaguesPage = () => {
  usePageTitle('Mini-Leagues');

  const { user } = useAuth();
  const { fetchUserLeagues, isLoading, error } = useMiniLeagues();

  const [leagues, setLeagues] = useState([]);
  const [fetchError, setFetchError] = useState(null);

  useEffect(() => {
    loadUserLeagues();
  }, []);

  const loadUserLeagues = async () => {
    const result = await fetchUserLeagues();

    if (result.success) {
      // Handle paginated response - extract results array
      const leaguesData = Array.isArray(result.data) ? result.data : (result.data?.results || []);
      setLeagues(leaguesData);
      setFetchError(null);
    } else {
      setFetchError(result.error);
    }
  };

  const handleRetry = () => {
    setFetchError(null);
    loadUserLeagues();
  };

  // Error state
  if (fetchError && !isLoading) {
    return (
      <BasicLayout>
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Mini-Leagues
          </h1>
        </div>

        <ErrorDisplay
          error={fetchError}
          title="Failed to Load Leagues"
          onRetry={handleRetry}
          retryLabel="Try Again"
        />
      </BasicLayout>
    );
  }

  return (
    <BasicLayout>
      {/* Header */}
      <div className="mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              Mini-Leagues
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Compete with friends in private prediction leagues
            </p>
          </div>

          {/* Action buttons */}
          <div className="flex flex-col sm:flex-row gap-3">
            <Link to="/mini-leagues/join">
              <Button
                variant="outline"
                size="md"
                className="w-full sm:w-auto"
              >
                <svg
                  className="w-5 h-5 mr-2 inline-block"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 4v16m8-8H4"
                  />
                </svg>
                Join League
              </Button>
            </Link>
            <Link to="/mini-leagues/create">
              <Button
                variant="primary"
                size="md"
                className="w-full sm:w-auto"
              >
                <svg
                  className="w-5 h-5 mr-2 inline-block"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                  />
                </svg>
                Create League
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Info banner */}
      <div className="mb-6 bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800">
        <div className="flex items-start gap-3">
          <svg
            className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              fillRule="evenodd"
              d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
              clipRule="evenodd"
            />
          </svg>
          <div className="flex-1">
            <h3 className="text-sm font-semibold text-blue-900 dark:text-blue-300 mb-1">
              About Mini-Leagues
            </h3>
            <p className="text-sm text-blue-800 dark:text-blue-400">
              Create private leagues to compete with friends on selected games. You can join up to 10 leagues and track your rankings separately in each one.
            </p>
          </div>
        </div>
      </div>

      {/* Loading state */}
      {isLoading && leagues.length === 0 ? (
        <MiniLeaguesGridSkeleton count={6} />
      ) : (
        <>
          {/* Empty state */}
          {leagues.length === 0 ? (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-12 text-center">
              <div className="max-w-md mx-auto">
                {/* Icon */}
                <div className="w-20 h-20 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-6">
                  <svg
                    className="w-10 h-10 text-gray-400 dark:text-gray-500"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                    />
                  </svg>
                </div>

                {/* Message */}
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                  No Mini-Leagues Yet
                </h3>
                <p className="text-gray-600 dark:text-gray-400 mb-6">
                  You haven't joined any mini-leagues yet. Create your own league or join one using an invitation code.
                </p>

                {/* Actions */}
                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                  <Link to="/mini-leagues/create">
                    <Button variant="primary" size="md" className="w-full sm:w-auto">
                      Create Your First League
                    </Button>
                  </Link>
                  <Link to="/mini-leagues/join">
                    <Button variant="outline" size="md" className="w-full sm:w-auto">
                      Join with Code
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Leagues grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {leagues.map((league) => (
                  <MiniLeagueCard key={league.id} league={league} />
                ))}
              </div>

              {/* League limit info */}
              {leagues.length >= 10 && (
                <div className="mt-6 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg p-4 border border-yellow-200 dark:border-yellow-800">
                  <div className="flex items-start gap-3">
                    <svg
                      className="w-5 h-5 text-yellow-600 dark:text-yellow-400 flex-shrink-0 mt-0.5"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                        clipRule="evenodd"
                      />
                    </svg>
                    <div>
                      <h3 className="text-sm font-semibold text-yellow-900 dark:text-yellow-300 mb-1">
                        League Limit Reached
                      </h3>
                      <p className="text-sm text-yellow-800 dark:text-yellow-400">
                        You've reached the maximum of 10 mini-leagues. Leave a league to join or create a new one.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </>
      )}

      {/* How it works section */}
      {leagues.length > 0 && (
        <div className="mt-8 bg-gray-50 dark:bg-gray-800/50 rounded-lg p-6 border border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            How Mini-Leagues Work
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-8 h-8 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center">
                <span className="text-primary-600 dark:text-primary-400 font-bold text-sm">1</span>
              </div>
              <div>
                <h4 className="font-medium text-gray-900 dark:text-white mb-1">
                  Select Games
                </h4>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Choose 3-15 games from the current GameWeek to compete on
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-8 h-8 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center">
                <span className="text-primary-600 dark:text-primary-400 font-bold text-sm">2</span>
              </div>
              <div>
                <h4 className="font-medium text-gray-900 dark:text-white mb-1">
                  Invite Friends
                </h4>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Share your league code with friends to invite them
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-8 h-8 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center">
                <span className="text-primary-600 dark:text-primary-400 font-bold text-sm">3</span>
              </div>
              <div>
                <h4 className="font-medium text-gray-900 dark:text-white mb-1">
                  Make Predictions
                </h4>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Your predictions count toward all leagues with those games
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-8 h-8 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center">
                <span className="text-primary-600 dark:text-primary-400 font-bold text-sm">4</span>
              </div>
              <div>
                <h4 className="font-medium text-gray-900 dark:text-white mb-1">
                  Track Rankings
                </h4>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  See how you rank against friends in each league
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </BasicLayout>
  );
};

export default MiniLeaguesPage;
