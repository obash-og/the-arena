import { memo } from 'react';
import { Link } from 'react-router-dom';
import OnboardingProgress from './OnboardingProgress';
import Button from '../shared/Button';

/**
 * OnboardingLayout Component
 * Provides consistent layout wrapper for all onboarding steps
 * Displays progress indicator, back button, and skip button
 * Responsive for mobile and desktop
 * 
 * Requirements: 7.1, 7.2, 7.3, 7.4, 8.1, 8.2, 9.1, 9.2, 12.1, 12.2, 12.3, 12.4
 * 
 * @param {React.ReactNode} children - The content of the current onboarding step
 * @param {number} currentStep - Current step index (0-based)
 * @param {number} totalSteps - Total number of steps in the flow
 * @param {Function} onBack - Callback for back button click
 * @param {Function} onSkip - Callback for skip button click
 * @param {boolean} showSkip - Whether to show the skip button
 * @param {Array<number>} completedSteps - Array of completed step indices
 */
const OnboardingLayout = memo(({ 
  children, 
  currentStep, 
  totalSteps, 
  onBack, 
  onSkip, 
  showSkip = false,
  completedSteps = []
}) => {
  const isFirstStep = currentStep === 0;

  return (
    <div 
      className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 via-blue-50 to-gray-100 dark:from-gray-950 dark:via-blue-950 dark:to-gray-900 py-6 sm:py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden"
      role="main"
      aria-label="Onboarding wizard"
    >
      {/* Skip to main content link for keyboard navigation */}
      <a
        href="#onboarding-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-blue-600 focus:text-white focus:rounded-lg focus:shadow-lg"
      >
        Skip to onboarding content
      </a>
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* Floating footballs */}
        <div className="absolute top-20 left-10 animate-float-slow opacity-10 dark:opacity-5">
          <svg className="w-12 sm:w-16 h-12 sm:h-16 text-blue-600" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z"/>
          </svg>
        </div>
        <div className="absolute top-40 right-20 animate-float-medium opacity-10 dark:opacity-5">
          <svg className="w-16 sm:w-20 h-16 sm:h-20 text-green-600" viewBox="0 0 24 24" fill="currentColor">
            <circle cx="12" cy="12" r="10"/>
          </svg>
        </div>
        <div className="absolute bottom-32 left-1/4 animate-float-fast opacity-10 dark:opacity-5">
          <svg className="w-10 sm:w-12 h-10 sm:h-12 text-blue-500" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z"/>
          </svg>
        </div>
        
        {/* Stadium lights effect */}
        <div className="absolute top-0 left-1/4 w-1 h-32 bg-gradient-to-b from-blue-400/20 to-transparent animate-pulse"></div>
        <div className="absolute top-0 right-1/4 w-1 h-32 bg-gradient-to-b from-blue-400/20 to-transparent animate-pulse delay-75"></div>
      </div>

      {/* Main Onboarding Container */}
      <div className="max-w-2xl w-full space-y-6 sm:space-y-8 relative z-10">
        {/* Card with shadow and rounded corners */}
        <div 
          className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-6 sm:p-8 lg:p-10 border border-gray-200 dark:border-gray-700 backdrop-blur-sm"
          role="region"
          aria-label={`Onboarding step ${currentStep + 1} of ${totalSteps}`}
        >
          {/* Header with Logo and Back Button */}
          <div className="flex items-center justify-between mb-8 sm:mb-10">
            {/* Back Button - Only visible after first step */}
            {!isFirstStep && onBack ? (
              <button
                onClick={onBack}
                className="flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 rounded-lg p-2"
                aria-label={`Go back to step ${currentStep}`}
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                <span className="text-sm font-medium">Back</span>
              </button>
            ) : (
              <div className="w-20" aria-hidden="true" />
            )}

            {/* Logo Section - Centered */}
            <Link 
              to="/" 
              className="flex items-center justify-center group focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 rounded-lg p-2"
              aria-label="Return to home page"
            >
              {/* Arena Icon */}
              <svg 
                className="w-12 h-12 sm:w-14 sm:h-14 text-blue-600 dark:text-blue-400 transform group-hover:scale-105 transition-transform duration-300" 
                viewBox="0 0 48 48" 
                fill="none"
              >
                <path 
                  d="M4 16 L4 32 L8 34 L8 14 L4 16 Z M44 16 L44 32 L40 34 L40 14 L44 16 Z" 
                  fill="currentColor"
                  opacity="0.3"
                />
                <rect 
                  x="8" 
                  y="12" 
                  width="32" 
                  height="24" 
                  rx="2" 
                  stroke="currentColor" 
                  strokeWidth="2.5"
                  fill="none"
                />
                <line x1="24" y1="12" x2="24" y2="36" stroke="currentColor" strokeWidth="1.5" opacity="0.6" />
                <circle cx="24" cy="24" r="4" stroke="currentColor" strokeWidth="1.5" fill="none" opacity="0.6" />
                <path d="M14 18 Q14 24 14 30" stroke="currentColor" strokeWidth="1.5" fill="none" opacity="0.6" />
                <path d="M34 18 Q34 24 34 30" stroke="currentColor" strokeWidth="1.5" fill="none" opacity="0.6" />
                <circle cx="12" cy="10" r="2" fill="currentColor" opacity="0.4" />
                <circle cx="36" cy="10" r="2" fill="currentColor" opacity="0.4" />
              </svg>
            </Link>

            {/* Spacer for alignment */}
            <div className="w-20" aria-hidden="true" />
          </div>

          {/* Progress Indicator */}
          <OnboardingProgress 
            currentStep={currentStep} 
            totalSteps={totalSteps}
            completedSteps={completedSteps}
          />

          {/* Step Content */}
          <div 
            id="onboarding-content" 
            className="mt-6 sm:mt-8"
            tabIndex={-1}
          >
            {children}
          </div>

          {/* Skip Button - Shown when showSkip is true (Requirement 8.1) */}
          {showSkip && onSkip && (
            <div className="mt-6 sm:mt-8 flex justify-end">
              <Button
                variant="ghost"
                onClick={onSkip}
                className="text-sm"
                aria-label={`Skip optional step ${currentStep + 1}`}
              >
                Skip this step
              </Button>
            </div>
          )}
        </div>

        {/* Footer Text */}
        <p className="text-center text-xs sm:text-sm text-gray-500 dark:text-gray-400">
          Join thousands of football fans making predictions
        </p>
      </div>

      {/* CSS for animations */}
      <style>{`
        @keyframes float-slow {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-20px) rotate(5deg); }
        }
        @keyframes float-medium {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-30px) rotate(-5deg); }
        }
        @keyframes float-fast {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-15px) rotate(3deg); }
        }
        .animate-float-slow {
          animation: float-slow 6s ease-in-out infinite;
        }
        .animate-float-medium {
          animation: float-medium 5s ease-in-out infinite;
        }
        .animate-float-fast {
          animation: float-fast 4s ease-in-out infinite;
        }
        .delay-75 {
          animation-delay: 0.75s;
        }
      `}</style>
    </div>
  );
});

OnboardingLayout.displayName = 'OnboardingLayout';

export default OnboardingLayout;
