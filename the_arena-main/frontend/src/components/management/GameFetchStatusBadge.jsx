import { FiClock, FiCheck, FiX, FiAlertCircle, FiEdit } from '../shared/Icons';

/**
 * GameFetchStatusBadge component
 * Displays fetch status for game results with color-coded indicators
 * Shows error messages if fetch failed
 */
const GameFetchStatusBadge = ({ game, fetchStatus, showDetails = false }) => {
  // Determine status from game or fetchStatus prop
  const status = fetchStatus?.status || (game?.is_completed ? 'success' : 'pending');
  const errorMessage = fetchStatus?.error_message;
  const attempts = fetchStatus?.attempts || 0;
  const lastAttempt = fetchStatus?.last_attempt_at;

  const getStatusConfig = () => {
    switch (status) {
      case 'pending':
        return {
          icon: FiClock,
          label: 'Pending',
          color: 'gray',
          bgClass: 'bg-gray-100 dark:bg-gray-700',
          textClass: 'text-gray-700 dark:text-gray-300',
          iconClass: 'text-gray-500 dark:text-gray-400',
        };
      case 'fetching':
        return {
          icon: FiClock,
          label: 'Fetching',
          color: 'blue',
          bgClass: 'bg-blue-100 dark:bg-blue-900/20',
          textClass: 'text-blue-700 dark:text-blue-300',
          iconClass: 'text-blue-600 dark:text-blue-400',
          animate: true,
        };
      case 'success':
        return {
          icon: FiCheck,
          label: 'Fetched',
          color: 'green',
          bgClass: 'bg-green-100 dark:bg-green-900/20',
          textClass: 'text-green-700 dark:text-green-300',
          iconClass: 'text-green-600 dark:text-green-400',
        };
      case 'failed':
        return {
          icon: FiX,
          label: 'Failed',
          color: 'red',
          bgClass: 'bg-red-100 dark:bg-red-900/20',
          textClass: 'text-red-700 dark:text-red-300',
          iconClass: 'text-red-600 dark:text-red-400',
        };
      case 'manual':
        return {
          icon: FiEdit,
          label: 'Manual',
          color: 'purple',
          bgClass: 'bg-purple-100 dark:bg-purple-900/20',
          textClass: 'text-purple-700 dark:text-purple-300',
          iconClass: 'text-purple-600 dark:text-purple-400',
        };
      default:
        return {
          icon: FiAlertCircle,
          label: 'Unknown',
          color: 'gray',
          bgClass: 'bg-gray-100 dark:bg-gray-700',
          textClass: 'text-gray-700 dark:text-gray-300',
          iconClass: 'text-gray-500 dark:text-gray-400',
        };
    }
  };

  const config = getStatusConfig();
  const Icon = config.icon;

  if (!showDetails) {
    // Compact badge view
    return (
      <span
        className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${config.bgClass} ${config.textClass}`}
        title={errorMessage || config.label}
      >
        <Icon
          className={`w-3.5 h-3.5 mr-1 ${config.iconClass} ${
            config.animate ? 'animate-spin' : ''
          }`}
        />
        {config.label}
      </span>
    );
  }

  // Detailed view with error message and attempts
  return (
    <div className={`rounded-lg p-3 ${config.bgClass}`}>
      <div className="flex items-start space-x-2">
        <Icon
          className={`w-5 h-5 flex-shrink-0 mt-0.5 ${config.iconClass} ${
            config.animate ? 'animate-spin' : ''
          }`}
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between">
            <p className={`text-sm font-medium ${config.textClass}`}>
              {config.label}
            </p>
            {attempts > 0 && (
              <span className={`text-xs ${config.textClass} opacity-75`}>
                {attempts} attempt{attempts !== 1 ? 's' : ''}
              </span>
            )}
          </div>

          {errorMessage && (
            <p className={`text-xs mt-1 ${config.textClass} opacity-90`}>
              {errorMessage}
            </p>
          )}

          {lastAttempt && (
            <p className={`text-xs mt-1 ${config.textClass} opacity-75`}>
              Last attempt: {new Date(lastAttempt).toLocaleString()}
            </p>
          )}

          {status === 'pending' && game?.kickoff_time && (
            <p className={`text-xs mt-1 ${config.textClass} opacity-75`}>
              Will fetch after{' '}
              {new Date(
                new Date(game.kickoff_time).getTime() + 2 * 60 * 60 * 1000
              ).toLocaleString()}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default GameFetchStatusBadge;
