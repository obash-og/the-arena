/**
 * MobileSubmitButton Component
 * 
 * Large, sticky submit button for mobile prediction interface
 * - Highlighted when all predictions are complete
 * - Disabled state when predictions are incomplete
 * - Fixed at bottom of screen for easy access
 * 
 * Requirements: 7.6
 */
const MobileSubmitButton = ({ 
  completed, 
  total, 
  onSubmit, 
  isSubmitting = false,
  disabled = false,
  className = '' 
}) => {
  const isComplete = completed === total && total > 0;
  const canSubmit = isComplete && !isSubmitting && !disabled;
  const remaining = total - completed;

  const handleClick = () => {
    if (canSubmit) {
      onSubmit();
    }
  };

  // Get button styling based on state
  const getButtonStyles = () => {
    if (isSubmitting) {
      return {
        bg: 'bg-blue-500 dark:bg-blue-600',
        text: 'text-white',
        cursor: 'cursor-wait',
        opacity: 'opacity-75',
      };
    }

    if (canSubmit) {
      return {
        bg: 'bg-green-600 dark:bg-green-700 hover:bg-green-700 dark:hover:bg-green-800 active:bg-green-800 dark:active:bg-green-900',
        text: 'text-white',
        cursor: 'cursor-pointer',
        opacity: 'opacity-100',
        shadow: 'shadow-lg',
        pulse: true,
      };
    }

    return {
      bg: 'bg-gray-300 dark:bg-gray-700',
      text: 'text-gray-500 dark:text-gray-400',
      cursor: 'cursor-not-allowed',
      opacity: 'opacity-60',
    };
  };

  const styles = getButtonStyles();

  return (
    <div className={`
      fixed bottom-0 left-0 right-0 z-40
      bg-white dark:bg-gray-800
      border-t border-gray-200 dark:border-gray-700
      shadow-2xl
      ${className}
    `}>
      <div className="px-4 py-4 safe-area-inset-bottom">
        {/* Status Message */}
        {!isComplete && !isSubmitting && (
          <div className="mb-3 text-center">
            <span className="text-sm text-gray-600 dark:text-gray-400">
              Complete {remaining} more prediction{remaining !== 1 ? 's' : ''} to submit
            </span>
          </div>
        )}

        {isComplete && !isSubmitting && (
          <div className="mb-3 text-center">
            <span className="text-sm font-semibold text-green-600 dark:text-green-400 flex items-center justify-center gap-2">
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              All predictions complete! Ready to submit
            </span>
          </div>
        )}

        {/* Submit Button */}
        <button
          onClick={handleClick}
          disabled={!canSubmit}
          className={`
            w-full h-14 min-h-[56px] rounded-xl
            font-bold text-lg
            transition-all duration-200 transform
            ${styles.bg} ${styles.text} ${styles.cursor} ${styles.opacity}
            ${styles.shadow || ''}
            ${canSubmit ? 'active:scale-98 hover:scale-[1.02]' : ''}
            ${styles.pulse ? 'animate-pulse-slow' : ''}
            flex items-center justify-center gap-3
            touch-manipulation
          `}
          aria-label={
            isSubmitting 
              ? 'Submitting predictions...' 
              : canSubmit 
                ? 'Submit all predictions' 
                : `Complete ${remaining} more predictions to submit`
          }
          aria-disabled={!canSubmit}
        >
          {isSubmitting ? (
            <>
              {/* Loading Spinner */}
              <svg 
                className="animate-spin h-6 w-6" 
                fill="none" 
                viewBox="0 0 24 24"
              >
                <circle 
                  className="opacity-25" 
                  cx="12" 
                  cy="12" 
                  r="10" 
                  stroke="currentColor" 
                  strokeWidth="4"
                />
                <path 
                  className="opacity-75" 
                  fill="currentColor" 
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
              <span>Submitting...</span>
            </>
          ) : canSubmit ? (
            <>
              {/* Success Icon */}
              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <span>Submit Predictions</span>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </>
          ) : (
            <>
              {/* Lock Icon */}
              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
              </svg>
              <span>Complete All Predictions</span>
            </>
          )}
        </button>

        {/* Progress Indicator */}
        <div className="mt-3">
          <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 mb-1">
            <span>Progress</span>
            <span className="font-semibold">{completed}/{total}</span>
          </div>
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1.5 overflow-hidden">
            <div
              className={`
                h-full rounded-full transition-all duration-500 ease-out
                ${isComplete 
                  ? 'bg-green-500 dark:bg-green-600'
                  : 'bg-blue-600 dark:bg-blue-500'
                }
              `}
              style={{ width: `${total > 0 ? (completed / total) * 100 : 0}%` }}
              role="progressbar"
              aria-valuenow={total > 0 ? (completed / total) * 100 : 0}
              aria-valuemin="0"
              aria-valuemax="100"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default MobileSubmitButton;
