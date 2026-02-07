import { useState, useEffect } from 'react';

const DeadlineCountdown = ({ deadline, gameWeekNumber, onDeadlinePassed }) => {
  const [timeRemaining, setTimeRemaining] = useState(null);
  const [urgencyLevel, setUrgencyLevel] = useState('normal'); // normal, warning, urgent, expired

  useEffect(() => {
    if (!deadline) return;

    const calculateTimeRemaining = () => {
      const now = new Date();
      const deadlineDate = new Date(deadline);
      const diff = deadlineDate - now;

      if (diff <= 0) {
        setTimeRemaining(null);
        setUrgencyLevel('expired');
        if (onDeadlinePassed) {
          onDeadlinePassed();
        }
        return;
      }

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      setTimeRemaining({ days, hours, minutes, seconds, total: diff });

      // Set urgency level based on time remaining
      const hoursRemaining = diff / (1000 * 60 * 60);
      if (hoursRemaining <= 2) {
        setUrgencyLevel('urgent');
      } else if (hoursRemaining <= 24) {
        setUrgencyLevel('warning');
      } else {
        setUrgencyLevel('normal');
      }
    };

    // Calculate immediately
    calculateTimeRemaining();

    // Update every second
    const interval = setInterval(calculateTimeRemaining, 1000);

    return () => clearInterval(interval);
  }, [deadline, onDeadlinePassed]);

  if (!deadline) return null;

  const getUrgencyStyles = () => {
    switch (urgencyLevel) {
      case 'urgent':
        return {
          container: 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800',
          text: 'text-red-700 dark:text-red-300',
          icon: 'text-red-600 dark:text-red-400',
          pulse: 'animate-pulse',
        };
      case 'warning':
        return {
          container: 'bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-800',
          text: 'text-orange-700 dark:text-orange-300',
          icon: 'text-orange-600 dark:text-orange-400',
          pulse: '',
        };
      case 'expired':
        return {
          container: 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700',
          text: 'text-gray-700 dark:text-gray-300',
          icon: 'text-gray-600 dark:text-gray-400',
          pulse: '',
        };
      default:
        return {
          container: 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800',
          text: 'text-blue-700 dark:text-blue-300',
          icon: 'text-blue-600 dark:text-blue-400',
          pulse: '',
        };
    }
  };

  const styles = getUrgencyStyles();

  const formatTimeUnit = (value, label) => {
    return (
      <div className="flex flex-col items-center">
        <span className={`text-2xl font-bold ${styles.text}`}>
          {String(value).padStart(2, '0')}
        </span>
        <span className="text-xs text-gray-500 dark:text-gray-400 uppercase">
          {label}
        </span>
      </div>
    );
  };

  if (urgencyLevel === 'expired') {
    return (
      <div className={`rounded-lg border p-4 ${styles.container}`}>
        <div className="flex items-center gap-3">
          <div className={`flex-shrink-0 ${styles.icon}`}>
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
          <div className="flex-1">
            <p className={`text-sm font-semibold ${styles.text}`}>
              Deadline Passed
            </p>
            <p className="text-xs text-gray-600 dark:text-gray-400">
              Game Week {gameWeekNumber} predictions are closed
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`rounded-lg border p-4 ${styles.container} ${styles.pulse}`}>
      {/* Header */}
      <div className="flex items-center gap-2 mb-3">
        <div className={styles.icon}>
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        </div>
        <div className="flex-1">
          <p className={`text-sm font-semibold ${styles.text}`}>
            {urgencyLevel === 'urgent' ? '⚠️ Urgent: ' : ''}
            Prediction Deadline
          </p>
          <p className="text-xs text-gray-600 dark:text-gray-400">
            Game Week {gameWeekNumber}
          </p>
        </div>
      </div>

      {/* Countdown Timer */}
      {timeRemaining && (
        <div className="grid grid-cols-4 gap-2">
          {timeRemaining.days > 0 && formatTimeUnit(timeRemaining.days, 'Days')}
          {formatTimeUnit(timeRemaining.hours, 'Hours')}
          {formatTimeUnit(timeRemaining.minutes, 'Mins')}
          {urgencyLevel === 'urgent' && formatTimeUnit(timeRemaining.seconds, 'Secs')}
        </div>
      )}

      {/* Urgency Message */}
      {urgencyLevel === 'urgent' && (
        <div className="mt-3 pt-3 border-t border-red-200 dark:border-red-800">
          <p className="text-xs font-medium text-red-700 dark:text-red-300 text-center">
            🚨 Less than 2 hours remaining! Submit your predictions now!
          </p>
        </div>
      )}

      {urgencyLevel === 'warning' && (
        <div className="mt-3 pt-3 border-t border-orange-200 dark:border-orange-800">
          <p className="text-xs font-medium text-orange-700 dark:text-orange-300 text-center">
            ⏰ Less than 24 hours remaining
          </p>
        </div>
      )}

      {/* Deadline Date */}
      <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
        <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
          Closes: {new Date(deadline).toLocaleString('en-US', {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
            hour12: true,
          })}
        </p>
      </div>
    </div>
  );
};

export default DeadlineCountdown;
