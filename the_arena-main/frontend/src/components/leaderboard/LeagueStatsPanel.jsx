import { useState, useEffect } from 'react';
import useMiniLeagues from '../../hooks/useMiniLeagues';

/**
 * LeagueStatsPanel Component
 * 
 * Displays aggregate statistics for a mini-league including:
 * - Total members count
 * - League creation date
 * - Most active predictor
 * - Average prediction accuracy
 * 
 * Requirements: 10.1, 10.2, 10.3, 10.4
 */
const LeagueStatsPanel = ({ leagueId }) => {
  const { fetchLeagueStats } = useMiniLeagues();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadStats();
  }, [leagueId]);

  const loadStats = async () => {
    try {
      setLoading(true);
      setError(null);

      const result = await fetchLeagueStats(leagueId);

      if (result.success) {
        setStats(result.data);
      } else {
        setError(result.error);
      }
    } catch (err) {
      console.error('Error loading league stats:', err);
      setError('Failed to load league statistics');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  // Loading state
  if (loading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          League Statistics
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="animate-pulse">
              <div className="h-20 bg-gray-200 dark:bg-gray-700 rounded-lg"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Error state
  if (error || !stats) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          League Statistics
        </h2>
        <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-4 border border-red-200 dark:border-red-800">
          <p className="text-sm text-red-700 dark:text-red-400">
            {error || 'Failed to load statistics'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
      <h2 
        id="league-stats-heading"
        className="text-lg font-semibold text-gray-900 dark:text-white mb-4"
      >
        League Statistics
      </h2>

      <div 
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        role="list"
        aria-labelledby="league-stats-heading"
      >
        {/* Total Members */}
        <div 
          className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800"
          role="listitem"
        >
          <div className="flex items-center gap-3">
            <div 
              className="flex-shrink-0 w-10 h-10 bg-blue-500 dark:bg-blue-600 rounded-lg flex items-center justify-center"
              aria-hidden="true"
            >
              <svg
                className="w-6 h-6 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
                />
              </svg>
            </div>
            <div className="flex-1">
              <p className="text-2xl font-bold text-blue-900 dark:text-blue-100">
                {stats.total_members}
              </p>
              <p className="text-sm text-blue-700 dark:text-blue-300">
                Total Members
              </p>
            </div>
          </div>
        </div>

        {/* Total Predictions */}
        <div 
          className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 rounded-lg p-4 border border-green-200 dark:border-green-800"
          role="listitem"
        >
          <div className="flex items-center gap-3">
            <div 
              className="flex-shrink-0 w-10 h-10 bg-green-500 dark:bg-green-600 rounded-lg flex items-center justify-center"
              aria-hidden="true"
            >
              <svg
                className="w-6 h-6 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"
                />
              </svg>
            </div>
            <div className="flex-1">
              <p className="text-2xl font-bold text-green-900 dark:text-green-100">
                {stats.total_predictions}
              </p>
              <p className="text-sm text-green-700 dark:text-green-300">
                Total Predictions
              </p>
            </div>
          </div>
        </div>

        {/* Average Accuracy */}
        <div 
          className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 rounded-lg p-4 border border-purple-200 dark:border-purple-800"
          role="listitem"
        >
          <div className="flex items-center gap-3">
            <div 
              className="flex-shrink-0 w-10 h-10 bg-purple-500 dark:bg-purple-600 rounded-lg flex items-center justify-center"
              aria-hidden="true"
            >
              <svg
                className="w-6 h-6 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                />
              </svg>
            </div>
            <div className="flex-1">
              <p className="text-2xl font-bold text-purple-900 dark:text-purple-100">
                {stats.average_accuracy.toFixed(1)}%
              </p>
              <p className="text-sm text-purple-700 dark:text-purple-300">
                Avg Accuracy
              </p>
            </div>
          </div>
        </div>

        {/* Most Active User */}
        <div 
          className="bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-900/20 dark:to-orange-800/20 rounded-lg p-4 border border-orange-200 dark:border-orange-800"
          role="listitem"
        >
          <div className="flex items-center gap-3">
            <div 
              className="flex-shrink-0 w-10 h-10 bg-orange-500 dark:bg-orange-600 rounded-lg flex items-center justify-center"
              aria-hidden="true"
            >
              <svg
                className="w-6 h-6 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 10V3L4 14h7v7l9-11h-7z"
                />
              </svg>
            </div>
            <div className="flex-1">
              <p className="text-sm font-bold text-orange-900 dark:text-orange-100 truncate">
                {stats.most_active_user?.full_name || stats.most_active_user?.username || 'N/A'}
              </p>
              <p className="text-sm text-orange-700 dark:text-orange-300">
                Most Active
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Creation Date */}
      <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
          <svg
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>
          <span>
            League created on <span className="font-medium text-gray-900 dark:text-white">{formatDate(stats.created_at)}</span>
          </span>
        </div>
      </div>
    </div>
  );
};

export default LeagueStatsPanel;
