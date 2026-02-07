import { memo } from 'react';
import Button from '../shared/Button';

/**
 * OnboardingWelcome Component
 * Displays welcome message and platform logo
 * Explains onboarding process and benefits
 * Shows "Get Started" button with animated entrance
 * Responsive for mobile and desktop
 *
 * Requirements: 1.1, 1.2, 1.3, 1.4
 *
 * @param {Function} onContinue - Callback when user clicks "Get Started"
 */
const OnboardingWelcome = memo(({ onContinue }) => {
  return (
    <div className="text-center space-y-8 sm:space-y-12 animate-fade-in py-4">
      {/* Welcome Heading */}
      <header className="space-y-4 sm:space-y-6">
        <h2
          className="text-4xl sm:text-5xl lg:text-6xl font-bold text-gray-900 dark:text-white animate-slide-down"
          id="welcome-heading"
        >
          Welcome
        </h2>
        <p
          className="text-xl sm:text-2xl text-gray-600 dark:text-gray-400 animate-slide-down animation-delay-100 max-w-2xl mx-auto"
          id="welcome-description"
        >
          Let's get you set up in a few quick steps
        </p>
      </header>

      {/* Get Started Button */}
      <div className="pt-6 sm:pt-8 animate-slide-up animation-delay-300">
        <Button
          variant="primary"
          size="lg"
          onClick={onContinue}
          className="w-full sm:w-auto sm:min-w-[240px] text-lg py-4 shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          aria-label="Get started with profile setup"
          aria-describedby="welcome-description"
        >
          <span className="flex items-center justify-center gap-3 font-semibold">
            Get Started
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 7l5 5m0 0l-5 5m5-5H6" />
            </svg>
          </span>
        </Button>
      </div>

      {/* Time estimate */}
      <div className="flex items-center justify-center gap-2 text-sm text-gray-500 dark:text-gray-400 animate-fade-in animation-delay-400">
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <span>Less than 2 minutes</span>
      </div>

      {/* CSS for animations */}
      <style>{`
        @keyframes fade-in {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        @keyframes slide-down {
          from {
            opacity: 0;
            transform: translateY(-20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes slide-up {
          from {
            opacity: 0;
            transform: translateY(20px);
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

        @keyframes draw-stroke {
          from {
            stroke-dasharray: 1000;
            stroke-dashoffset: 1000;
          }
          to {
            stroke-dasharray: 1000;
            stroke-dashoffset: 0;
          }
        }

        .animate-fade-in {
          animation: fade-in 0.6s ease-out forwards;
        }

        .animate-slide-down {
          animation: slide-down 0.6s ease-out forwards;
        }

        .animate-slide-up {
          animation: slide-up 0.6s ease-out forwards;
        }

        .animate-scale-in {
          animation: scale-in 0.6s ease-out forwards;
        }

        .animate-draw-stroke {
          animation: draw-stroke 2s ease-out forwards;
        }

        .animation-delay-100 {
          animation-delay: 0.1s;
          opacity: 0;
        }

        .animation-delay-200 {
          animation-delay: 0.2s;
          opacity: 0;
        }

        .animation-delay-300 {
          animation-delay: 0.3s;
          opacity: 0;
        }

        .animation-delay-400 {
          animation-delay: 0.4s;
          opacity: 0;
        }
      `}</style>
    </div>
  );
});

OnboardingWelcome.displayName = 'OnboardingWelcome';

export default OnboardingWelcome;
