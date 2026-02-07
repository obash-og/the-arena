const GameCard = ({ game, prediction, onPredictionChange, disabled }) => {
  const predictionOptions = [
    { value: '1', label: 'Home Win', shortLabel: '1' },
    { value: 'X', label: 'Draw', shortLabel: 'X' },
    { value: '2', label: 'Away Win', shortLabel: '2' },
  ];

  const formatDateTime = (dateString) => {
    const date = new Date(dateString);
    return {
      date: date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric',
        year: 'numeric'
      }),
      time: date.toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: true
      }),
    };
  };

  const { date, time } = formatDateTime(game.kickoff_time);

  const handlePredictionClick = (value) => {
    onPredictionChange(game.id, value);
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4 hover:shadow-md transition-shadow">
      {/* Match Info */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex-1">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-900 dark:text-white">
              {game.home_team}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-900 dark:text-white">
              {game.away_team}
            </span>
          </div>
        </div>
      </div>

      {/* Date and Time */}
      <div className="text-xs text-gray-500 dark:text-gray-400 mb-3">
        <div>{date}</div>
        <div>{time}</div>
        {game.venue && <div className="mt-1">{game.venue}</div>}
      </div>

      {/* Prediction Options */}
      <div className="flex gap-2">
        {predictionOptions.map((option) => {
          const isSelected = prediction === option.value;
          
          return (
            <button
              key={option.value}
              onClick={disabled ? undefined : () => handlePredictionClick(option.value)}
              disabled={disabled}
              className={`flex-1 py-2 px-3 rounded-lg font-medium text-sm transition-all ${
                isSelected
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
              } ${
                disabled 
                  ? 'cursor-not-allowed opacity-50' 
                  : 'cursor-pointer'
              }`}
              title={option.label}
            >
              {option.shortLabel}
            </button>
          );
        })}
      </div>

      {/* Show result if game is completed */}
      {game.is_completed && game.result && (
        <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600 dark:text-gray-400">Result:</span>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-gray-900 dark:text-white">
                {game.home_score} - {game.away_score}
              </span>
              <span className={`px-2 py-1 rounded text-xs font-medium ${
                prediction === game.result
                  ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
                  : 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300'
              }`}>
                {prediction === game.result ? '✓ Correct' : '✗ Wrong'}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GameCard;
