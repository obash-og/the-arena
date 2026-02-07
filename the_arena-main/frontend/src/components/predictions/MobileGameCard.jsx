import { useState, useEffect } from 'react';

/**
 * MobileGameCard Component
 * 
 * Compact game display optimized for mobile with large touch-friendly
 * prediction buttons (minimum 44x44px touch targets)
 */
const MobileGameCard = ({ game, prediction, onPredictionChange, disabled }) => {
  const [selectedAnimation, setSelectedAnimation] = useState(null);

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
    if (disabled) return;
    
    // Trigger animation
    setSelectedAnimation(value);
    setTimeout(() => setSelectedAnimation(null), 300);
    
    onPredictionChange(game.id, value);
  };

  // Get league display name
  const getLeagueName = () => {
    const leagueCode = game.league?.code || game.league;
    const leagueNames = {
      'EPL': 'Premier League',
      'LAL': 'La Liga',
      'SA': 'Serie A',
      'BL': 'Bundesliga',
      'L1': 'Ligue 1',
    };
    return leagueNames[leagueCode] || leagueCode;
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4 touch-manipulation">
      {/* League Badge */}
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wide">
          {getLeagueName()}
        </span>
        <span className="text-xs text-gray-500 dark:text-gray-400">
          {date} • {time}
        </span>
      </div>

      {/* Teams Display */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-base font-semibold text-gray-900 dark:text-white truncate pr-2">
            {game.home_team}
          </span>
          {game.is_completed && (
            <span className="text-lg font-bold text-gray-900 dark:text-white">
              {game.home_score}
            </span>
          )}
        </div>
        <div className="flex items-center justify-between">
          <span className="text-base font-semibold text-gray-900 dark:text-white truncate pr-2">
            {game.away_team}
          </span>
          {game.is_completed && (
            <span className="text-lg font-bold text-gray-900 dark:text-white">
              {game.away_score}
            </span>
          )}
        </div>
      </div>

      {/* Venue */}
      {game.venue && (
        <div className="text-xs text-gray-500 dark:text-gray-400 mb-3 flex items-center">
          <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          {game.venue}
        </div>
      )}

      {/* Large Touch-Friendly Prediction Buttons */}
      <div className="flex gap-3">
        {predictionOptions.map((option) => {
          const isSelected = prediction === option.value;
          const isAnimating = selectedAnimation === option.value;
          
          return (
            <button
              key={option.value}
              onClick={() => handlePredictionClick(option.value)}
              disabled={disabled}
              className={`
                flex-1 h-14 min-h-[56px] rounded-xl font-bold text-lg
                transition-all duration-200 transform
                ${isSelected
                  ? 'bg-blue-600 text-white shadow-lg scale-105'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                }
                ${!disabled && !isSelected ? 'active:scale-95 hover:bg-gray-200 dark:hover:bg-gray-600' : ''}
                ${disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}
                ${isAnimating ? 'animate-pulse' : ''}
              `}
              aria-label={`Predict ${option.label}`}
              aria-pressed={isSelected}
            >
              <div className="flex flex-col items-center justify-center">
                <span className="text-xl">{option.shortLabel}</span>
                {isSelected && (
                  <svg className="w-4 h-4 mt-1" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Show result if game is completed */}
      {game.is_completed && game.result && prediction && (
        <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-center">
            <span className={`
              px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2
              ${prediction === game.result
                ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
                : 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300'
              }
            `}>
              {prediction === game.result ? (
                <>
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  Correct! +3 points
                </>
              ) : (
                <>
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                  Incorrect
                </>
              )}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default MobileGameCard;
