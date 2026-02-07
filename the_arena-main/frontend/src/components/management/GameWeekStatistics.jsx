import { FiUsers, FiTrendingUp, FiTarget, FiAward } from '../shared/Icons';
import Loader from '../shared/Loader';

/**
 * GameWeekStatistics component
 * Displays aggregate statistics for completed game weeks
 * Shows participation rate, average score, and most predicted results
 */
const GameWeekStatistics = ({ gameWeek, statistics, loading = false }) => {
  if (loading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-12">
        <Loader />
      </div>
    );
  }

  if (!statistics) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
        <p className="text-center text-gray-500 dark:text-gray-400">
          No statistics available yet
        </p>
      </div>
    );
  }

  const StatCard = ({ icon: Icon, label, value, subtext, color = 'blue' }) => {
    const colorClasses = {
      blue: 'bg-blue-100 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400',
      green:
        'bg-green-100 dark:bg-green-900/20 text-green-600 dark:text-green-400',
      purple:
        'bg-purple-100 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400',
      orange:
        'bg-orange-100 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400',
    };

    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
        <div className="flex items-center justify-between mb-4">
          <div className={`p-3 rounded-lg ${colorClasses[color]}`}>
            <Icon className="w-6 h-6" />
          </div>
        </div>
        <div>
          <p className="text-2xl font-bold text-gray-900 dark:text-white mb-1">
            {value}
          </p>
          <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
            {label}
          </p>
          {subtext && (
            <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
              {subtext}
            </p>
          )}
        </div>
      </div>
    );
  };

  const participationRate = statistics.total_users > 0
    ? ((statistics.participants / statistics.total_users) * 100).toFixed(1)
    : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
          Game Week {gameWeek?.week_number} Statistics
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          {gameWeek?.season} • {gameWeek?.is_completed ? 'Completed' : 'In Progress'}
        </p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={FiUsers}
          label="Participants"
          value={statistics.participants || 0}
          subtext={`${participationRate}% of ${statistics.total_users || 0} users`}
          color="blue"
        />

        <StatCard
          icon={FiTrendingUp}
          label="Average Score"
          value={
            statistics.average_score
              ? statistics.average_score.toFixed(1)
              : '0.0'
          }
          subtext={`Out of ${statistics.max_possible_score || 45} points`}
          color="green"
        />

        <StatCard
          icon={FiTarget}
          label="Average Accuracy"
          value={
            statistics.average_accuracy
              ? `${statistics.average_accuracy.toFixed(1)}%`
              : '0%'
          }
          subtext={`${statistics.total_correct || 0} correct predictions`}
          color="purple"
        />

        <StatCard
          icon={FiAward}
          label="Highest Score"
          value={statistics.highest_score || 0}
          subtext={
            statistics.top_scorer
              ? `by ${statistics.top_scorer}`
              : 'No scores yet'
          }
          color="orange"
        />
      </div>

      {/* Most Predicted Results */}
      {statistics.most_predicted_results &&
        statistics.most_predicted_results.length > 0 && (
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
            <h4 className="text-md font-semibold text-gray-900 dark:text-white mb-4">
              Most Predicted Results
            </h4>
            <div className="space-y-3">
              {statistics.most_predicted_results.map((result, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900 rounded-lg"
                >
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900 dark:text-white">
                      {result.game}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      {result.league}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">
                      {result.prediction_type}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {result.count} predictions (
                      {((result.count / statistics.participants) * 100).toFixed(
                        0
                      )}
                      %)
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      {/* Prediction Distribution */}
      {statistics.prediction_distribution && (
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
          <h4 className="text-md font-semibold text-gray-900 dark:text-white mb-4">
            Prediction Type Distribution
          </h4>
          <div className="space-y-4">
            {Object.entries(statistics.prediction_distribution).map(
              ([type, data]) => {
                const percentage =
                  statistics.total_predictions > 0
                    ? ((data.count / statistics.total_predictions) * 100).toFixed(
                        1
                      )
                    : 0;

                return (
                  <div key={type}>
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        {type === '1'
                          ? 'Home Win'
                          : type === 'X'
                          ? 'Draw'
                          : 'Away Win'}
                      </span>
                      <span className="text-sm text-gray-600 dark:text-gray-400">
                        {data.count} ({percentage}%)
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                      <div
                        className="bg-primary-500 h-2 rounded-full transition-all"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              }
            )}
          </div>
        </div>
      )}

      {/* League Performance */}
      {statistics.league_performance &&
        statistics.league_performance.length > 0 && (
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
            <h4 className="text-md font-semibold text-gray-900 dark:text-white mb-4">
              Performance by League
            </h4>
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-700">
                    <th className="text-left py-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                      League
                    </th>
                    <th className="text-center py-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                      Games
                    </th>
                    <th className="text-center py-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                      Avg Accuracy
                    </th>
                    <th className="text-center py-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                      Correct
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                  {statistics.league_performance.map((league) => (
                    <tr key={league.league_code}>
                      <td className="py-3 text-sm text-gray-900 dark:text-white">
                        {league.league_name}
                      </td>
                      <td className="py-3 text-sm text-center text-gray-600 dark:text-gray-400">
                        {league.games_count}
                      </td>
                      <td className="py-3 text-sm text-center text-gray-600 dark:text-gray-400">
                        {league.accuracy ? `${league.accuracy.toFixed(1)}%` : '-'}
                      </td>
                      <td className="py-3 text-sm text-center text-gray-600 dark:text-gray-400">
                        {league.correct_predictions || 0}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
    </div>
  );
};

export default GameWeekStatistics;
