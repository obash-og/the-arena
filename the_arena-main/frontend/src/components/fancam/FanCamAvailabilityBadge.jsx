import { checkGameAvailability } from '../../services/fancamAvailability';

/**
 * FanCamAvailabilityBadge Component
 *
 * Displays the availability status of a game for FanCam uploads and viewing.
 * Shows color-coded badges with availability messages:
 * - Green: Active (window is open)
 * - Blue: Upcoming (window will open soon)
 * - Gray: Closed (window has closed)
 *
 * Requirements: 3.1, 3.2, 3.4
 */
const FanCamAvailabilityBadge = ({ game }) => {
  const availability = checkGameAvailability(game);

  // Provide fallback messages for missing availability data
  if (!availability || availability.status === 'unknown') {
    return (
      <div
        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400"
        role="status"
        aria-label="FanCam availability: Unknown"
      >
        <span aria-hidden="true">?</span>
        <span>Availability Unknown</span>
      </div>
    );
  }

  // Define color-coded styles for each status
  const statusStyles = {
    active: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
    upcoming: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
    closed: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
  };

  const statusIcons = {
    active: '✓',
    upcoming: '⏰',
    closed: '✕'
  };

  const styleClass = statusStyles[availability.status] || statusStyles.closed;
  const icon = statusIcons[availability.status] || '';

  // Provide fallback message if message is missing
  const displayMessage = availability.message || 'Status information unavailable';

  return (
    <div
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium ${styleClass}`}
      role="status"
      aria-label={`FanCam availability: ${displayMessage}`}
    >
      {icon && <span aria-hidden="true">{icon}</span>}
      <span>{displayMessage}</span>
    </div>
  );
};


export default FanCamAvailabilityBadge;
