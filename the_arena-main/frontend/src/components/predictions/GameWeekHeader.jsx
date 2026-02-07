import { useState, useEffect } from 'react';

const GameWeekHeader = ({ gameWeek }) => {
  const [timeRemaining, setTimeRemaining] = useState('');

  useEffect(() => {
    if (!gameWeek?.prediction_deadline) return;

    const updateCountdown = () => {
      const deadline = new Date(gameWeek.prediction_deadline);
      const now = new Date();
      const diff = deadline - now;

      if (diff <= 0) {
        setTimeRemaining('Deadline passed');
        return;
      }

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      if (days > 0) {
        setTimeRemaining(`${days}d ${hours}h ${minutes}m`);
      } else if (hours > 0) {
        setTimeRemaining(`${hours}h ${minutes}m ${seconds}s`);
      } else {
        setTimeRemaining(`${minutes}m ${seconds}s`);
      }
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);

    return () => clearInterval(interval);
  }, [gameWeek?.prediction_deadline]);

  if (!gameWeek) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
        <div className="text-center text-gray-500 dark:text-gray-400">
          No active game week
        </div>
      </div>
    );
  }

  const isDeadlinePassed = new Date(gameWeek.prediction_deadline) < new Date();

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            Game Week {gameWeek.week_number}
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Season {gameWeek.season}
          </p>
        </div>

        <div className="mt-4 md:mt-0">
          <div className="text-right">
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
              Prediction Deadline
            </p>
            <p className={`text-lg font-semibold ${
              isDeadlinePassed 
                ? 'text-red-600 dark:text-red-400' 
                : 'text-green-600 dark:text-green-400'
            }`}>
              {timeRemaining}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
              {new Date(gameWeek.prediction_deadline).toLocaleString()}
            </p>
          </div>
        </div>
      </div>

      {gameWeek.is_completed && (
        <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
          <p className="text-sm text-blue-800 dark:text-blue-300">
            This game week has been completed. Check your results!
          </p>
        </div>
      )}

      {isDeadlinePassed && !gameWeek.is_completed && (
        <div className="mt-4 p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
          <p className="text-sm text-yellow-800 dark:text-yellow-300">
            Prediction deadline has passed. Waiting for match results...
          </p>
        </div>
      )}
    </div>
  );
};

export default GameWeekHeader;
