import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Button from '../shared/Button';

/**
 * PublicFeedBanner Component
 * 
 * Displays a banner at the top of the feed for unauthenticated users,
 * showing the platform value proposition and encouraging registration.
 * Can be dismissed and stores dismissal state in localStorage.
 * 
 * Requirements: 7.1, 7.2, 7.3
 */
const PublicFeedBanner = ({ storageKey = 'publicFeedBannerDismissed' }) => {
  const [isDismissed, setIsDismissed] = useState(false);

  // Check localStorage on mount to see if banner was dismissed
  useEffect(() => {
    const dismissed = localStorage.getItem(storageKey);
    if (dismissed === 'true') {
      setIsDismissed(true);
    }
  }, [storageKey]);

  // Handle dismiss button click
  const handleDismiss = () => {
    setIsDismissed(true);
    // Store dismissal in localStorage (session-based, will reset on browser close if using sessionStorage)
    localStorage.setItem(storageKey, 'true');
  };

  // Don't render if dismissed
  if (isDismissed) {
    return null;
  }

  return (
    <div className="relative bg-gradient-to-r from-blue-600 to-blue-700 dark:from-blue-700 dark:to-blue-800 rounded-lg shadow-lg overflow-hidden mb-6 animate-fadeIn">
      {/* Close button */}
      <button
        onClick={handleDismiss}
        className="absolute right-3 top-3 text-white/80 hover:text-white transition-colors p-2 rounded-lg hover:bg-white/10 min-w-[44px] min-h-[44px] flex items-center justify-center z-10"
        aria-label="Dismiss banner"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>

      <div className="px-6 py-8 sm:px-8 sm:py-10">
        {/* Content container */}
        <div className="flex flex-col lg:flex-row items-center gap-6 lg:gap-8">
          {/* Icon/Visual */}
          <div className="flex-shrink-0">
            <div className="w-16 h-16 sm:w-20 sm:h-20 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center">
              <svg className="w-8 h-8 sm:w-10 sm:h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
          </div>

          {/* Text content */}
          <div className="flex-1 text-center lg:text-left">
            <h2 className="text-2xl sm:text-3xl font-bold text-white mb-2">
              Welcome to The Arena Hive
            </h2>
            <p className="text-base sm:text-lg text-white/90 mb-4 max-w-2xl">
              Join thousands of fans making predictions, competing on leaderboards, and connecting with communities. 
              Create your free account to unlock all features.
            </p>

            {/* Benefits list - horizontal on desktop, vertical on mobile */}
            <div className="flex flex-wrap justify-center lg:justify-start gap-4 sm:gap-6 mb-6">
              <div className="flex items-center gap-2 text-white/90">
                <svg className="w-5 h-5 text-white flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                <span className="text-sm sm:text-base font-medium">Make Predictions</span>
              </div>
              <div className="flex items-center gap-2 text-white/90">
                <svg className="w-5 h-5 text-white flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                <span className="text-sm sm:text-base font-medium">Join Communities</span>
              </div>
              <div className="flex items-center gap-2 text-white/90">
                <svg className="w-5 h-5 text-white flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                <span className="text-sm sm:text-base font-medium">Earn Achievements</span>
              </div>
            </div>

            {/* Call-to-action buttons */}
            <div className="flex flex-col sm:flex-row gap-3 justify-center lg:justify-start">
              <Link to="/register">
                <Button
                  variant="primary"
                  size="lg"
                  className="w-full sm:w-auto bg-white text-blue-600 hover:bg-gray-100 focus:ring-white shadow-lg"
                >
                  Create Free Account
                </Button>
              </Link>
              <Link to="/login">
                <Button
                  variant="outline"
                  size="lg"
                  className="w-full sm:w-auto border-2 border-white text-white hover:bg-white/10 focus:ring-white"
                >
                  Sign In
                </Button>
              </Link>
            </div>
          </div>

          {/* Decorative element - only visible on larger screens */}
          <div className="hidden xl:block flex-shrink-0">
            <div className="w-32 h-32 relative">
              {/* Trophy/Achievement icon */}
              <svg className="w-full h-full text-white/20" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom accent bar */}
      <div className="h-1 bg-gradient-to-r from-blue-400 to-blue-500"></div>
    </div>
  );
};

export default PublicFeedBanner;
