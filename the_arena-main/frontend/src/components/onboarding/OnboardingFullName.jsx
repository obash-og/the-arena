import { memo, useState } from 'react';
import Button from '../shared/Button';
import ErrorDisplay from '../shared/ErrorDisplay';
import useOnboarding from '../../hooks/useOnboarding';

/**
 * OnboardingFullName Component
 * Allows users to provide their full name during onboarding
 * Includes validation for first and last name fields
 * 
 * Requirements: 4.1, 4.2, 4.3, 4.4, 8.1, 9.1
 * 
 * @param {Object} initialValues - Initial values for first and last name
 * @param {Function} onContinue - Callback when user continues with valid names
 * @param {Function} onBack - Callback when user goes back
 * @param {Function} onSkip - Callback when user skips this step
 */
const OnboardingFullName = memo(({ 
  initialValues = { firstName: '', lastName: '' }, 
  onContinue, 
  onBack,
  onSkip 
}) => {
  // Local state for name inputs
  const [firstName, setFirstName] = useState(initialValues.firstName);
  const [lastName, setLastName] = useState(initialValues.lastName);
  const [firstNameError, setFirstNameError] = useState('');
  const [lastNameError, setLastNameError] = useState('');
  const [apiError, setApiError] = useState(null); // Task 25: Track API errors separately
  const [hasInteracted, setHasInteracted] = useState({
    firstName: false,
    lastName: false
  });

  // Get onboarding hook for API calls
  const { setFullName: saveFullName, loading } = useOnboarding();

  // Validation constants (Requirement 4.2)
  const minChars = 1;
  const maxChars = 50;

  /**
   * Validate name field (Requirement 4.2)
   */
  const validateName = (value, fieldName) => {
    if (value.length === 0) {
      return { valid: false, error: '' };
    }
    if (value.length < minChars) {
      return { valid: false, error: `${fieldName} must be at least ${minChars} character` };
    }
    if (value.length > maxChars) {
      return { valid: false, error: `${fieldName} must be no more than ${maxChars} characters` };
    }
    return { valid: true, error: '' };
  };

  /**
   * Handle first name input change
   */
  const handleFirstNameChange = (e) => {
    const value = e.target.value;
    setFirstName(value);
    setHasInteracted(prev => ({ ...prev, firstName: true }));

    // Validate immediately
    const validation = validateName(value, 'First name');
    setFirstNameError(validation.error);
  };

  /**
   * Handle last name input change
   */
  const handleLastNameChange = (e) => {
    const value = e.target.value;
    setLastName(value);
    setHasInteracted(prev => ({ ...prev, lastName: true }));

    // Validate immediately
    const validation = validateName(value, 'Last name');
    setLastNameError(validation.error);
  };

  /**
   * Check if form is valid
   */
  const isFormValid = () => {
    const firstNameValidation = validateName(firstName, 'First name');
    const lastNameValidation = validateName(lastName, 'Last name');
    return firstNameValidation.valid && lastNameValidation.valid;
  };

  /**
   * Handle continue button click (Requirement 4.3)
   * Task 25: Handle errors gracefully with retry option
   */
  const handleContinue = async () => {
    if (!isFormValid() || loading) {
      return;
    }

    setApiError(null);

    try {
      // Call API to save full name (Requirement 4.4)
      const result = await saveFullName(firstName, lastName);

      if (result.success) {
        // Call onContinue callback with user data
        if (onContinue) {
          onContinue({ firstName, lastName, userData: result.data?.user });
        }
      } else {
        // Handle error - distinguish between validation and network errors
        if (result.isRetryable) {
          setApiError(result.error);
        } else {
          setFirstNameError(result.error || 'Failed to save name');
        }
      }
    } catch (error) {
      setApiError(error.message || 'An error occurred. Please try again.');
    }
  };

  /**
   * Handle skip button click (Requirement 8.1)
   */
  const handleSkip = () => {
    if (onSkip) {
      onSkip();
    }
  };

  // Determine character counter color
  const getCharCountColor = (count) => {
    if (count === 0) return 'text-gray-400 dark:text-gray-500';
    if (count < minChars) return 'text-orange-500 dark:text-orange-400';
    if (count > maxChars) return 'text-red-500 dark:text-red-400';
    return 'text-green-500 dark:text-green-400';
  };

  return (
    <div className="space-y-6">
      {/* Header - Task 26: Add entrance animations */}
      <header className="text-center space-y-2 animate-fade-in-down">
        <h2 
          className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white"
          id="full-name-heading"
        >
          What's Your Name?
        </h2>
        <p 
          className="text-base sm:text-lg text-gray-600 dark:text-gray-300"
          id="full-name-description"
        >
          Help us personalize your experience (optional)
        </p>
      </header>

      {/* Name Input Form - Task 26: Add entrance animations */}
      <form 
        className="space-y-5 animate-fade-in-up animation-delay-200"
        onSubmit={(e) => {
          e.preventDefault();
          handleContinue();
        }}
        aria-labelledby="full-name-heading"
      >
        {/* First Name Field */}
        <div className="space-y-2">
          <label 
            htmlFor="firstName" 
            className="block text-sm font-medium text-gray-700 dark:text-gray-300"
          >
            First Name
          </label>
          
          <div className="relative">
            <input
              id="firstName"
              type="text"
              value={firstName}
              onChange={handleFirstNameChange}
              placeholder="Enter your first name"
              className={`
                w-full px-4 py-3 rounded-lg border-2 
                bg-white dark:bg-gray-900
                text-gray-900 dark:text-white
                placeholder-gray-400 dark:placeholder-gray-500
                focus:outline-none focus:ring-2 focus:ring-offset-2
                transition-all duration-200
                ${firstNameError && hasInteracted.firstName
                  ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                  : firstName.length > 0 && !firstNameError
                  ? 'border-green-500 focus:border-green-500 focus:ring-green-500'
                  : 'border-gray-300 dark:border-gray-600 focus:border-blue-500 focus:ring-blue-500'
                }
              `}
              aria-invalid={firstNameError && hasInteracted.firstName ? 'true' : 'false'}
              aria-describedby={`firstName-counter ${firstNameError && hasInteracted.firstName ? 'firstName-error' : ''}`}
              aria-required="false"
              disabled={loading}
              autoFocus
            />

            {/* Success Indicator */}
            {firstName.length > 0 && !firstNameError && hasInteracted.firstName && (
              <div className="absolute right-3 top-1/2 -translate-y-1/2">
                <svg 
                  className="w-6 h-6 text-green-500 dark:text-green-400 animate-scale-in" 
                  fill="none" 
                  viewBox="0 0 24 24" 
                  stroke="currentColor"
                  aria-label="First name is valid"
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
          </div>

          {/* Character Counter */}
          <div 
            id="firstName-counter"
            className={`text-sm font-medium text-right ${getCharCountColor(firstName.length)}`}
            aria-live="polite"
          >
            {firstName.length} / {maxChars} characters
          </div>

          {/* Error Message */}
          {firstNameError && hasInteracted.firstName && (
            <div 
              id="firstName-error"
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
                {firstNameError}
              </span>
            </div>
          )}
        </div>

        {/* Last Name Field */}
        <div className="space-y-2">
          <label 
            htmlFor="lastName" 
            className="block text-sm font-medium text-gray-700 dark:text-gray-300"
          >
            Last Name
          </label>
          
          <div className="relative">
            <input
              id="lastName"
              type="text"
              value={lastName}
              onChange={handleLastNameChange}
              placeholder="Enter your last name"
              className={`
                w-full px-4 py-3 rounded-lg border-2 
                bg-white dark:bg-gray-900
                text-gray-900 dark:text-white
                placeholder-gray-400 dark:placeholder-gray-500
                focus:outline-none focus:ring-2 focus:ring-offset-2
                transition-all duration-200
                ${lastNameError && hasInteracted.lastName
                  ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                  : lastName.length > 0 && !lastNameError
                  ? 'border-green-500 focus:border-green-500 focus:ring-green-500'
                  : 'border-gray-300 dark:border-gray-600 focus:border-blue-500 focus:ring-blue-500'
                }
              `}
              aria-invalid={lastNameError && hasInteracted.lastName ? 'true' : 'false'}
              aria-describedby={`lastName-counter ${lastNameError && hasInteracted.lastName ? 'lastName-error' : ''}`}
              aria-required="false"
              disabled={loading}
            />

            {/* Success Indicator */}
            {lastName.length > 0 && !lastNameError && hasInteracted.lastName && (
              <div className="absolute right-3 top-1/2 -translate-y-1/2">
                <svg 
                  className="w-6 h-6 text-green-500 dark:text-green-400 animate-scale-in" 
                  fill="none" 
                  viewBox="0 0 24 24" 
                  stroke="currentColor"
                  aria-label="Last name is valid"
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
          </div>

          {/* Character Counter */}
          <div 
            id="lastName-counter"
            className={`text-sm font-medium text-right ${getCharCountColor(lastName.length)}`}
            aria-live="polite"
          >
            {lastName.length} / {maxChars} characters
          </div>

          {/* Error Message */}
          {lastNameError && hasInteracted.lastName && (
            <div 
              id="lastName-error"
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
                {lastNameError}
              </span>
            </div>
          )}
        </div>

        {/* API Error with Retry - Task 25: Provide retry options for failed requests */}
        {apiError && (
          <ErrorDisplay
            error={apiError}
            onRetry={handleContinue}
            isRetryable={true}
            variant="inline"
          />
        )}

        {/* Info Box */}
        <div 
          className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4"
          role="note"
          aria-label="Information about name collection"
        >
          <div className="flex items-start gap-3">
            <svg 
              className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" 
              fill="none" 
              viewBox="0 0 24 24" 
              stroke="currentColor"
              aria-hidden="true"
            >
              <path 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                strokeWidth={2} 
                d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" 
              />
            </svg>
            <div className="text-sm text-blue-800 dark:text-blue-300">
              <p className="font-semibold mb-1">Why we ask for your name</p>
              <p>Your name helps us create a more personalized experience. You can always update this later in your settings.</p>
            </div>
          </div>
        </div>
      </form>

      {/* Navigation Buttons (Requirements 8.1, 9.1) */}
      <nav 
        className="flex flex-col gap-3 pt-4"
        aria-label="Form navigation"
      >
        {/* Continue Button */}
        <Button
          variant="primary"
          onClick={handleContinue}
          disabled={!isFormValid() || loading}
          className="w-full focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          aria-label="Continue to league selection"
          type="submit"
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
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </>
            )}
          </span>
        </Button>
      </nav>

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

OnboardingFullName.displayName = 'OnboardingFullName';

export default OnboardingFullName;
