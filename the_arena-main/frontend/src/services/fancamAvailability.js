/**
 * FanCam Availability Service
 * 
 * Handles availability logic for FanCam feature based on game time windows.
 * Provides functions to check game availability, filter available games,
 * format availability messages, and calculate countdown timers.
 */

/**
 * Check if a game is available for FanCam uploads and viewing
 * @param {Object} game - Game object with fancam_availability data
 * @returns {Object} Availability status with available flag and message
 */
export const checkGameAvailability = (game) => {
  if (!game?.fancam_availability) {
    return { 
      available: false, 
      status: 'unknown',
      message: 'Availability unknown' 
    };
  }
  return game.fancam_availability;
};

/**
 * Filter a list of games to return only those available for FanCam
 * @param {Array} games - Array of game objects
 * @returns {Array} Filtered array of available games
 */
export const getAvailableGames = (games) => {
  if (!Array.isArray(games)) {
    return [];
  }
  
  return games.filter(game => {
    const availability = checkGameAvailability(game);
    return availability.available === true;
  });
};

/**
 * Format the availability message for display
 * @param {Object} availability - Availability object from game data
 * @returns {string} Formatted availability message
 */
export const formatAvailabilityMessage = (availability) => {
  if (!availability) {
    return '';
  }
  
  return availability.message || '';
};

/**
 * Calculate time remaining until the availability window opens
 * @param {string|Date} windowStart - Window start time (ISO string or Date object)
 * @returns {string|null} Formatted time string (e.g., "2 days", "5h 30m") or null if window has started
 */
export const getTimeUntilWindow = (windowStart) => {
  if (!windowStart) {
    return null;
  }
  
  const now = new Date();
  const start = new Date(windowStart);
  const diff = start - now;
  
  // Window has already started or passed
  if (diff <= 0) {
    return null;
  }
  
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  
  // More than 24 hours away - show in days
  if (hours >= 24) {
    const days = Math.floor(hours / 24);
    return `${days} day${days > 1 ? 's' : ''}`;
  }
  
  // Less than 24 hours - show hours and minutes
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  
  // Less than 1 hour - show minutes only
  return `${minutes}m`;
};

/**
 * Get a user-friendly status label for the availability status
 * @param {string} status - Status from availability object ('active', 'upcoming', 'closed', 'unknown')
 * @returns {string} User-friendly status label
 */
export const getStatusLabel = (status) => {
  const labels = {
    active: 'Open Now',
    upcoming: 'Opens Soon',
    closed: 'Closed',
    unknown: 'Unknown'
  };
  
  return labels[status] || 'Unknown';
};

/**
 * Check if a game's availability window is currently active
 * @param {Object} game - Game object with fancam_availability data
 * @returns {boolean} True if window is active, false otherwise
 */
export const isWindowActive = (game) => {
  const availability = checkGameAvailability(game);
  return availability.status === 'active';
};

/**
 * Check if a game's availability window is upcoming (not yet open)
 * @param {Object} game - Game object with fancam_availability data
 * @returns {boolean} True if window is upcoming, false otherwise
 */
export const isWindowUpcoming = (game) => {
  const availability = checkGameAvailability(game);
  return availability.status === 'upcoming';
};

/**
 * Check if a game's availability window has closed
 * @param {Object} game - Game object with fancam_availability data
 * @returns {boolean} True if window is closed, false otherwise
 */
export const isWindowClosed = (game) => {
  const availability = checkGameAvailability(game);
  return availability.status === 'closed';
};
