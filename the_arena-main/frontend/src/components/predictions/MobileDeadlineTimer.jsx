import { useState, useEffect } from 'react';

/**
 * MobileDeadlineTimer Component
 * 
 * Countdown timer with color changes based on urgency
 * Fixed position for visibility on mobile devices
 * 
 * Requirements: 7.10, 8.5, 8.6
 */
const MobileDeadlineTimer = ({ deadline, className = '' }) => {
  const [timeRemaining, setTimeRemaining] = useState(null);
  const [urgencyLevel, setUrgencyLevel] = useState('normal'); // normal, warning, urgent, expired

  useEffect(() => {
    if (!deadline) return;

    const updateCountdown = () => {
      const deadlineDate = new Date(deadline);
      const now = new Date();
      const diff = deadlineDate - now;

      if (diff <= 0) {
        setTimeRemaining({ expired: true });
        setUrgencyLevel('expired');
        return;
      }

      const totalHours = diff / (1000 * 60 * 60);
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      setTimeRemaining({ days, hours, minutes, seconds, totalHours });

      // Set urgency level based on time remaining
      if (totalHours <= 2) {
        setUrgencyLevel('urgent'); // Red - less than 2 hours
      } else if (totalHours <= 24) {
        setUrgencyLevel('warning'); // Orange - less than 24 hours
      } else {
        setUrgencyLevel('normal'); // Green - more than 24 hours
      }
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);

    return () => clearInterval(interval);
  }, [deadline]);

  if (!deadline || !timeRemaining) {
    return null;
  }

  // Get urgency-based styling
  const getUrgencyStyles = () => {
    switch (urgencyLevel) {
      case 'expired':
        return {
          bg: 'bg-gray-100 dark:bg-gray-700',
          text: 'text-gray-700 dark:text-gray-300',
          icon: 'text-gray-500 dark:text-gray-400',
          border: 'border-gray-300 dark:border-gray-600',
        };
      case 'urgent':
        return {
          bg: 'bg-red-50 dark:bg-red-900/20',
          text: 'text-red-700 dark:text-red-300',
          icon: 'text-red-600 dark:text-red-400',
          border: 'border-red-300 dark:border-red-700',
          pulse: true,
        };
      case 'warning':
        return {
          bg: 'bg-orange-50 dark:bg-orange-900/20',
          text: 'text-orange-700 dark:text-orange-300',
          icon: 'text-orange-600 dark:text-orange-400',
          border: 'border-orange-300 dark:border-orange-700',
        };
      default:
        return {
          bg: 'bg-green-50 dark:bg-green-900/20',
          text: 'text-green-700 dark:text-green-300',
          icon: 'text-green-600 dark:text-green-400',
          border: 'border-green-300 dark:border-green-700',
        };
    }
  };

  const styles = getUrgencyStyles();

  // Format time display
  const formatTimeDisplay = () => {
    if (timeRemaining.expired) {
      return 'Deadline Passed';
    }

    const { days, hours, minutes, seconds } = timeRemaining;

    if (days > 0) {
      return `${days}d ${hours}h ${minutes}m`;
    } else if (hours > 0) {
      return `${hours}h ${minutes}m ${seconds}s`;
    } else {
      return `${minutes}m ${seconds}s`;
    }
  };

  // Get urgency message
  const getUrgencyMessage = () => {
    if (timeRemaining.expired) {
      return 'Predictions are closed';
    }

    if (urgencyLevel === 'urgent') {
      return 'Hurry! Deadline approaching';
    } else if (urgencyLevel === 'warning') {
      return 'Submit your predictions soon';
    } else {
      return 'Time remaining to submit';
    }
  };

  return (
    <div className={`
      fixed left-0 right-0 z-30
      ${styles.bg} ${styles.text}
      border-b ${styles.border}
      ${styles.pulse ? 'animate-pulse' : ''}
      ${className}
    `}
    style={{ top: 'calc(4rem + 60px)' }}>
      <div className="px-4 py-2">
        <div className="flex items-center justify-between">
          {/* Icon and Message */}
          <div className="flex items-center gap-2">
            <svg 
              className={`w-4 h-4 ${styles.icon} flex-shrink-0`} 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                strokeWidth={2} 
                d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" 
              />
            </svg>
            <span className="text-xs font-medium">
              {getUrgencyMessage()}
            </span>
          </div>

          {/* Countdown Display */}
          <div className={`
            text-sm font-bold tabular-nums
            ${styles.pulse ? 'animate-pulse' : ''}
          `}>
            {formatTimeDisplay()}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MobileDeadlineTimer;
