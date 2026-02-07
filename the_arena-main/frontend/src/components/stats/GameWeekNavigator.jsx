import { useState } from 'react';

const GameWeekNavigator = ({ gameWeeks, selectedGameWeekId, onSelectGameWeek, loading = false }) => {
  // Icon components
  const ChevronLeftIcon = ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
    </svg>
  );

  const ChevronRightIcon = ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
    </svg>
  );

  const CalendarIcon = ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
  );

  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  if (loading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
        <div className="animate-pulse flex items-center justify-between">
          <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-24"></div>
          <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-32"></div>
          <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-24"></div>
        </div>
      </div>
    );
  }

  if (!gameWeeks || gameWeeks.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
        <p className="text-gray-500 dark:text-gray-400 text-center text-sm">
          No game weeks available
        </p>
      </div>
    );
  }

  const currentIndex = gameWeeks.findIndex(gw => gw.id === selectedGameWeekId);
  const currentGameWeek = gameWeeks[currentIndex];
  const hasPrevious = currentIndex < gameWeeks.length - 1;
  const hasNext = currentIndex > 0;

  const handlePrevious = () => {
    if (hasPrevious) {
      onSelectGameWeek(gameWeeks[currentIndex + 1].id);
    }
  };

  const handleNext = () => {
    if (hasNext) {
      onSelectGameWeek(gameWeeks[currentIndex - 1].id);
    }
  };

  const handleSelectFromDropdown = (gameWeekId) => {
    onSelectGameWeek(gameWeekId);
    setIsDropdownOpen(false);
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
      <div className="flex items-center justify-between">
        {/* Previous Button */}
        <button
          onClick={handlePrevious}
          disabled={!hasPrevious}
          className={`flex items-center space-x-1 px-3 py-2 rounded-lg transition-colors ${
            hasPrevious
              ? 'text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20'
              : 'text-gray-300 dark:text-gray-600 cursor-not-allowed'
          }`}
          aria-label="Previous game week"
        >
          <ChevronLeftIcon className="w-5 h-5" />
          <span className="text-sm font-medium hidden sm:inline">Previous</span>
        </button>

        {/* Current Game Week Selector */}
        <div className="relative">
          <button
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-50 dark:bg-blue-900/20 text-blue-900 dark:text-blue-100 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors"
          >
            <CalendarIcon className="w-5 h-5" />
            <div className="text-left">
              <div className="text-sm font-semibold">
                Week {currentGameWeek?.week_number}
              </div>
              <div className="text-xs text-blue-700 dark:text-blue-300">
                {currentGameWeek?.season}
              </div>
            </div>
          </button>

          {/* Dropdown Menu */}
          {isDropdownOpen && (
            <>
              {/* Backdrop */}
              <div
                className="fixed inset-0 z-10"
                onClick={() => setIsDropdownOpen(false)}
              ></div>

              {/* Dropdown */}
              <div className="absolute top-full mt-2 left-1/2 transform -translate-x-1/2 w-64 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 z-20 max-h-96 overflow-y-auto">
                <div className="p-2">
                  <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 px-3 py-2">
                    Select Game Week
                  </div>
                  {gameWeeks.map((gw) => (
                    <button
                      key={gw.id}
                      onClick={() => handleSelectFromDropdown(gw.id)}
                      className={`w-full text-left px-3 py-2 rounded-lg transition-colors ${
                        gw.id === selectedGameWeekId
                          ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-900 dark:text-blue-100'
                          : 'hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-sm font-medium">
                            Week {gw.week_number}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            {gw.season}
                          </div>
                        </div>
                        {gw.is_completed && (
                          <span className="text-xs px-2 py-0.5 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded-full">
                            Completed
                          </span>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Next Button */}
        <button
          onClick={handleNext}
          disabled={!hasNext}
          className={`flex items-center space-x-1 px-3 py-2 rounded-lg transition-colors ${
            hasNext
              ? 'text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20'
              : 'text-gray-300 dark:text-gray-600 cursor-not-allowed'
          }`}
          aria-label="Next game week"
        >
          <span className="text-sm font-medium hidden sm:inline">Next</span>
          <ChevronRightIcon className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};

export default GameWeekNavigator;
