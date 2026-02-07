import { useState, useEffect } from 'react';
import Button from '../shared/Button';
import ErrorDisplay from '../shared/ErrorDisplay';
import useMiniLeagues from '../../hooks/useMiniLeagues';

/**
 * LeagueHistory Component
 *
 * Displays historical game weeks with results and member predictions.
 * Shows past competitions in reverse chronological order.
 *
 * Requirements: 3.1, 3.2, 3.3, 3.4
 */
const LeagueHistory = ({ leagueId }) => {
  const { fetchLeagueHistory } = useMiniLeagues();

  const [history, setHistory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [expandedGameWeek, setExpandedGameWeek] = useState(null);

  useEffect(() => {
    loadHistory();
  }, [leagueId, page]);

  const loadHistory = async () => {
    try {
      setLoading(true);
      setError(null);

      const result = await fetchLeagueHistory(leagueId, page);

      if (result.success) {
        setHistory(result.data);
      } else {
        setError(result.error);
      }
    } catch (err) {
      console.error('Error loading history:', err);
      setError('Failed to load league history');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const getResultBadge = (result) => {
    const badges = {
      '1': { text: 'Home Win', color: 'bg-blue-100 text-blue-800' },
      'X': { text: 'Draw', color: 'bg-gray-100 text-gray-800' },
      '2': { text: 'Away Win', color: 'bg-green-100 text-green-800' },
    };
    return badges[result] || { text: 'Unknown', color: 'bg-gray-100 text-gray-800' };
  };

  if (loading && !history) {
    return (
      <div className="flex justify-center items-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (error) {
    return <ErrorDisplay message={error} onRetry={loadHistory} />;
  }

  if (!history || !history.results || history.results.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-600">No historical data available yet.</p>
        <p className="text-sm text-gray-500 mt-2">
          History will appear after game weeks are completed.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">League History</h3>

      <div className="space-y-4">
        {history.results.map(gameWeekData => (
          <div key={gameWeekData.game_week.id} className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
            {/* Game Week Header */}
            <div
              className="bg-gray-50 dark:bg-gray-800 p-4 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              onClick={() => setExpandedGameWeek(
                expandedGameWeek === gameWeekData.game_week.id ? null : gameWeekData.game_week.id
              )}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white">
                    Week {gameWeekData.game_week.week_number} - {gameWeekData.game_week.season}
                  </h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                    {formatDate(gameWeekData.game_week.start_date)} - {formatDate(gameWeekData.game_week.end_date)}
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                    {gameWeekData.selected_games?.length || 0} games
                  </p>
                </div>
                <div className="text-gray-400 dark:text-gray-500">
                  {expandedGameWeek === gameWeekData.game_week.id ? '▼' : '▶'}
                </div>
              </div>
            </div>

            {/* Expanded Content */}
            {expandedGameWeek === gameWeekData.game_week.id && (
              <div className="p-4 space-y-4">
                {gameWeekData.selected_games && gameWeekData.selected_games.length > 0 ? (
                  gameWeekData.selected_games.map(gameData => (
                    <GameHistoryCard key={gameData.game.id} gameData={gameData} />
                  ))
                ) : (
                  <p className="text-center text-gray-500 py-4">No games in this game week</p>
                )}

                {/* Leaderboard for this game week */}
                {gameWeekData.leaderboard && gameWeekData.leaderboard.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                    <h5 className="font-semibold text-gray-900 dark:text-white mb-3">Game Week Leaderboard</h5>
                    <div className="space-y-2">
                      {gameWeekData.leaderboard.slice(0, 5).map((entry, index) => (
                        <div key={entry.user.id} className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-800 rounded">
                          <div className="flex items-center space-x-3">
                            <span className="font-semibold text-gray-700 dark:text-gray-300 w-6">#{index + 1}</span>
                            <span className="text-gray-900 dark:text-white">{entry.user.username}</span>
                          </div>
                          <div className="text-right">
                            <span className="font-semibold text-gray-900 dark:text-white">{entry.points} pts</span>
                            <span className="text-sm text-gray-600 dark:text-gray-400 ml-2">
                              ({entry.correct_predictions}/{entry.total_predictions})
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Pagination */}
      {(history.next || history.previous) && (
        <div className="flex justify-center space-x-3 mt-6">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setPage(p => p - 1)}
            disabled={!history.previous || loading}
          >
            Previous
          </Button>
          <span className="flex items-center text-sm text-gray-600">
            Page {page}
          </span>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setPage(p => p + 1)}
            disabled={!history.next || loading}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
};

/**
 * GameHistoryCard Component
 * Displays a single game with its result and member predictions
 */
const GameHistoryCard = ({ gameData }) => {
  const { game, result, home_score, away_score, predictions } = gameData;
  const [showPredictions, setShowPredictions] = useState(false);

  const getResultBadge = (result) => {
    const badges = {
      '1': { text: 'Home Win', color: 'bg-blue-100 text-blue-800' },
      'X': { text: 'Draw', color: 'bg-gray-100 text-gray-800' },
      '2': { text: 'Away Win', color: 'bg-green-100 text-green-800' },
    };
    return badges[result] || { text: 'Unknown', color: 'bg-gray-100 text-gray-800' };
  };

  const resultBadge = getResultBadge(result);

  return (
    <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 bg-white dark:bg-gray-800">
      {/* Game Info */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex-1">
          <p className="font-medium text-gray-900 dark:text-white">
            {game.home_team} vs {game.away_team}
          </p>
          <p className="text-sm text-gray-600 dark:text-gray-400">{game.league_name}</p>
        </div>
        <div className="text-right">
          {home_score !== null && away_score !== null ? (
            <>
              <p className="text-lg font-bold text-gray-900 dark:text-white">
                {home_score} - {away_score}
              </p>
              <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${resultBadge.color}`}>
                {resultBadge.text}
              </span>
            </>
          ) : (
            <p className="text-sm text-gray-500 dark:text-gray-400">No result</p>
          )}
        </div>
      </div>

      {/* Predictions Toggle */}
      {predictions && predictions.length > 0 && (
        <>
          <button
            onClick={() => setShowPredictions(!showPredictions)}
            className="text-sm text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 font-medium"
          >
            {showPredictions ? 'Hide' : 'Show'} Predictions ({predictions.length})
          </button>

          {showPredictions && (
            <div className="mt-3 space-y-2">
              {predictions.map(pred => (
                <div
                  key={pred.user.id}
                  className={`flex items-center justify-between p-2 rounded ${
                    pred.is_correct ? 'bg-green-50 dark:bg-green-900/20' : 'bg-red-50 dark:bg-red-900/20'
                  }`}
                >
                  <div className="flex items-center space-x-2">
                    <span className="text-sm font-medium text-gray-900 dark:text-white">
                      {pred.user.username}
                    </span>
                    <span className="text-xs text-gray-600 dark:text-gray-400">
                      predicted {getResultBadge(pred.predicted_result).text}
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    {pred.is_correct ? (
                      <span className="text-green-600 dark:text-green-400 font-semibold">✓ {pred.points_earned} pts</span>
                    ) : (
                      <span className="text-red-600 dark:text-red-400 font-semibold">✗ 0 pts</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default LeagueHistory;
