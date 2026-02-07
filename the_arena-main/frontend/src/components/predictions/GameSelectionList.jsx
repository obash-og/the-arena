import { useMemo } from 'react';

/**
 * GameSelectionList Component
 * 
 * Displays a list of available games from the current GameWeek with checkboxes
 * for selection. Enforces minimum (3) and maximum (15) game selection limits.
 * 
 * @param {Array} availableGames - List of games from current GameWeek
 * @param {Array} selectedGames - Array of selected game IDs
 * @param {Function} onGameToggle - Callback when a game is selected/deselected
 * @param {number} minGames - Minimum number of games required (default: 3)
 * @param {number} maxGames - Maximum number of games allowed (default: 15)
 */
const GameSelectionList = ({
  availableGames = [],
  selectedGames = [],
  onGameToggle,
  minGames = 3,
  maxGames = 15,
}) => {
  const selectedCount = selectedGames.length;
  const isMinReached = selectedCount >= minGames;
  const isMaxReached = selectedCount >= maxGames;

  // Group games by league
  const groupedGames = useMemo(() => {
    return availableGames.reduce((acc, game) => {
      const leagueCode = game.league?.code || game.league;
      if (!acc[leagueCode]) {
        acc[leagueCode] = [];
      }
      acc[leagueCode].push(game);
      return acc;
    }, {});
  }, [availableGames]);

  const leagueNames = {
    'EPL': 'English Premier League',
    'LAL': 'La Liga',
    'SA': 'Serie A',
    'BL': 'Bundesliga',
    'L1': 'Ligue 1',
  };

  const leagueOrder = ['EPL', 'LAL', 'SA', 'BL', 'L1'];

  const formatDateTime = (dateString) => {
    const date = new Date(dateString);
    return {
      date: date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
      time: date.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }),
    };
  };

  const handleGameToggle = (gameId) => {
    if (onGameToggle) {
      onGameToggle(gameId);
    }
  };

  const isGameSelected = (gameId) => {
    return selectedGames.includes(gameId);
  };

  const isGameDisabled = (gameId) => {
    // Disable unselected games when max is reached
    return isMaxReached && !isGameSelected(gameId);
  };

  // Validation message
  const getValidationMessage = () => {
    if (selectedCount === 0) {
      return {
        type: 'info',
        message: `Select at least ${minGames} games to create your mini-league`,
      };
    }
    if (selectedCount < minGames) {
      const remaining = minGames - selectedCount;
      return {
        type: 'warning',
        message: `Select ${remaining} more ${remaining === 1 ? 'game' : 'games'} (minimum ${minGames} required)`,
      };
    }
    if (selectedCount === maxGames) {
      return {
        type: 'info',
        message: `Maximum ${maxGames} games selected`,
      };
    }
    return {
      type: 'success',
      message: `${selectedCount} ${selectedCount === 1 ? 'game' : 'games'} selected`,
    };
  };

  const validation = getValidationMessage();

  if (availableGames.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500 dark:text-gray-400">
        <p>No games available for selection</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Selection Counter and Validation Message */}
      <div 
        className="sticky top-0 z-10 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4 shadow-sm"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        <div className="flex items-center justify-between mb-2">
          <span 
            id="game-selection-label"
            className="text-sm font-medium text-gray-700 dark:text-gray-300"
          >
            Selected Games
          </span>
          <span 
            className="text-lg font-bold text-gray-900 dark:text-white"
            aria-label={`${selectedCount} of ${maxGames} games selected`}
          >
            {selectedCount} / {maxGames}
          </span>
        </div>
        
        {/* Progress Bar */}
        <div 
          className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 mb-3"
          role="progressbar"
          aria-valuenow={selectedCount}
          aria-valuemin={0}
          aria-valuemax={maxGames}
          aria-label="Game selection progress"
        >
          <div
            className={`h-2 rounded-full transition-all duration-300 ${
              isMinReached
                ? 'bg-green-600'
                : 'bg-blue-600'
            }`}
            style={{ width: `${(selectedCount / maxGames) * 100}%` }}
          />
        </div>

        {/* Validation Message */}
        <div
          className={`text-sm p-2 rounded ${
            validation.type === 'success'
              ? 'bg-green-50 dark:bg-green-900/20 text-green-800 dark:text-green-300'
              : validation.type === 'warning'
              ? 'bg-yellow-50 dark:bg-yellow-900/20 text-yellow-800 dark:text-yellow-300'
              : 'bg-blue-50 dark:bg-blue-900/20 text-blue-800 dark:text-blue-300'
          }`}
          role="alert"
        >
          {validation.message}
        </div>
      </div>

      {/* Games List Grouped by League */}
      <div className="space-y-6">
        {leagueOrder.map((leagueCode) => {
          const leagueGames = groupedGames[leagueCode];

          if (!leagueGames || leagueGames.length === 0) {
            return null;
          }

          return (
            <fieldset
              key={leagueCode}
              className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4"
            >
              <legend className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                <span className="w-1 h-6 bg-blue-600 rounded mr-3" aria-hidden="true"></span>
                {leagueNames[leagueCode] || leagueCode}
                <span className="ml-2 text-sm font-normal text-gray-500 dark:text-gray-400">
                  ({leagueGames.length} {leagueGames.length === 1 ? 'game' : 'games'})
                </span>
              </legend>

              <div className="space-y-3" role="group" aria-labelledby={`${leagueCode}-games`}>
                {leagueGames.map((game) => {
                  const selected = isGameSelected(game.id);
                  const disabled = isGameDisabled(game.id);
                  const { date, time } = formatDateTime(game.kickoff_time);

                  return (
                    <label
                      key={game.id}
                      className={`flex items-start gap-4 p-4 rounded-lg border-2 transition-all min-h-[88px] ${
                        selected
                          ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-500 dark:border-blue-600 cursor-pointer'
                          : disabled
                          ? 'bg-gray-100 dark:bg-gray-800/50 border-gray-200 dark:border-gray-700 opacity-50 cursor-not-allowed'
                          : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:border-blue-300 dark:hover:border-blue-700 cursor-pointer'
                      }`}
                    >
                      {/* Checkbox */}
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={() => handleGameToggle(game.id)}
                        disabled={disabled}
                        className="mt-1 h-5 w-5 min-w-[20px] min-h-[20px] rounded border-gray-300 text-blue-600 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed"
                        aria-label={`Select game: ${game.home_team} vs ${game.away_team} on ${date} at ${time}`}
                        aria-describedby={disabled ? 'max-games-reached' : undefined}
                      />

                      {/* Game Details */}
                      <div className="flex-1 min-w-0">
                        {/* Teams */}
                        <div className="space-y-1 mb-2">
                          <div className="font-medium text-gray-900 dark:text-white">
                            {game.home_team}
                          </div>
                          <div className="font-medium text-gray-900 dark:text-white">
                            {game.away_team}
                          </div>
                        </div>

                        {/* Date, Time, and Venue */}
                        <div className="text-xs text-gray-500 dark:text-gray-400 space-y-1">
                          <div className="flex items-center gap-2">
                            <svg
                              className="w-4 h-4"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                              />
                            </svg>
                            <span>{date} at {time}</span>
                          </div>
                          {game.venue && (
                            <div className="flex items-center gap-2">
                              <svg
                                className="w-4 h-4"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                                />
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                                />
                              </svg>
                              <span>{game.venue}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Selected Badge */}
                      {selected && (
                        <div className="flex-shrink-0">
                          <div className="bg-blue-600 text-white rounded-full p-1">
                            <svg
                              className="w-4 h-4"
                              fill="currentColor"
                              viewBox="0 0 20 20"
                            >
                              <path
                                fillRule="evenodd"
                                d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                                clipRule="evenodd"
                              />
                            </svg>
                          </div>
                        </div>
                      )}
                    </label>
                  );
                })}
              </div>
            </fieldset>
          );
        })}
      </div>

      {/* Helper Text */}
      <div 
        id="max-games-reached"
        className="text-sm text-gray-500 dark:text-gray-400 text-center p-4 bg-gray-50 dark:bg-gray-900/50 rounded-lg"
        role="status"
      >
        <p>
          Select between {minGames} and {maxGames} games for your mini-league.
          {isMaxReached && ' You have reached the maximum selection.'}
        </p>
      </div>
    </div>
  );
};

export default GameSelectionList;
