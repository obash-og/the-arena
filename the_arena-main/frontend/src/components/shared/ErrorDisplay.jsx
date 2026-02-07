import Button from "./Button";

/**
 * ErrorDisplay Component
 *
 * Displays error messages with optional retry functionality.
 * Provides consistent error UI across the application.
 *
 * Task 23: Implement error handling and validation
 * Requirements: All
 */
const ErrorDisplay = ({
  error,
  title = "Error",
  onRetry = null,
  retryLabel = "Try Again",
  className = "",
  variant = "danger", // 'danger', 'warning', 'info'
}) => {
  if (!error) return null;

  const variantStyles = {
    danger: {
      container:
        "bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800",
      icon: "text-red-600 dark:text-red-400",
      title: "text-red-800 dark:text-red-300",
      message: "text-red-700 dark:text-red-400",
    },
    warning: {
      container:
        "bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800",
      icon: "text-yellow-600 dark:text-yellow-400",
      title: "text-yellow-800 dark:text-yellow-300",
      message: "text-yellow-700 dark:text-yellow-400",
    },
    info: {
      container:
        "bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800",
      icon: "text-blue-600 dark:text-blue-400",
      title: "text-blue-800 dark:text-blue-300",
      message: "text-blue-700 dark:text-blue-400",
    },
  };

  const styles = variantStyles[variant] || variantStyles.danger;

  return (
    <div
      className={`rounded-lg p-4 border ${styles.container} ${className}`}
      role="alert"
      aria-live="polite"
    >
      <div className="flex items-start gap-3">
        {/* Error Icon */}
        <svg
          className={`w-6 h-6 ${styles.icon} flex-shrink-0 mt-0.5`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>

        {/* Error Content */}
        <div className="flex-1 min-w-0">
          {title && (
            <h3 className={`text-lg font-semibold ${styles.title} mb-1`}>
              {title}
            </h3>
          )}
          <p className={`text-sm ${styles.message}`}>
            {typeof error === "string"
              ? error
              : error.message || "An error occurred"}
          </p>

          {/* Retry Button */}
          {onRetry && (
            <div className="mt-3">
              <Button
                onClick={onRetry}
                variant={variant === "danger" ? "danger" : "primary"}
                size="sm"
              >
                {retryLabel}
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ErrorDisplay;
