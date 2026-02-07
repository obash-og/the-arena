import { FiX, FiCheck, FiAlertCircle, FiClock } from '../shared/Icons';

/**
 * PublishConfirmationModal component
 * Shows validation results and calculated deadline before publishing
 * Provides confirm/cancel actions
 */
const PublishConfirmationModal = ({
  gameWeek,
  games = [],
  onConfirm,
  onCancel,
  loading = false,
}) => {
  // Calculate validation status
  const totalGames = games.length;
  const hasExactly15Games = totalGames === 15;

  // Count games per league
  const gamesByLeague = games.reduce((acc, game) => {
    const leagueCode = game.league?.code || 'unknown';
    acc[leagueCode] = (acc[leagueCode] || 0) + 1;
    return acc;
  }, {});

  const requiredLeagues = ['EPL', 'LAL', 'SA', 'BL', 'L1'];
  const has3PerLeague = requiredLeagues.every(
    (league) => gamesByLeague[league] === 3
  );

  // Check 48-hour rule
  const now = new Date();
  const earliestKickoff = games.length > 0
    ? new Date(Math.min(...games.map((g) => new Date(g.kickoff_time))))
    : null;
  const hoursUntilKickoff = earliestKickoff
    ? (earliestKickoff - now) / (1000 * 60 * 60)
    : 0;
  const meets48HourRule = hoursUntilKickoff >= 48;

  // Calculate deadline (48 hours before earliest kickoff)
  const deadline = earliestKickoff
    ? new Date(earliestKickoff.getTime() - 48 * 60 * 60 * 1000)
    : null;

  // All games have valid data
  const allGamesValid = games.every(
    (game) =>
      game.home_team &&
      game.away_team &&
      game.kickoff_time &&
      game.venue &&
      game.league
  );

  // Overall validation
  const isValid =
    hasExactly15Games && has3PerLeague && meets48HourRule && allGamesValid;

  const ValidationItem = ({ label, isValid, icon: Icon }) => (
    <div className="flex items-center space-x-3">
      <div
        className={`w-6 h-6 rounded-full flex items-center justify-center ${
          isValid
            ? 'bg-green-100 dark:bg-green-900'
            : 'bg-red-100 dark:bg-red-900'
        }`}
      >
        {isValid ? (
          <FiCheck className="w-4 h-4 text-green-600 dark:text-green-400" />
        ) : (
          <Icon className="w-4 h-4 text-red-600 dark:text-red-400" />
        )}
      </div>
      <span
        className={`text-sm ${
          isValid
            ? 'text-gray-900 dark:text-white'
            : 'text-red-600 dark:text-red-400'
        }`}
      >
        {label}
      </span>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
        <div
          className="fixed inset-0 transition-opacity bg-gray-500 bg-opacity-75 dark:bg-gray-900 dark:bg-opacity-75"
          onClick={onCancel}
        />

        <div className="inline-block align-bottom bg-white dark:bg-gray-800 rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
          <div className="bg-white dark:bg-gray-800 px-6 pt-6 pb-4">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                Publish Game Week {gameWeek?.week_number}
              </h3>
              <button
                onClick={onCancel}
                className="text-gray-400 hover:text-gray-500 dark:hover:text-gray-300"
              >
                <FiX className="w-6 h-6" />
              </button>
            </div>

            {/* Validation Status */}
            <div className="mb-6">
              <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
                Validation Status
              </h4>
              <div className="space-y-3 bg-gray-50 dark:bg-gray-900 rounded-lg p-4">
                <ValidationItem
                  label={`${totalGames} of 15 games added`}
                  isValid={hasExactly15Games}
                  icon={FiAlertCircle}
                />
                <ValidationItem
                  label="3 games per league"
                  isValid={has3PerLeague}
                  icon={FiAlertCircle}
                />
                <ValidationItem
                  label="48-hour rule met"
                  isValid={meets48HourRule}
                  icon={FiClock}
                />
                <ValidationItem
                  label="All games have complete information"
                  isValid={allGamesValid}
                  icon={FiAlertCircle}
                />
              </div>
            </div>

            {/* Deadline Information */}
            {isValid && deadline && (
              <div className="mb-6">
                <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
                  Prediction Deadline
                </h4>
                <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
                  <div className="flex items-start space-x-3">
                    <FiClock className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-blue-900 dark:text-blue-300">
                        {deadline.toLocaleString('en-US', {
                          weekday: 'long',
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                      <p className="text-xs text-blue-700 dark:text-blue-400 mt-1">
                        Users must submit predictions before this time
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Game Week Summary */}
            <div className="mb-6">
              <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
                Game Week Summary
              </h4>
              <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-400">
                    Week Number:
                  </span>
                  <span className="font-medium text-gray-900 dark:text-white">
                    {gameWeek?.week_number}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-400">
                    Season:
                  </span>
                  <span className="font-medium text-gray-900 dark:text-white">
                    {gameWeek?.season}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-400">
                    Total Games:
                  </span>
                  <span className="font-medium text-gray-900 dark:text-white">
                    {totalGames}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-400">
                    Earliest Kickoff:
                  </span>
                  <span className="font-medium text-gray-900 dark:text-white">
                    {earliestKickoff
                      ? earliestKickoff.toLocaleDateString()
                      : '-'}
                  </span>
                </div>
              </div>
            </div>

            {/* Warning or Confirmation Message */}
            {!isValid ? (
              <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 rounded-lg flex items-start space-x-3">
                <FiAlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-red-800 dark:text-red-300">
                    Cannot publish yet
                  </p>
                  <p className="text-sm text-red-700 dark:text-red-400 mt-1">
                    Please address all validation issues before publishing.
                  </p>
                </div>
              </div>
            ) : (
              <div className="mb-6 p-4 bg-green-50 dark:bg-green-900/20 rounded-lg flex items-start space-x-3">
                <FiCheck className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-green-800 dark:text-green-300">
                    Ready to publish
                  </p>
                  <p className="text-sm text-green-700 dark:text-green-400 mt-1">
                    Once published, users will be able to submit predictions.
                    You won't be able to add, remove, or modify games after
                    publishing.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="bg-gray-50 dark:bg-gray-900 px-6 py-4 flex justify-end space-x-3">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-600"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={!isValid || loading}
              className="px-4 py-2 text-sm font-medium text-white bg-primary-600 border border-transparent rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Publishing...' : 'Publish Game Week'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PublishConfirmationModal;
