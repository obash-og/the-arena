const PredictionSubmitButton = ({
  predictions,
  totalGames,
  onSubmit,
  disabled,
  isSubmitting,
  hasSubmitted,
}) => {
  const predictionsCount = Object.keys(predictions).length;
  const allPredictionsComplete = predictionsCount === totalGames;
  const missingCount = totalGames - predictionsCount;

  const handleClick = () => {
    if (!allPredictionsComplete || disabled || isSubmitting) return;
    onSubmit();
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 sticky bottom-4">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-2xl font-bold text-gray-900 dark:text-white">
              {predictionsCount}/{totalGames}
            </span>
            <span className="text-gray-600 dark:text-gray-400">
              predictions selected
            </span>
          </div>

          {!allPredictionsComplete && (
            <p className="text-sm text-orange-600 dark:text-orange-400">
              {missingCount} {missingCount === 1 ? "prediction" : "predictions"}{" "}
              remaining
            </p>
          )}

          {allPredictionsComplete && !hasSubmitted && (
            <p className="text-sm text-green-600 dark:text-green-400">
              All predictions complete! Ready to submit.
            </p>
          )}

          {hasSubmitted && (
            <p className="text-sm text-blue-600 dark:text-blue-400">
              Predictions submitted successfully!
            </p>
          )}
        </div>

        <button
          onClick={handleClick}
          disabled={!allPredictionsComplete || disabled || isSubmitting}
          className={`px-6 py-3 rounded-lg font-semibold text-white transition-all ${
            allPredictionsComplete && !disabled && !isSubmitting
              ? "bg-blue-600 hover:bg-blue-700 shadow-lg hover:shadow-xl"
              : "bg-gray-400 dark:bg-gray-600 cursor-not-allowed"
          }`}
        >
          {isSubmitting ? (
            <span className="flex items-center gap-2">
              <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                  fill="none"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
              Submitting...
            </span>
          ) : hasSubmitted ? (
            "Update Predictions"
          ) : (
            "Submit Predictions"
          )}
        </button>
      </div>

      {!allPredictionsComplete && (
        <div className="mt-4 p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
          <p className="text-sm text-yellow-800 dark:text-yellow-300">
            You must select predictions for all {totalGames} games before
            submitting.
          </p>
        </div>
      )}
    </div>
  );
};

export default PredictionSubmitButton;
