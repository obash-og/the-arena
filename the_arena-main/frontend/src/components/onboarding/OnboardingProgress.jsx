import { memo } from 'react';

/**
 * OnboardingProgress Component
 * Displays visual progress indicator for the onboarding flow
 * Shows step indicators with current step highlighted and completed steps with checkmarks
 * 
 * Requirements: 7.1, 7.2, 7.3, 7.4
 */
const OnboardingProgress = memo(({ currentStep, totalSteps, completedSteps = [] }) => {
  // Calculate progress percentage
  const progressPercentage = ((currentStep + 1) / totalSteps) * 100;

  // Step labels for better UX
  const stepLabels = [
    'Welcome',
    'Username',
    'Picture',
    'Name',
    'Leagues',
    'Complete'
  ];

  return (
    <nav 
      className="w-full mb-6 sm:mb-8"
      aria-label="Onboarding progress"
    >
      {/* Progress Bar - Task 26: Animate progress indicator updates */}
      <div 
        className="relative w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden mb-4"
        role="progressbar"
        aria-valuenow={currentStep + 1}
        aria-valuemin={1}
        aria-valuemax={totalSteps}
        aria-label={`Onboarding progress: Step ${currentStep + 1} of ${totalSteps} - ${stepLabels[currentStep]}`}
      >
        {/* Animated shimmer effect on progress bar */}
        <div
          className="absolute top-0 left-0 h-full bg-gradient-to-r from-blue-500 via-blue-600 to-blue-500 dark:from-blue-400 dark:via-blue-500 dark:to-blue-400 transition-all duration-700 ease-out animate-progress-shimmer"
          style={{ width: `${progressPercentage}%` }}
          aria-hidden="true"
        />
      </div>

      {/* Step Indicators - Desktop */}
      <ol className="hidden sm:flex justify-between items-center">
        {Array.from({ length: totalSteps }).map((_, index) => {
          const isCompleted = completedSteps.includes(index) || index < currentStep;
          const isCurrent = index === currentStep;
          
          return (
            <li key={index} className="flex flex-col items-center flex-1">
              {/* Step Circle - Task 26: Add smooth transitions and animations */}
              <div
                className={`
                  w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold
                  transition-all duration-500 ease-out border-2 transform
                  ${isCurrent 
                    ? 'bg-blue-600 dark:bg-blue-500 text-white border-blue-600 dark:border-blue-500 scale-110 shadow-lg animate-pulse-subtle' 
                    : isCompleted
                    ? 'bg-green-500 dark:bg-green-600 text-white border-green-500 dark:border-green-600 animate-check-bounce'
                    : 'bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400 border-gray-300 dark:border-gray-600'
                  }
                `}
                role="img"
                aria-label={`Step ${index + 1}: ${stepLabels[index]}${isCurrent ? ' (current)' : isCompleted ? ' (completed)' : ''}`}
                aria-current={isCurrent ? 'step' : undefined}
              >
                {isCompleted && !isCurrent ? (
                  // Checkmark for completed steps with animation
                  <svg className="w-5 h-5 animate-check-appear" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                  </svg>
                ) : (
                  index + 1
                )}
              </div>

              {/* Step Label */}
              <span
                className={`
                  mt-2 text-xs font-medium text-center
                  ${isCurrent 
                    ? 'text-blue-600 dark:text-blue-400' 
                    : isCompleted
                    ? 'text-green-600 dark:text-green-400'
                    : 'text-gray-500 dark:text-gray-400'
                  }
                `}
                aria-hidden="true"
              >
                {stepLabels[index]}
              </span>
            </li>
          );
        })}
      </ol>

      {/* Step Indicators - Mobile (Simplified) */}
      <ol className="flex sm:hidden justify-center items-center gap-2">
        {Array.from({ length: totalSteps }).map((_, index) => {
          const isCompleted = completedSteps.includes(index) || index < currentStep;
          const isCurrent = index === currentStep;
          
          return (
            <li
              key={index}
              className={`
                h-2 rounded-full transition-all duration-300
                ${isCurrent 
                  ? 'w-8 bg-blue-600 dark:bg-blue-500' 
                  : isCompleted
                  ? 'w-2 bg-green-500 dark:bg-green-600'
                  : 'w-2 bg-gray-300 dark:bg-gray-600'
                }
              `}
              role="img"
              aria-label={`Step ${index + 1}: ${stepLabels[index]}${isCurrent ? ' (current)' : isCompleted ? ' (completed)' : ''}`}
              aria-current={isCurrent ? 'step' : undefined}
            />
          );
        })}
      </ol>

      {/* Current Step Text - Mobile */}
      <div className="flex sm:hidden justify-center mt-3">
        <span 
          className="text-sm font-medium text-gray-700 dark:text-gray-300"
          aria-live="polite"
          aria-atomic="true"
        >
          Step {currentStep + 1} of {totalSteps}: {stepLabels[currentStep]}
        </span>
      </div>
    </nav>
  );
});

OnboardingProgress.displayName = 'OnboardingProgress';

export default OnboardingProgress;

// Task 26: CSS for animated progress indicator and step transitions
const styles = `
  @keyframes progress-shimmer {
    0% {
      background-position: -200% center;
    }
    100% {
      background-position: 200% center;
    }
  }

  @keyframes pulse-subtle {
    0%, 100% {
      opacity: 1;
    }
    50% {
      opacity: 0.85;
    }
  }

  @keyframes check-bounce {
    0% {
      transform: scale(0.8);
    }
    50% {
      transform: scale(1.1);
    }
    100% {
      transform: scale(1);
    }
  }

  @keyframes check-appear {
    0% {
      opacity: 0;
      transform: scale(0.5) rotate(-45deg);
    }
    100% {
      opacity: 1;
      transform: scale(1) rotate(0deg);
    }
  }

  .animate-progress-shimmer {
    background-size: 200% 100%;
    animation: progress-shimmer 2s ease-in-out infinite;
  }

  .animate-pulse-subtle {
    animation: pulse-subtle 2s ease-in-out infinite;
  }

  .animate-check-bounce {
    animation: check-bounce 0.5s ease-out;
  }

  .animate-check-appear {
    animation: check-appear 0.4s ease-out;
  }
`;

// Inject styles
if (typeof document !== 'undefined') {
  const styleSheet = document.createElement('style');
  styleSheet.textContent = styles;
  document.head.appendChild(styleSheet);
}
