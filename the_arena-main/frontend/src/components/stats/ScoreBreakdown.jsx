const ScoreBreakdown = ({ totalScore, leagueScores, statistics, loading }) => {
  const leagues = [
    { code: 'EPL', name: 'Premier League', color: 'bg-purple-500' },
    { code: 'LAL', name: 'La Liga', color: 'bg-red-500' },
    { code: 'SA', name: 'Serie A', color: 'bg-blue-500' },
    { code: 'BL', name: 'Bundesliga', color: 'bg-yellow-500' },
    { code: 'L1', name: 'Ligue 1', color: 'bg-green-500' },
  ];

  if (loading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-300 dark:bg-gray-700 rounded w-32 mb-4"></div>
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-16 bg-gray-300 dark:bg-gray-700 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const getLeagueScore = (code) => {
    const league = leagueScores?.find(l => l.league_code === code || l.league === code);
    return league?.total_points || 0;
  };

  const maxScore = Math.max(...leagues.map(l => getLeagueScore(l.code)), 1);

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
      <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6">
        Score Breakdown
      </h2>

      {/* Total Score */}
      <div className="mb-6 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-lg">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Total Cumulative Score
            </p>
            <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
              {totalScore}
            </p>
          </div>
          <div className="text-4xl">🏆</div>
        </div>
      </div>

      {/* League Scores */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
          Points by League
        </h3>
        
        {leagues.map((league) => {
          const score = getLeagueScore(league.code);
          const percentage = maxScore > 0 ? (score / maxScore) * 100 : 0;

          return (
            <div key={league.code}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  {league.name}
                </span>
                <span className="text-sm font-bold text-gray-900 dark:text-white">
                  {score}
                </span>
              </div>
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                <div
                  className={`${league.color} h-2 rounded-full transition-all duration-500`}
                  style={{ width: `${percentage}%` }}
                ></div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Statistics */}
      {statistics && (
        <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
          <div className="grid grid-cols-2 gap-4">
            <div className="text-center p-3 bg-gray-50 dark:bg-gray-900/50 rounded-lg">
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {statistics.correct_predictions || 0}
              </p>
              <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                Correct Predictions
              </p>
            </div>
            <div className="text-center p-3 bg-gray-50 dark:bg-gray-900/50 rounded-lg">
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {statistics.accuracy_percentage || 0}%
              </p>
              <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                Accuracy Rate
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ScoreBreakdown;
