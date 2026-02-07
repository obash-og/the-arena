const ComparisonCard = ({ userAccuracy, platformAverage, loading }) => {
  if (loading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Platform Comparison
        </h3>
        <div className="flex items-center justify-center h-32">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  if (!platformAverage || userAccuracy === null || userAccuracy === undefined) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Platform Comparison
        </h3>
        <div className="text-center text-gray-500 dark:text-gray-400 py-8">
          Comparison data not available
        </div>
      </div>
    );
  }

  const userAcc = parseFloat(userAccuracy) || 0;
  const platformAcc = parseFloat(platformAverage.average_accuracy) || 0;
  const difference = userAcc - platformAcc;
  const isBetter = difference > 0;
  const isEqual = Math.abs(difference) < 0.1;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
        Platform Comparison
      </h3>

      <div className="space-y-6">
        {/* Your Accuracy */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
              Your Accuracy
            </span>
            <span className="text-2xl font-bold text-gray-900 dark:text-white">
              {userAcc.toFixed(1)}%
            </span>
          </div>
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3">
            <div
              className="bg-blue-600 h-3 rounded-full transition-all duration-500"
              style={{ width: `${Math.min(userAcc, 100)}%` }}
            />
          </div>
        </div>

        {/* Platform Average */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
              Platform Average
            </span>
            <span className="text-2xl font-bold text-gray-900 dark:text-white">
              {platformAcc.toFixed(1)}%
            </span>
          </div>
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3">
            <div
              className="bg-gray-400 dark:bg-gray-500 h-3 rounded-full transition-all duration-500"
              style={{ width: `${Math.min(platformAcc, 100)}%` }}
            />
          </div>
        </div>

        {/* Comparison Result */}
        <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
              Difference
            </span>
            <div className="flex items-center gap-2">
              {!isEqual && (
                <div
                  className={`flex items-center gap-1 px-3 py-1 rounded-full ${
                    isBetter
                      ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                      : 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'
                  }`}
                >
                  {isBetter ? (
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M5 10l7-7m0 0l7 7m-7-7v18"
                      />
                    </svg>
                  ) : (
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 14l-7 7m0 0l-7-7m7 7V3"
                      />
                    </svg>
                  )}
                  <span className="font-bold">
                    {Math.abs(difference).toFixed(1)}%
                  </span>
                </div>
              )}
              {isEqual && (
                <div className="flex items-center gap-1 px-3 py-1 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-400">
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M5 12h14"
                    />
                  </svg>
                  <span className="font-bold">Equal</span>
                </div>
              )}
            </div>
          </div>

          {/* Performance Message */}
          <p className="mt-3 text-sm text-gray-600 dark:text-gray-400 text-center">
            {isBetter && !isEqual && (
              <>
                You're performing <span className="font-semibold text-green-600 dark:text-green-400">better</span> than the platform average! 🎉
              </>
            )}
            {!isBetter && !isEqual && (
              <>
                Keep practicing to beat the platform average! 💪
              </>
            )}
            {isEqual && (
              <>
                You're right on par with the platform average! 👍
              </>
            )}
          </p>
        </div>

        {/* Platform Stats */}
        <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
          <div className="grid grid-cols-2 gap-4 text-center">
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                Total Users
              </p>
              <p className="text-lg font-bold text-gray-900 dark:text-white">
                {platformAverage.total_users || 0}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                Total Predictions
              </p>
              <p className="text-lg font-bold text-gray-900 dark:text-white">
                {platformAverage.total_predictions || 0}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ComparisonCard;
