import { useState, useEffect } from "react";
import ErrorDisplay from "../shared/ErrorDisplay";
import useMiniLeagues from "../../hooks/useMiniLeagues";

/**
 * MemberStatsPanel Component
 *
 * Displays detailed statistics for a mini-league member including:
 * - Cumulative stats (total points, accuracy, rank)
 * - Game week breakdown
 * - Best/worst performing weeks
 * - Average points per week
 *
 * Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 8.1, 8.2, 8.3, 8.4, 8.5
 */
const MemberStatsPanel = ({ leagueId, userId, username }) => {
  const { fetchMemberStats } = useMiniLeagues();

  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadStats();
  }, [leagueId, userId]);

  const loadStats = async () => {
    try {
      setLoading(true);
      setError(null);

      const result = await fetchMemberStats(leagueId, userId);

      if (result.success) {
        setStats(result.data);
      } else {
        setError(result.error);
      }
    } catch (err) {
      console.error("Error loading member stats:", err);
      setError("Failed to load member statistics");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (error) {
    return <ErrorDisplay message={error} onRetry={loadStats} />;
  }

  if (!stats) {
    return null;
  }

  const {
    cumulative_stats,
    game_week_breakdown,
    best_week,
    worst_week,
    average_points_per_week,
  } = stats;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
          Statistics for {username || stats.user?.username}
        </h3>
      </div>

      {/* Cumulative Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          label="Total Points"
          value={cumulative_stats.total_points}
          icon="🏆"
        />
        <StatCard
          label="Accuracy"
          value={`${cumulative_stats.accuracy.toFixed(1)}%`}
          icon="🎯"
        />
        <StatCard
          label="Current Rank"
          value={`#${cumulative_stats.rank}`}
          icon="📊"
          subtitle={
            cumulative_stats.rank_change > 0
              ? `↑ ${cumulative_stats.rank_change}`
              : cumulative_stats.rank_change < 0
              ? `↓ ${Math.abs(cumulative_stats.rank_change)}`
              : "—"
          }
        />
        <StatCard
          label="Avg Points/Week"
          value={average_points_per_week.toFixed(1)}
          icon="📈"
        />
      </div>

      {/* Correct Predictions */}
      <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Correct Predictions
          </span>
          <span className="text-lg font-semibold text-gray-900 dark:text-white">
            {cumulative_stats.total_correct} /{" "}
            {cumulative_stats.total_predictions}
          </span>
        </div>
        <div className="mt-2 w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
          <div
            className="bg-primary-600 dark:bg-primary-500 h-2 rounded-full transition-all"
            style={{ width: `${cumulative_stats.accuracy}%` }}
          />
        </div>
      </div>

      {/* Best and Worst Weeks */}
      {(best_week || worst_week) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {best_week && (
            <div className="border border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-900/20 rounded-lg p-4">
              <h4 className="text-sm font-semibold text-green-900 dark:text-green-300 mb-2">
                🌟 Best Week
              </h4>
              <p className="text-lg font-bold text-green-900 dark:text-green-300">
                Week {best_week.game_week.week_number}
              </p>
              <p className="text-sm text-green-700 dark:text-green-400">
                {best_week.points} points ({best_week.correct}/{best_week.total}{" "}
                correct)
              </p>
            </div>
          )}
          {worst_week && (
            <div className="border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 rounded-lg p-4">
              <h4 className="text-sm font-semibold text-red-900 dark:text-red-300 mb-2">
                📉 Worst Week
              </h4>
              <p className="text-lg font-bold text-red-900 dark:text-red-300">
                Week {worst_week.game_week.week_number}
              </p>
              <p className="text-sm text-red-700 dark:text-red-400">
                {worst_week.points} points ({worst_week.correct}/
                {worst_week.total} correct)
              </p>
            </div>
          )}
        </div>
      )}

      {/* Game Week Breakdown */}
      {game_week_breakdown && game_week_breakdown.length > 0 && (
        <div>
          <h4 className="text-md font-semibold text-gray-900 dark:text-white mb-3">
            Game Week Breakdown
          </h4>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {game_week_breakdown.map((gw) => (
              <div
                key={gw.game_week.id}
                className={`border rounded-lg p-3 ${
                  gw.points === 0 && gw.total === 0
                    ? "bg-gray-50 dark:bg-gray-800/50 border-gray-200 dark:border-gray-700"
                    : "bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2">
                      <span className="font-medium text-gray-900 dark:text-white">
                        Week {gw.game_week.week_number}
                      </span>
                      {gw.rank && (
                        <span className="text-xs text-gray-600 dark:text-gray-400">
                          Rank #{gw.rank}
                        </span>
                      )}
                    </div>
                    {gw.points === 0 && gw.total === 0 ? (
                      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                        Did Not Participate
                      </p>
                    ) : (
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                        {gw.correct}/{gw.total} correct •{" "}
                        {gw.accuracy.toFixed(1)}% accuracy
                      </p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-semibold text-gray-900 dark:text-white">
                      {gw.points} pts
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * StatCard Component
 * Displays a single statistic with icon and optional subtitle
 */
const StatCard = ({ label, value, icon, subtitle }) => {
  return (
    <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium text-gray-600 dark:text-gray-400">{label}</span>
        <span className="text-2xl">{icon}</span>
      </div>
      <p className="text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
      {subtitle && <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{subtitle}</p>}
    </div>
  );
};

export default MemberStatsPanel;
