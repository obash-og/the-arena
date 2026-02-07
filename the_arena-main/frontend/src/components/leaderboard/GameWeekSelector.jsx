import { useState, useEffect } from 'react';
import Button from '../shared/Button';
import ErrorDisplay from '../shared/ErrorDisplay';
import useMiniLeagues from '../../hooks/useMiniLeagues';
import toast from '../../utils/toast';

/**
 * GameWeekSelector Component
 *
 * Allows league creators to select games for each game week.
 * Displays current, upcoming, and past game weeks with their selections.
 *
 * Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 2.1, 2.2, 2.3, 2.5
 */
const GameWeekSelector = ({ leagueId, isCreator, onSelectionChange }) => {
  const { fetchLeagueGameWeeks, selectGamesForGameWeek } = useMiniLeagues();

  const [gameWeeks, setGameWeeks] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedGameWeek, setSelectedGameWeek] = useState(null);
  const [availableGames, setAvailableGames] = useState([]);
  const [selectedGameIds, setSelectedGameIds] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadGameWeeks();
  }, [leagueId]);

  const loadGameWeeks = async () => {
    try {
      setLoading(true);
      setError(null);

      const result = await fetchLeagueGameWeeks(leagueId);

      if (result.success) {
        setGameWeeks(result.data);
      } else {
        setError(result.error);
      }
    } catch (err) {
      console.error('Error loading game weeks:', err);
      setError('Failed to load game weeks');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectGameWeek = (gameWeek) => {
    setSelectedGameWeek(gameWeek);
    setAvailableGames(gameWeek.available_games || []);

    // Pre-select existing games if any
    if (gameWeek.selected_games && gameWeek.selected_games.length > 0) {
      setSelectedGameIds(gameWeek.selected_games.map(g => g.id));
    } else {
      setSelectedGameIds([]);
    }
  };

  const handleToggleGame = (gameId) => {
    setSelectedGameIds(prev => {
      if (prev.includes(gameId)) {
        return prev.filter(id => id !== gameId);
      } else {
        if (prev.length >= 15) {
          toast.error('Maximum 15 games allowed');
          return prev;
        }
        return [...prev, gameId];
      }
    });
  };

  const handleSubmitSelection = async () => {
    if (selectedGameIds.length < 3) {
      toast.error('Please select at least 3 games');
      return;
    }

    if (selectedGameIds.length > 15) {
      toast.error('Maximum 15 games allowed');
      return;
    }

    try {
      setSubmitting(true);

      const result = await selectGamesForGameWeek(
        leagueId,
        selectedGameWeek.id,
        selectedGameIds
      );

      if (result.success) {
        toast.success('Games selected successfully');
        setSelectedGameWeek(null);
        setSelectedGameIds([]);
        await loadGameWeeks();

        if (onSelectionChange) {
          onSelectionChange();
        }
      } else {
        toast.error(result.error);
      }
    } catch (err) {
      console.error('Error submitting selection:', err);
      toast.error('Failed to select games');
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (error) {
    return <ErrorDisplay message={error} onRetry={loadGameWeeks} />;
  }

  if (!gameWeeks) {
    return null;
  }

  // If selecting games for a specific game week
  if (selectedGameWeek) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Select Games for Week {selectedGameWeek.week_number}
          </h3>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setSelectedGameWeek(null);
              setSelectedGameIds([]);
            }}
          >
            Cancel
          </Button>
        </div>

        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
          <p className="text-sm text-blue-800 dark:text-blue-300">
            <strong>Deadline:</strong> {formatDate(selectedGameWeek.prediction_deadline)}
          </p>
          <p className="text-sm text-blue-800 dark:text-blue-300 mt-1">
            Selected: {selectedGameIds.length} / 15 games (minimum 3)
          </p>
        </div>

        <div className="space-y-2 max-h-96 overflow-y-auto">
          {availableGames.map(game => (
            <div
              key={game.id}
              className={`border rounded-lg p-4 cursor-pointer transition-colors ${
                selectedGameIds.includes(game.id)
                  ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                  : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
              }`}
              onClick={() => handleToggleGame(game.id)}
            >
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <p className="font-medium text-gray-900 dark:text-white">
                    {game.home_team} vs {game.away_team}
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {game.league_name} • {formatDate(game.kickoff_time)}
                  </p>
                </div>
                <div className="ml-4">
                  <input
                    type="checkbox"
                    checked={selectedGameIds.includes(game.id)}
                    onChange={() => handleToggleGame(game.id)}
                    className="h-5 w-5 text-primary-600 rounded"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="flex justify-end space-x-3">
          <Button
            variant="secondary"
            onClick={() => {
              setSelectedGameWeek(null);
              setSelectedGameIds([]);
            }}
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleSubmitSelection}
            disabled={submitting || selectedGameIds.length < 3 || selectedGameIds.length > 15}
            loading={submitting}
          >
            {submitting ? 'Saving...' : 'Save Selection'}
          </Button>
        </div>
      </div>
    );
  }

  // Main view showing all game weeks
  return (
    <div className="space-y-6">
      {/* Current Game Week */}
      {gameWeeks.current && (
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Current Game Week</h3>
          <GameWeekCard
            gameWeek={gameWeeks.current.game_week}
            hasSelection={gameWeeks.current.has_selection}
            selectedGames={gameWeeks.current.selected_games}
            isLocked={gameWeeks.current.is_locked}
            isCreator={isCreator}
            onSelect={handleSelectGameWeek}
          />
        </div>
      )}

      {/* Upcoming Game Weeks */}
      {gameWeeks.upcoming && gameWeeks.upcoming.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Upcoming Game Weeks</h3>
          <div className="space-y-3">
            {gameWeeks.upcoming.map(gw => (
              <GameWeekCard
                key={gw.game_week.id}
                gameWeek={gw.game_week}
                hasSelection={gw.has_selection}
                selectedGames={gw.selected_games}
                isLocked={false}
                isCreator={isCreator}
                onSelect={handleSelectGameWeek}
              />
            ))}
          </div>
        </div>
      )}

      {/* Past Game Weeks */}
      {gameWeeks.past && gameWeeks.past.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Past Game Weeks</h3>
          <div className="space-y-3">
            {gameWeeks.past.slice(0, 3).map(gw => (
              <GameWeekCard
                key={gw.game_week.id}
                gameWeek={gw.game_week}
                hasSelection={gw.has_selection}
                selectedGames={gw.selected_games}
                isLocked={gw.is_locked}
                isCreator={false}
                onSelect={null}
                isPast={true}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * GameWeekCard Component
 * Displays a single game week with its selection status
 */
const GameWeekCard = ({ gameWeek, hasSelection, selectedGames, isLocked, isCreator, onSelect, isPast }) => {
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  return (
    <div className={`border rounded-lg p-4 ${isPast ? 'bg-gray-50 dark:bg-gray-800/50' : 'bg-white dark:bg-gray-800'} border-gray-200 dark:border-gray-700`}>
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <div className="flex items-center space-x-3">
            <h4 className="font-semibold text-gray-900 dark:text-white">
              Week {gameWeek.week_number}
            </h4>
            {isLocked && (
              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300">
                🔒 Locked
              </span>
            )}
            {hasSelection && !isLocked && (
              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300">
                ✓ Selected
              </span>
            )}
            {!hasSelection && !isLocked && !isPast && (
              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300">
                ⚠ No Selection
              </span>
            )}
          </div>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            {formatDate(gameWeek.start_date)} - {formatDate(gameWeek.end_date)}
          </p>
          {hasSelection && selectedGames && (
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              {selectedGames.length} games selected
            </p>
          )}
        </div>

        {isCreator && !isLocked && onSelect && (
          <Button
            variant={hasSelection ? 'secondary' : 'primary'}
            size="sm"
            onClick={() => onSelect({ ...gameWeek, selected_games: selectedGames })}
          >
            {hasSelection ? 'Modify' : 'Select Games'}
          </Button>
        )}
      </div>
    </div>
  );
};

export default GameWeekSelector;
