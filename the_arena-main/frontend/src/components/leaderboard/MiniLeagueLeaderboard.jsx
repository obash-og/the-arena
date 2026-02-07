import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import useMiniLeagues from '../../hooks/useMiniLeagues';

/**
 * MiniLeagueLeaderboard Component
 * 
 * Displays the leaderboard for a specific mini-league.
 * Shows rank, username, points, and accuracy for each member.
 * Highlights the current user's position.
 * Auto-refreshes when predictions are scored.
 * 
 * Requirements: 4.1, 4.2, 4.3, 4.4, 9.3, 9.4
 */
const MiniLeagueLeaderboard = ({ leagueId, autoRefresh = true, refreshInterval = 60000 }) => {
  const { user } = useAuth();
  const { fetchLeagueLeaderboard } = useMiniLeagues();

  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const intervalRef = useRef(null);

  useEffect(() => {
    loadLeaderboard();

    // Set up auto-refresh if enabled
    if (autoRefresh) {
      intervalRef.current = setInterval(async () => {
        setIsRefreshing(true);
        await loadLeaderboard(true); // Silent refresh
        setIsRefreshing(false);
      }, refreshInterval);
    }

    // Cleanup interval on unmount
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [leagueId, autoRefresh, refreshInterval]);

  const loadLeaderboard = async (silent = false) => {
    try {
      if (!silent) {
        setLoading(true);
      }
      setError(null);

      const result = await fetchLeagueLeaderboard(leagueId);

      if (result.success) {
        // Handle paginated response - extract results array
        const leaderboardData = Array.isArray(result.data) ? result.data : (result.data?.results || []);
        
        // Ensure data is properly formatted with all required fields
        const formattedData = leaderboardData.map((entry, index) => ({
          rank: entry.rank || index + 1,
          user: entry.user || {},
          total_points: entry.total_points || 0,
          correct_predictions: entry.correct_predictions || 0,
          total_predictions: entry.total_predictions || 0,
          accuracy: entry.accuracy || 0,
        }));
        
        setLeaderboard(formattedData);
      } else {
        if (!silent) {
          setError(result.error || 'Failed to load leaderboard');
        }
      }
    } catch (err) {
      console.error('Error loading leaderboard:', err);
      if (!silent) {
        setError('Failed to load leaderboard');
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  };

  const getRankColor = (rank) => {
    if (rank === 1) return 'text-yellow-600 dark:text-yellow-400';
    if (rank === 2) return 'text-gray-500 dark:text-gray-400';
    if (rank === 3) return 'text-orange-600 dark:text-orange-400';
    return 'text-gray-700 dark:text-gray-300';
  };

  const getRankIcon = (rank) => {
    if (rank === 1) return '🥇';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
    return null;
  };

  // Loading skeleton
  if (loading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Leaderboard
        </h2>
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="animate-pulse flex items-center gap-4 p-4 bg-gray-50 dark:bg-gray-900/50 rounded-lg"
            >
              <div className="w-8 h-8 bg-gray-300 dark:bg-gray-700 rounded"></div>
              <div className="flex-1">
                <div className="h-4 bg-gray-300 dark:bg-gray-700 rounded w-32 mb-2"></div>
                <div className="h-3 bg-gray-300 dark:bg-gray-700 rounded w-24"></div>
              </div>
              <div className="h-6 bg-gray-300 dark:bg-gray-700 rounded w-16"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Leaderboard
        </h2>
        <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-4 border border-red-200 dark:border-red-800">
          <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
          <button
            onClick={loadLeaderboard}
            className="mt-2 text-sm text-red-700 dark:text-red-300 hover:underline"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  // Empty state
  if (leaderboard.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Leaderboard
        </h2>
        <div className="text-center py-8">
          <svg
            className="w-12 h-12 text-gray-400 dark:text-gray-500 mx-auto mb-3"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
            />
          </svg>
          <p className="text-gray-600 dark:text-gray-400">
            No predictions yet. Be the first to make predictions!
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 
          id="leaderboard-heading"
          className="text-lg font-semibold text-gray-900 dark:text-white"
        >
          Leaderboard
        </h2>
        <div className="flex items-center gap-3">
          {isRefreshing && (
            <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
              <svg
                className="animate-spin h-4 w-4"
                xmlns="http://www.w3.org/2000/svg"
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
                ></circle>
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                ></path>
              </svg>
              <span>Updating...</span>
            </div>
          )}
          <button
            onClick={() => loadLeaderboard(false)}
            disabled={loading || isRefreshing}
            className="p-2 text-gray-600 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label="Refresh leaderboard"
            title="Refresh leaderboard"
          >
            <svg
              className={`w-5 h-5 ${loading || isRefreshing ? 'animate-spin' : ''}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              />
            </svg>
          </button>
        </div>
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block overflow-x-auto -mx-6 px-6">
        <div className="inline-block min-w-full align-middle">
          <table 
            className="w-full"
            role="table"
            aria-labelledby="leaderboard-heading"
            aria-describedby="leaderboard-description"
          >
            <caption id="leaderboard-description" className="sr-only">
              Mini-league leaderboard showing member rankings, points, predictions, and accuracy
            </caption>
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-700">
                <th 
                  scope="col"
                  className="text-left py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300"
                >
                  Rank
                </th>
                <th 
                  scope="col"
                  className="text-left py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300"
                >
                  Player
                </th>
                <th 
                  scope="col"
                  className="text-right py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300"
                >
                  Points
                </th>
                <th 
                  scope="col"
                  className="text-right py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300"
                >
                  Predictions
                </th>
                <th 
                  scope="col"
                  className="text-right py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300"
                >
                  Accuracy
                </th>
              </tr>
            </thead>
          <tbody>
            {leaderboard.map((entry) => {
              const isCurrentUser = user && entry.user.id === user.id;
              const rankIcon = getRankIcon(entry.rank);

              return (
                <tr
                  key={entry.user.id}
                  className={`border-b border-gray-100 dark:border-gray-800 transition-colors ${
                    isCurrentUser
                      ? 'bg-primary-50 dark:bg-primary-900/20'
                      : 'hover:bg-gray-50 dark:hover:bg-gray-900/50'
                  }`}
                  aria-current={isCurrentUser ? 'true' : undefined}
                >
                  {/* Rank */}
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      {rankIcon && <span className="text-xl" role="img" aria-label={`Rank ${entry.rank} medal`}>{rankIcon}</span>}
                      <span
                        className={`text-lg font-bold ${getRankColor(entry.rank)}`}
                      >
                        #{entry.rank}
                      </span>
                    </div>
                  </td>

                  {/* Player */}
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      {/* Avatar */}
                      <div 
                        className="flex-shrink-0 w-10 h-10 bg-gradient-to-br from-primary-400 to-primary-600 rounded-full flex items-center justify-center"
                        aria-hidden="true"
                      >
                        <span className="text-white font-semibold text-sm">
                          {(entry.user.full_name || entry.user.username || 'U')
                            .charAt(0)
                            .toUpperCase()}
                        </span>
                      </div>
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">
                          {entry.user.full_name || entry.user.username || 'User'}
                          {isCurrentUser && (
                            <span className="ml-2 text-xs text-primary-600 dark:text-primary-400">
                              (You)
                            </span>
                          )}
                        </p>
                      </div>
                    </div>
                  </td>

                  {/* Points */}
                  <td className="py-3 px-4 text-right">
                    <span className="text-lg font-bold text-gray-900 dark:text-white">
                      {entry.total_points}
                    </span>
                  </td>

                  {/* Predictions */}
                  <td className="py-3 px-4 text-right">
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      {entry.correct_predictions}/{entry.total_predictions}
                    </span>
                  </td>

                  {/* Accuracy */}
                  <td className="py-3 px-4 text-right">
                    <span className="text-sm font-medium text-gray-900 dark:text-white">
                      {entry.accuracy.toFixed(1)}%
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        </div>
      </div>

      {/* Mobile Cards */}
      <div 
        className="md:hidden space-y-3"
        role="list"
        aria-labelledby="leaderboard-heading"
      >
        {leaderboard.map((entry) => {
          const isCurrentUser = user && entry.user.id === user.id;
          const rankIcon = getRankIcon(entry.rank);

          return (
            <div
              key={entry.user.id}
              role="listitem"
              aria-current={isCurrentUser ? 'true' : undefined}
              className={`p-4 rounded-lg border ${
                isCurrentUser
                  ? 'bg-primary-50 dark:bg-primary-900/20 border-primary-200 dark:border-primary-700'
                  : 'bg-gray-50 dark:bg-gray-900/50 border-gray-200 dark:border-gray-700'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                {/* Rank and Player */}
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1">
                    {rankIcon && <span className="text-lg" role="img" aria-label={`Rank ${entry.rank} medal`}>{rankIcon}</span>}
                    <span className={`text-lg font-bold ${getRankColor(entry.rank)}`}>
                      #{entry.rank}
                    </span>
                  </div>
                  <div 
                    className="flex-shrink-0 w-10 h-10 bg-gradient-to-br from-primary-400 to-primary-600 rounded-full flex items-center justify-center"
                    aria-hidden="true"
                  >
                    <span className="text-white font-semibold text-sm">
                      {(entry.user.full_name || entry.user.username || 'U')
                        .charAt(0)
                        .toUpperCase()}
                    </span>
                  </div>
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">
                      {entry.user.full_name || entry.user.username || 'User'}
                      {isCurrentUser && (
                        <span className="ml-1 text-xs text-primary-600 dark:text-primary-400">
                          (You)
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                {/* Points */}
                <div className="text-right">
                  <p className="text-xl font-bold text-gray-900 dark:text-white">
                    {entry.total_points}
                  </p>
                  <p className="text-xs text-gray-600 dark:text-gray-400">points</p>
                </div>
              </div>

              {/* Stats */}
              <div className="flex items-center justify-between text-sm">
                <div>
                  <span className="text-gray-600 dark:text-gray-400">Predictions: </span>
                  <span className="font-medium text-gray-900 dark:text-white">
                    {entry.correct_predictions}/{entry.total_predictions}
                  </span>
                </div>
                <div>
                  <span className="text-gray-600 dark:text-gray-400">Accuracy: </span>
                  <span className="font-medium text-gray-900 dark:text-white">
                    {entry.accuracy.toFixed(1)}%
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default MiniLeagueLeaderboard;
