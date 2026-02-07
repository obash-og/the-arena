import { memo, useState, useEffect } from "react";
import Button from "../shared/Button";
import ErrorDisplay from "../shared/ErrorDisplay";
import useDebounce from "../../hooks/useDebounce";
import useOnboarding from "../../hooks/useOnboarding";

/**
 * OnboardingUsername Component
 * Allows users to choose a username during onboarding
 * Includes real-time validation and uniqueness checking
 *
 * Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 9.1, 9.2
 *
 * @param {string} initialValue - Initial username value
 * @param {Function} onContinue - Callback when user continues with valid username
 * @param {Function} onBack - Callback when user goes back
 */
const OnboardingUsername = memo(({ initialValue = "", onContinue }) => {
  // Local state for username input
  const [username, setUsername] = useState(initialValue);
  const [validationError, setValidationError] = useState("");
  const [isValidating, setIsValidating] = useState(false);
  const [isValid, setIsValid] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [apiError, setApiError] = useState(null); // Task 25: Track API errors separately
  const [userData, setUserData] = useState(null); // Store user data from API response

  // Debounce username for uniqueness check (500ms as per requirement)
  const debouncedUsername = useDebounce(username, 500);

  // Get onboarding hook for API calls
  const { setUsername: saveUsername, loading } = useOnboarding();

  // Character count
  const charCount = username.length;
  const minChars = 3;
  const maxChars = 30;

  /**
   * Validate username length (Requirement 2.2)
   */
  const validateLength = (value) => {
    if (value.length === 0) {
      return { valid: false, error: "" };
    }
    if (value.length < minChars) {
      return {
        valid: false,
        error: `Username must be at least ${minChars} characters`,
      };
    }
    if (value.length > maxChars) {
      return {
        valid: false,
        error: `Username must be no more than ${maxChars} characters`,
      };
    }
    return { valid: true, error: "" };
  };

  /**
   * Check username uniqueness via API (Requirement 2.3)
   * Task 25: Handle network errors gracefully
   */
  const checkUniqueness = async (value) => {
    if (!value || value.length < minChars || value.length > maxChars) {
      return;
    }

    setIsValidating(true);
    setValidationError("");
    setApiError(null);

    try {
      // Call API to validate username
      const result = await saveUsername(value);

      if (result.success) {
        setIsValid(true);
        setValidationError("");
        setApiError(null);
        // Store user data from API response
        if (result.data && result.data.user) {
          setUserData(result.data.user);
        }
      } else {
        setIsValid(false);
        // Distinguish between validation errors and network errors
        if (result.isRetryable) {
          setApiError(result.error);
          setValidationError("");
        } else {
          setValidationError(result.error || "Username is already taken");
          setApiError(null);
        }
      }
    } catch (error) {
      setIsValid(false);
      setApiError("Failed to validate username. Please try again.");
      setValidationError("");
    } finally {
      setIsValidating(false);
    }
  };

  /**
   * Handle input change (Requirement 2.2)
   */
  const handleInputChange = (e) => {
    const value = e.target.value;
    setUsername(value);
    setHasInteracted(true);
    setIsValid(false);

    // Validate length immediately
    const lengthValidation = validateLength(value);
    if (!lengthValidation.valid) {
      setValidationError(lengthValidation.error);
    } else {
      setValidationError("");
    }
  };

  /**
   * Handle continue button click (Requirement 2.4)
   */
  const handleContinue = async () => {
    if (!isValid || loading) {
      return;
    }

    // Username is already saved via the validation check
    // Just call the onContinue callback with username and user data
    if (onContinue) {
      onContinue(username, userData);
    }
  };

  /**
   * Effect to check uniqueness when debounced username changes (Requirement 2.3)
   */
  useEffect(() => {
    if (debouncedUsername && hasInteracted) {
      const lengthValidation = validateLength(debouncedUsername);
      if (lengthValidation.valid) {
        checkUniqueness(debouncedUsername);
      }
    }
  }, [debouncedUsername]);

  /**
   * Validate existing username on component mount
   */
  useEffect(() => {
    if (initialValue && initialValue.length > 0) {
      setHasInteracted(true);
      const lengthValidation = validateLength(initialValue);
      if (lengthValidation.valid) {
        checkUniqueness(initialValue);
      } else {
        setValidationError(lengthValidation.error);
      }
    }
  }, []);

  // Determine character counter color
  const getCharCountColor = () => {
    if (charCount === 0) return "text-gray-400 dark:text-gray-500";
    if (charCount < minChars) return "text-orange-500 dark:text-orange-400";
    if (charCount > maxChars) return "text-red-500 dark:text-red-400";
    return "text-green-500 dark:text-green-400";
  };

  return (
    <div className="space-y-6">
      {/* Header - Task 26: Add entrance animations */}
      <div className="text-center space-y-2 animate-fade-in-down">
        <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
          Choose Your Username
        </h2>
        <p className="text-base sm:text-lg text-gray-600 dark:text-gray-300">
          This is how other fans will see you
        </p>
      </div>

      {/* Username Input Form (Subtask 10.1) - Task 26: Add entrance animations */}
      <div className="space-y-4 animate-fade-in-up animation-delay-200">
        {/* Input Field */}
        <div className="space-y-2">
          <label
            htmlFor="username"
            className="block text-sm font-medium text-gray-700 dark:text-gray-300"
          >
            Username
          </label>

          <div className="relative">
            <input
              id="username"
              type="text"
              value={username}
              onChange={handleInputChange}
              placeholder="Enter your username"
              className={`
                w-full px-4 py-3 rounded-lg border-2
                bg-white dark:bg-gray-900
                text-gray-900 dark:text-white
                placeholder-gray-400 dark:placeholder-gray-500
                focus:outline-none focus:ring-2 focus:ring-offset-2
                transition-all duration-200
                ${
                  validationError && hasInteracted
                    ? "border-red-500 focus:border-red-500 focus:ring-red-500"
                    : isValid
                    ? "border-green-500 focus:border-green-500 focus:ring-green-500"
                    : "border-gray-300 dark:border-gray-600 focus:border-blue-500 focus:ring-blue-500"
                }
              `}
              aria-invalid={validationError && hasInteracted ? "true" : "false"}
              aria-describedby="username-error username-rules username-counter"
              autoFocus
            />

            {/* Success Indicator (Requirement 2.5) */}
            {isValid && !isValidating && (
              <div className="absolute right-3 top-1/2 -translate-y-1/2">
                <svg
                  className="w-6 h-6 text-green-500 dark:text-green-400 animate-scale-in"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  aria-label="Username is valid"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2.5}
                    d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
            )}

            {/* Validating Indicator */}
            {isValidating && (
              <div className="absolute right-3 top-1/2 -translate-y-1/2">
                <svg
                  className="w-6 h-6 text-blue-500 dark:text-blue-400 animate-spin"
                  fill="none"
                  viewBox="0 0 24 24"
                  aria-label="Validating username"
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
              </div>
            )}
          </div>

          {/* Character Counter (Subtask 10.1) */}
          <div
            id="username-counter"
            className={`text-sm font-medium text-right ${getCharCountColor()}`}
            aria-live="polite"
          >
            {charCount} / {maxChars} characters
            {charCount > 0 && charCount < minChars && (
              <span className="ml-2">({minChars - charCount} more needed)</span>
            )}
          </div>
        </div>

        {/* Validation Rules (Subtask 10.1) */}
        <div
          id="username-rules"
          className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4"
        >
          <h4 className="text-sm font-semibold text-blue-900 dark:text-blue-300 mb-2">
            Username Requirements:
          </h4>
          <ul className="space-y-1 text-sm text-blue-800 dark:text-blue-300">
            <li className="flex items-center gap-2">
              <svg
                className={`w-4 h-4 flex-shrink-0 ${
                  charCount >= minChars && charCount <= maxChars
                    ? "text-green-500"
                    : "text-gray-400"
                }`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
              Between {minChars} and {maxChars} characters
            </li>
            <li className="flex items-center gap-2">
              <svg
                className={`w-4 h-4 flex-shrink-0 ${
                  isValid ? "text-green-500" : "text-gray-400"
                }`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
              Must be unique (not already taken)
            </li>
          </ul>
        </div>

        {/* Validation Error Message (Requirement 2.5) */}
        {validationError && hasInteracted && (
          <div
            id="username-error"
            className="flex items-start gap-2 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg animate-slide-down"
            role="alert"
          >
            <svg
              className="w-5 h-5 text-red-500 dark:text-red-400 flex-shrink-0 mt-0.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <span className="text-sm text-red-700 dark:text-red-300">
              {validationError}
            </span>
          </div>
        )}

        {/* API Error with Retry - Task 25: Provide retry options for failed requests */}
        {apiError && hasInteracted && (
          <ErrorDisplay
            error={apiError}
            onRetry={() => checkUniqueness(username)}
            isRetryable={true}
            variant="inline"
          />
        )}
      </div>

      {/* Navigation Buttons (Subtask 10.3) */}
      <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 pt-4">
        {/* Continue Button - Disabled until valid (Requirement 2.4, 9.1, 9.2) */}
        <Button
          variant="primary"
          onClick={handleContinue}
          disabled={!isValid || loading || isValidating}
          className="w-full"
          aria-label="Continue to next step"
        >
          <span className="flex items-center justify-center gap-2">
            {loading ? (
              <>
                <svg
                  className="w-5 h-5 animate-spin"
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
                Saving...
              </>
            ) : (
              <>
                Continue
                <svg
                  className="w-5 h-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              </>
            )}
          </span>
        </Button>
      </div>

      {/* CSS for animations - Task 26: Enhanced animations */}
      <style>{`
        @keyframes slide-down {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes scale-in {
          from {
            opacity: 0;
            transform: scale(0.8);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }

        @keyframes fade-in-down {
          from {
            opacity: 0;
            transform: translateY(-20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes fade-in-up {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .animate-slide-down {
          animation: slide-down 0.3s ease-out forwards;
        }

        .animate-scale-in {
          animation: scale-in 0.3s ease-out forwards;
        }

        .animate-fade-in-down {
          animation: fade-in-down 0.5s ease-out forwards;
        }

        .animate-fade-in-up {
          animation: fade-in-up 0.5s ease-out forwards;
        }

        .animation-delay-200 {
          animation-delay: 0.2s;
          opacity: 0;
        }
      `}</style>
    </div>
  );
});

OnboardingUsername.displayName = "OnboardingUsername";

export default OnboardingUsername;
