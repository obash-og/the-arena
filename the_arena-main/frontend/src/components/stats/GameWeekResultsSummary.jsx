const GameWeekResultsSummary = ({ summary, loading = false }) => {
  // Icon components
  const TrophyIcon = () => (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
    </svg>
  );

  const TargetIcon = () => (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );

  const TrendingUpIcon = () => (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
    </svg>
  );

  const AwardIcon = () => (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
    </svg>
  );

  if (loading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-1/3"></div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-24 bg-gray-200 dark:bg-gray-700 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!summary) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
        <p className="text-gray-500 dark:text-gray-400 text-center">
          No summary available
        </p>
      </div>
    );
  }

  const accuracy = summary.total_predictions > 0
    ? ((summary.correct_predictions / summary.total_predictions) * 100).toFixed(1)
    : 0;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
          Game Week Summary
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Week {summary.week_number} - {summary.season}
        </p>
      </div>

      {/* Main Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {/* Total Points */}
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 rounded-lg p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="text-blue-600 dark:text-blue-400">
              <TrophyIcon />
            </div>
          </div>
          <div className="text-2xl font-bold text-blue-900 dark:text-blue-100">
            {summary.total_points}
          </div>
          <div className="text-xs text-blue-700 dark:text-blue-300 mt-1">
            Total Points
          </div>
        </div>

        {/* Correct Predictions */}
        <div className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 rounded-lg p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="text-green-600 dark:text-green-400">
              <TargetIcon />
            </div>
          </div>
          <div className="text-2xl font-bold text-green-900 dark:text-green-100">
            {summary.correct_predictions}/{summary.total_predictions}
          </div>
          <div className="text-xs text-green-700 dark:text-green-300 mt-1">
            Correct
          </div>
        </div>

        {/* Accuracy */}
        <div className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 rounded-lg p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="text-purple-600 dark:text-purple-400">
              <TrendingUpIcon />
            </div>
          </div>
          <div className="text-2xl font-bold text-purple-900 dark:text-purple-100">
            {accuracy}%
          </div>
          <div className="text-xs text-purple-700 dark:text-purple-300 mt-1">
            Accuracy
          </div>
        </div>

        {/* Rank */}
        <div className="bg-gradient-to-br from-amber-50 to-amber-100 dark:from-amber-900/20 dark:to-amber-800/20 rounded-lg p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="text-amber-600 dark:text-amber-400">
              <AwardIcon />
            </div>
          </div>
          <div className="text-2xl font-bold text-amber-900 dark:text-amber-100">
            #{summary.rank || '-'}
          </div>
          <div className="text-xs text-amber-700 dark:text-amber-300 mt-1">
            Rank
          </div>
        </div>
      </div>

      {/* League Breakdown */}
      {summary.league_breakdown && summary.league_breakdown.length > 0 && (
        <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
          <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
            Points by League
          </h4>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            {summary.league_breakdown.map((league) => (
              <div
                key={league.league_code}
                className="bg-gray-50 dark:bg-gray-900 rounded-lg p-3 text-center"
              >
                <div className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                  {league.league_code}
                </div>
                <div className="text-lg font-bold text-gray-900 dark:text-white">
                  {league.points}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-500">
                  {league.correct}/{league.total}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Cumulative Score Impact */}
      {summary.cumulative_score_impact !== undefined && (
        <div className="border-t border-gray-200 dark:border-gray-700 pt-4 mt-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600 dark:text-gray-400">
              Cumulative Score Impact
            </span>
            <span className="text-lg font-bold text-gray-900 dark:text-white">
              +{summary.cumulative_score_impact} points
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default GameWeekResultsSummary;
