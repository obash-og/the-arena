import { useState } from 'react';

const PredictionHistory = ({ predictions, gameweekScores, loading }) => {
  const [expandedWeek, setExpandedWeek] = useState(null);

  if (loading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-300 dark:bg-gray-700 rounded w-32 mb-4"></div>
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-20 bg-gray-300 dark:bg-gray-700 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Group predictions by game week
  const groupedPredictions = {};
  if (predictions && predictions.length > 0) {
    predictions.forEach(pred => {
      const gameWeekId = pred.game?.game_week_id;
      if (gameWeekId) {
        if (!groupedPredictions[gameWeekId]) {
          groupedPredictions[gameWeekId] = [];
        }
        groupedPredictions[gameWeekId].push(pred);
      }
    });
  }

  // Combine with gameweek scores
  const gameWeeks = gameweekScores?.map(gw => ({
    id: gw.game_week_id,
    week_number: gw.week_number,
    season: gw.season,
    total_points: gw.total_points,
    correct_predictions: gw.correct_predictions,
    predictions: groupedPredictions[gw.game_week_id] || []
  })) || [];

  if (gameWeeks.length === 0 && (!predictions || predictions.length === 0)) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
          Prediction History
        </h2>
        <p className="text-center text-gray-500 dark:text-gray-400 py-8">
          No prediction history yet. Start predicting to see your results!
        </p>
      </div>
    );
  }

  const toggleWeek = (weekId) => {
    setExpandedWeek(expandedWeek === weekId ? null : weekId);
  };

  const getResultColor = (isCorrect) => {
    if (isCorrect === null) return 'text-gray-500 dark:text-gray-400';
    return isCorrect 
      ? 'text-green-600 dark:text-green-400' 
      : 'text-red-600 dark:text-red-400';
  };

  const getResultIcon = (isCorrect) => {
    if (isCorrect === null) return '⏳';
    return isCorrect ? '✓' : '✗';
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
      <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6">
        Prediction History
      </h2>

      <div className="space-y-3">
        {gameWeeks.map((week) => {
          const isExpanded = expandedWeek === week.id;
          const correctCount = week.correct_predictions || 0;
          const totalCount = week.predictions?.length || 0;
          const points = week.total_points || 0;

          return (
            <div
              key={week.id}
              className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden"
            >
              {/* Week Header */}
              <button
                onClick={() => toggleWeek(week.id)}
                className="w-full px-4 py-3 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
              >
                <div className="flex items-center space-x-3">
                  <div className="text-left">
                    <p className="font-semibold text-gray-900 dark:text-white">
                      Game Week {week.week_number}
                    </p>
                    <p className="text-xs text-gray-600 dark:text-gray-400">
                      {week.season}
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-4">
                  <div className="text-right">
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">
                      {correctCount}/{totalCount} correct
                    </p>
                    <p className="text-xs text-blue-600 dark:text-blue-400">
                      {points} points
                    </p>
                  </div>
                  <svg
                    className={`w-5 h-5 text-gray-400 transition-transform ${
                      isExpanded ? 'transform rotate-180' : ''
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
                </div>
              </button>

              {/* Week Details */}
              {isExpanded && week.predictions && (
                <div className="px-4 pb-4 border-t border-gray-200 dark:border-gray-700">
                  <div className="mt-3 space-y-2">
                    {week.predictions.map((prediction) => (
                      <div
                        key={prediction.id}
                        className="flex items-center justify-between py-2 px-3 bg-gray-50 dark:bg-gray-900/50 rounded"
                      >
                        <div className="flex-1">
                          <p className="text-sm font-medium text-gray-900 dark:text-white">
                            {prediction.game?.home_team} vs {prediction.game?.away_team}
                          </p>
                          <p className="text-xs text-gray-600 dark:text-gray-400">
                            {prediction.game?.league}
                          </p>
                        </div>

                        <div className="flex items-center space-x-3">
                          <div className="text-right">
                            <p className="text-xs text-gray-600 dark:text-gray-400">
                              Predicted: <span className="font-semibold">{prediction.predicted_result}</span>
                            </p>
                            {prediction.game?.result && (
                              <p className="text-xs text-gray-600 dark:text-gray-400">
                                Result: <span className="font-semibold">{prediction.game.result}</span>
                              </p>
                            )}
                          </div>
                          <div className={`text-lg ${getResultColor(prediction.is_correct)}`}>
                            {getResultIcon(prediction.is_correct)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default PredictionHistory;
