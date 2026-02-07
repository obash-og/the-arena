/**
 * MobileProgressBar Component
 * 
 * Fixed position progress indicator showing prediction completion
 * with visual percentage bar
 */
const MobileProgressBar = ({ completed, total }) => {
  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
  const remaining = total - completed;

  return (
    <div className="fixed top-16 left-0 right-0 z-40 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
      <div className="px-4 py-2.5">
        {/* Compact Progress Info */}
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className={`
              text-xs font-semibold px-2.5 py-1 rounded-full
              ${percentage === 100 
                ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300'
                : 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300'
              }
            `}>
              {completed}/{total}
            </span>
            {percentage === 100 && (
              <svg className="w-4 h-4 text-green-600 dark:text-green-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
            )}
          </div>
          
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
            {percentage}%
          </span>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1.5 overflow-hidden">
          <div
            className={`
              h-full rounded-full transition-all duration-500 ease-out
              ${percentage === 100 
                ? 'bg-gradient-to-r from-green-500 to-green-600 dark:from-green-600 dark:to-green-500'
                : 'bg-gradient-to-r from-blue-600 to-blue-500 dark:from-blue-500 dark:to-blue-600'
              }
            `}
            style={{ width: `${percentage}%` }}
            role="progressbar"
            aria-valuenow={percentage}
            aria-valuemin="0"
            aria-valuemax="100"
            aria-label={`${percentage}% of predictions completed`}
          />
        </div>
      </div>
    </div>
  );
};

export default MobileProgressBar;
