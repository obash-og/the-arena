import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import useOnboarding from '../hooks/useOnboarding';
import useOnboardingState from '../hooks/useOnboardingState';
import {
  OnboardingLayout,
  OnboardingWelcome,
  OnboardingUsername,
  OnboardingProfilePicture,
  OnboardingFullName,
  OnboardingLeagueSelection,
  OnboardingCompletion,
} from '../components/onboarding';
import SuspenseLoader from '../components/shared/SuspenseLoader';
import Button from '../components/shared/Button';
import usePageTitle from '../hooks/usePageTitle';

/**
 * OnboardingPage Component
 * Main container for the entire onboarding flow
 * Manages step progression and navigation between steps
 *
 * Task 16: Create OnboardingPage
 * Requirements: 1.1, 1.2, 1.3, 1.4, 7.1, 7.2, 7.3, 7.4, 8.1, 8.2, 8.3, 9.1, 9.2, 9.3, 9.4
 */
const OnboardingPage = () => {
  usePageTitle("Welcome");
  
  const navigate = useNavigate();
  const { updateUser } = useAuth();

  // Initialize hooks (Subtask 16.1)
  const {
    status,
    error: apiError,
    fetchStatus,
    completeOnboarding,
    skipStep,
  } = useOnboarding();

  const {
    currentStep,
    totalSteps,
    formData,
    nextStep,
    prevStep,
    goToStep,
    updateFormData,
    clearStorage,
  } = useOnboardingState();

  const [isInitializing, setIsInitializing] = useState(true);
  const [completedSteps, setCompletedSteps] = useState([]);

  /**
   * Fetch onboarding status on mount (Subtask 16.1)
   */
  useEffect(() => {
    const initializeOnboarding = async () => {
      setIsInitializing(true);
      const result = await fetchStatus();

      if (result.success && result.data) {
        // If onboarding is already completed and user is accessing from settings,
        // allow them to update their profile by starting from the first incomplete step
        if (result.data.onboarding_completed) {
          // Find first incomplete step
          const firstIncompleteStep = findFirstIncompleteStep(result.data);

          if (firstIncompleteStep !== null) {
            // User has incomplete steps, allow them to complete
            goToStep(firstIncompleteStep);
          } else {
            // All steps complete, redirect to feed
            navigate('/feed', { replace: true });
            return;
          }
        }

        // Restore user data to form if available
        if (result.data.user_data) {
          const userData = result.data.user_data;
          if (userData.username) {
            updateFormData('username', userData.username);
          }
          if (userData.first_name) {
            updateFormData('firstName', userData.first_name);
          }
          if (userData.last_name) {
            updateFormData('lastName', userData.last_name);
          }
        }

        // Set current step based on backend state if not already set
        if (result.data.current_step !== undefined && !result.data.onboarding_completed) {
          goToStep(result.data.current_step);
        }

        // Track completed steps
        if (result.data.completed_steps) {
          const stepIndices = mapCompletedStepsToIndices(result.data.completed_steps);
          setCompletedSteps(stepIndices);
        }
      }

      setIsInitializing(false);
    };

    initializeOnboarding();
  }, []);

  /**
   * Find the first incomplete step based on onboarding status
   */
  const findFirstIncompleteStep = (statusData) => {
    const completed = statusData.completed_steps || [];
    const userData = statusData.user_data || {};

    // Check each step in order
    // Step 1: Username
    if (!completed.includes('username') || !userData.username || userData.username.includes('@')) {
      return 1;
    }

    // Step 2: Profile Picture (optional, skip to next)
    if (!completed.includes('profile_picture') || !userData.profile_picture) {
      return 2;
    }

    // Step 3: Full Name (optional, skip to next)
    if (!completed.includes('full_name') || (!userData.first_name && !userData.last_name)) {
      return 3;
    }

    // Step 4: Leagues
    if (!completed.includes('leagues')) {
      return 4;
    }

    // All steps complete
    return null;
  };

  /**
   * Map completed step names to step indices
   */
  const mapCompletedStepsToIndices = (completedStepNames) => {
    const stepMap = {
      'welcome': 0,
      'username': 1,
      'profile_picture': 2,
      'full_name': 3,
      'leagues': 4,
    };

    return completedStepNames
      .map(name => stepMap[name])
      .filter(index => index !== undefined);
  };

  /**
   * Handle continue from Welcome step (Subtask 16.3)
   */
  const handleWelcomeContinue = () => {
    nextStep();
    markStepCompleted(0);
  };

  /**
   * Handle continue from Username step (Subtask 16.3)
   */
  const handleUsernameContinue = (username, userData) => {
    updateFormData('username', username);
    // Update user data in AuthContext if provided
    if (userData) {
      updateUser(userData);
    }
    nextStep();
    markStepCompleted(1);
  };

  /**
   * Handle continue from Profile Picture step (Subtask 16.3)
   */
  const handleProfilePictureContinue = async (profilePictureUrl, userData) => {
    // The upload is already handled by the component
    // We just receive the URL here
    if (profilePictureUrl) {
      updateFormData('profilePicture', profilePictureUrl);
    }
    // Update user data in AuthContext if provided
    if (userData) {
      updateUser(userData);
    }
    nextStep();
    markStepCompleted(2);
  };

  /**
   * Handle continue from Full Name step (Subtask 16.3)
   */
  const handleFullNameContinue = async ({ firstName, lastName, userData }) => {
    // The save is already handled by the component
    // We just receive the data here
    updateFormData('firstName', firstName);
    updateFormData('lastName', lastName);
    
    // Update user data in AuthContext if provided
    if (userData) {
      updateUser(userData);
    }

    nextStep();
    markStepCompleted(3);
  };

  /**
   * Handle continue from League Selection step (Subtask 16.3)
   */
  const handleLeaguesContinue = async (leagueIds, userData) => {
    // The save is already handled by the component
    // We just receive the data here
    updateFormData('favoriteLeagues', leagueIds);
    
    // Update user data in AuthContext if provided
    if (userData) {
      updateUser(userData);
    }

    nextStep();
    markStepCompleted(4);
  };

  /**
   * Handle completion (Subtask 16.3)
   * Task 21: Clear localStorage after onboarding completion
   */
  const handleComplete = async () => {
    const result = await completeOnboarding();

    if (result.success) {
      markStepCompleted(5);

      // Update user data in AuthContext to reflect onboarding completion
      if (result.data && result.data.user) {
        updateUser(result.data.user);
      }

      // Clear localStorage after successful completion
      clearStorage();

      // If user already had onboarding completed (came from settings),
      // redirect back to settings, otherwise go to feed
      if (status && status.onboarding_completed) {
        navigate('/settings', { replace: true });
      } else {
        // Redirect to feed after completion
        navigate('/feed', { replace: true });
      }
    }
  };

  /**
   * Handle back navigation (Subtask 16.3)
   * Preserves form data when navigating back
   */
  const handleBack = () => {
    prevStep();
  };

  /**
   * Handle skip for optional steps (Subtask 16.3)
   */
  const handleSkip = async () => {
    // Skip current step and move to next
    await skipStep(currentStep + 1);
    nextStep();
  };

  /**
   * Mark a step as completed (Subtask 16.4)
   */
  const markStepCompleted = (stepIndex) => {
    setCompletedSteps((prev) => {
      if (!prev.includes(stepIndex)) {
        return [...prev, stepIndex];
      }
      return prev;
    });
  };

  /**
   * Determine if skip button should be shown for current step
   */
  const shouldShowSkip = () => {
    // Steps 2 (Profile Picture) and 3 (Full Name) are optional
    return currentStep === 2 || currentStep === 3;
  };

  /**
   * Render appropriate component based on currentStep (Subtask 16.2)
   * Task 26: Add smooth transitions between steps with animations
   */
  const renderStep = () => {
    const stepContent = (() => {
      switch (currentStep) {
        case 0:
          // Step 0: OnboardingWelcome
          return (
            <OnboardingWelcome
              onContinue={handleWelcomeContinue}
            />
          );

        case 1:
          // Step 1: OnboardingUsername
          return (
            <OnboardingUsername
              initialValue={formData.username}
              onContinue={handleUsernameContinue}
            />
          );

        case 2:
          // Step 2: OnboardingProfilePicture
          return (
            <OnboardingProfilePicture
              initialValue={formData.profilePicture}
              onContinue={handleProfilePictureContinue}
              onBack={handleBack}
              onSkip={handleSkip}
            />
          );

        case 3:
          // Step 3: OnboardingFullName
          return (
            <OnboardingFullName
              initialValues={{
                firstName: formData.firstName,
                lastName: formData.lastName,
              }}
              onContinue={handleFullNameContinue}
              onBack={handleBack}
              onSkip={handleSkip}
            />
          );

        case 4:
          // Step 4: OnboardingLeagueSelection
          return (
            <OnboardingLeagueSelection
              initialSelectedLeagues={formData.favoriteLeagues}
              onContinue={handleLeaguesContinue}
            />
          );

        case 5:
          // Step 5: OnboardingCompletion
          return (
            <OnboardingCompletion
              userData={{
                username: formData.username,
                leagues: formData.favoriteLeagues,
              }}
              onComplete={handleComplete}
            />
          );

        default:
          return null;
      }
    })();

    // Wrap step content with transition animation
    return (
      <div
        key={currentStep}
        className="animate-step-transition"
      >
        {stepContent}
      </div>
    );
  };

  // Show loader while initializing
  if (isInitializing) {
    return <SuspenseLoader />;
  }

  /**
   * Handle retry for initialization error
   * Task 25: Provide retry options for failed requests
   */
  const handleRetryInitialization = async () => {
    setIsInitializing(true);
    const result = await fetchStatus();

    if (result.success && result.data) {
      // Restore user data to form if available
      if (result.data.user_data) {
        const userData = result.data.user_data;
        if (userData.username) {
          updateFormData('username', userData.username);
        }
        if (userData.first_name) {
          updateFormData('firstName', userData.first_name);
        }
        if (userData.last_name) {
          updateFormData('lastName', userData.last_name);
        }
      }

      // Set current step based on backend state if not already set
      if (result.data.current_step !== undefined && !result.data.onboarding_completed) {
        goToStep(result.data.current_step);
      }

      // Track completed steps
      if (result.data.completed_steps) {
        const stepIndices = mapCompletedStepsToIndices(result.data.completed_steps);
        setCompletedSteps(stepIndices);
      }
    }

    setIsInitializing(false);
  };

  // Show error if API error occurred during initialization
  // Task 25: Display user-friendly error messages with retry option
  if (apiError && !status) {
    return (
      <div
        className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 px-4"
        role="alert"
        aria-live="assertive"
      >
        <div className="max-w-md w-full bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 text-center">
          <svg
            className="w-16 h-16 text-red-500 mx-auto mb-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
            Unable to Load Onboarding
          </h2>
          <p className="text-gray-600 dark:text-gray-300 mb-4 break-words">
            {apiError}
          </p>
          <Button
            variant="primary"
            onClick={handleRetryInitialization}
            disabled={isInitializing}
            className="w-full sm:w-auto"
          >
            <span className="flex items-center justify-center gap-2">
              {isInitializing ? (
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
                  Retrying...
                </>
              ) : (
                <>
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
                      d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                    />
                  </svg>
                  Try Again
                </>
              )}
            </span>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <OnboardingLayout
        currentStep={currentStep}
        totalSteps={totalSteps}
        completedSteps={completedSteps}
        onBack={currentStep > 0 ? handleBack : null}
        onSkip={shouldShowSkip() ? handleSkip : null}
        showSkip={shouldShowSkip()}
      >
        {renderStep()}
      </OnboardingLayout>

      {/* Task 26: CSS for smooth step transitions and animations */}
      <style>{`
        /* Smooth step transition animation */
        @keyframes step-transition {
          from {
            opacity: 0;
            transform: translateX(20px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }

        .animate-step-transition {
          animation: step-transition 0.4s ease-out forwards;
        }

        /* Ensure smooth transitions for all interactive elements */
        button, input, select, textarea {
          transition: all 0.2s ease-in-out;
        }

        /* Smooth hover effects */
        button:hover:not(:disabled) {
          transform: translateY(-1px);
        }

        button:active:not(:disabled) {
          transform: translateY(0);
        }
      `}</style>
    </>
  );
};

export default OnboardingPage;
