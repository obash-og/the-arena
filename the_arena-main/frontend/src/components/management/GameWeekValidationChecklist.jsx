import { FiCheck, FiX, FiAlertCircle } from '../shared/Icons';

/**
 * GameWeekValidationChecklist component
 * Displays validation requirements for game week publication
 * Shows real-time validation status with visual indicators
 */
const GameWeekValidationChecklist = ({ gameWeek, games = [] }) => {
  // Calculate validation status
  const totalGames = games.length;
  const selectedGames = games.filter(g => g.is_selected_for_prediction);
  const selectedCount = selectedGames.length;
  const hasExactly15Selected = selectedCount === 15;

  // Count selected games per league
  const selectedGamesByLeague = selectedGames.reduce((acc, game) => {
    const leagueCode = game.league?.code || 'unknown';
    acc[leagueCode] = (acc[leagueCode] || 0) + 1;
    return acc;
  }, {});

  const requiredLeagues = ['EPL', 'LAL', 'SA', 'BL', 'L1'];
  const has3PerLeague = requiredLeagues.every(
    (league) => selectedGamesByLeague[league] === 3
  );

  // Check 48-hour rule (earliest kickoff of SELECTED games must be at least 48 hours after now)
  const now = new Date();
  const earliestKickoff = selectedGames.length > 0
    ? new Date(Math.min(...selectedGames.map((g) => new Date(g.kickoff_time))))
    : null;
  const hoursUntilKickoff = earliestKickoff
    ? (earliestKickoff - now) / (1000 * 60 * 60)
    : 0;
  const meets48HourRule = hoursUntilKickoff >= 48;

  // All selected games have valid data
  const allGamesValid = selectedGames.every(
    (game) =>
      game.home_team &&
      game.away_team &&
      game.kickoff_time &&
      game.venue &&
      game.league
  );

  // Overall validation
  const isValid =
    hasExactly15Selected && has3PerLeague && meets48HourRule && allGamesValid;

  const ValidationItem = ({ label, isValid, details }) => (
    <div className="flex items-start space-x-3 py-3">
      <div className="flex-shrink-0 mt-0.5">
        {isValid ? (
          <div className="w-6 h-6 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center">
            <FiCheck className="w-4 h-4 text-green-600 dark:text-green-400" />
          </div>
        ) : (
          <div className="w-6 h-6 rounded-full bg-red-100 dark:bg-red-900 flex items-center justify-center">
            <FiX className="w-4 h-4 text-red-600 dark:text-red-400" />
          </div>
        )}
      </div>
      <div className="flex-1">
        <p
          className={`text-sm font-medium ${
            isValid
              ? 'text-gray-900 dark:text-white'
              : 'text-red-600 dark:text-red-400'
          }`}
        >
          {label}
        </p>
        {details && (
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            {details}
          </p>
        )}
      </div>
    </div>
  );

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
          Publication Validation
        </h3>
        {isValid ? (
          <span className="px-3 py-1 text-sm font-medium rounded-full bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300">
            Ready to Publish
          </span>
        ) : (
          <span className="px-3 py-1 text-sm font-medium rounded-full bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300">
            Not Ready
          </span>
        )}
      </div>

      <div className="space-y-1 divide-y divide-gray-200 dark:divide-gray-700">
        <ValidationItem
          label="Exactly 15 games selected for predictions"
          isValid={hasExactly15Selected}
          details={`Selected: ${selectedCount}/15 (${totalGames} total games added)`}
        />

        <ValidationItem
          label="3 selected games per league (EPL, La Liga, Serie A, Bundesliga, Ligue 1)"
          isValid={has3PerLeague}
          details={
            has3PerLeague
              ? 'All leagues have 3 selected games'
              : `Selected distribution: ${requiredLeagues
                  .map((l) => `${l}: ${selectedGamesByLeague[l] || 0}`)
                  .join(', ')}`
          }
        />

        <ValidationItem
          label="48-hour rule (earliest kickoff at least 48 hours away)"
          isValid={meets48HourRule}
          details={
            earliestKickoff
              ? `Earliest kickoff: ${earliestKickoff.toLocaleString()} (${Math.round(
                  hoursUntilKickoff
                )} hours away)`
              : 'No games added yet'
          }
        />

        <ValidationItem
          label="All selected games have complete information"
          isValid={allGamesValid}
          details={
            allGamesValid
              ? 'All selected games have teams, kickoff time, venue, and league'
              : 'Some selected games are missing required information'
          }
        />
      </div>

      {!isValid && (
        <div className="mt-4 p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg flex items-start space-x-3">
          <FiAlertCircle className="w-5 h-5 text-yellow-600 dark:text-yellow-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-yellow-800 dark:text-yellow-300">
              Cannot publish yet
            </p>
            <p className="text-sm text-yellow-700 dark:text-yellow-400 mt-1">
              Please address the validation issues above before publishing this
              game week.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default GameWeekValidationChecklist;
