import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import Button from "../shared/Button";

const SignUpPrompt = ({ storageKey = "signUpPromptDismissed", index = 0 }) => {
  const [isDismissed, setIsDismissed] = useState(false);

  // Check sessionStorage on mount to see if this specific prompt was dismissed
  useEffect(() => {
    const dismissedPrompts = sessionStorage.getItem(storageKey);
    if (dismissedPrompts) {
      try {
        const dismissed = JSON.parse(dismissedPrompts);
        if (Array.isArray(dismissed) && dismissed.includes(index)) {
          setIsDismissed(true);
        }
      } catch (e) {
        // If parsing fails, ignore and show the prompt
        console.error("Failed to parse dismissed prompts:", e);
      }
    }
  }, [storageKey, index]);

  // Handle dismiss button click
  const handleDismiss = () => {
    setIsDismissed(true);

    // Store dismissal in sessionStorage (will reset on browser close)
    try {
      const dismissedPrompts = sessionStorage.getItem(storageKey);
      let dismissed = [];

      if (dismissedPrompts) {
        dismissed = JSON.parse(dismissedPrompts);
      }

      if (!dismissed.includes(index)) {
        dismissed.push(index);
        sessionStorage.setItem(storageKey, JSON.stringify(dismissed));
      }
    } catch (e) {
      console.error("Failed to store dismissed prompt:", e);
    }
  };

  // Don't render if dismissed
  if (isDismissed) {
    return null;
  }

  return (
    <div className="relative bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl shadow-lg overflow-hidden my-6 animate-fadeIn backdrop-blur-sm">
      {/* Decorative gradient background */}
      <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-indigo-500/5 to-purple-500/5 dark:from-blue-500/10 dark:via-indigo-500/10 dark:to-purple-500/10"></div>

      {/* Close button - positioned absolutely for easy dismissal */}
      <button
        onClick={handleDismiss}
        className="absolute right-3 top-3 text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300 transition-all duration-200 p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 min-w-[40px] min-h-[40px] flex items-center justify-center z-10 group"
        aria-label="Dismiss sign-up prompt"
      >
        <svg
          className="w-5 h-5 group-hover:rotate-90 transition-transform duration-200"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M6 18L18 6M6 6l12 12"
          />
        </svg>
      </button>

      <div className="relative px-6 py-8 sm:px-8 sm:py-10">
        {/* Content container - flex layout for icon and text */}
        <div className="flex flex-col sm:flex-row items-center gap-6 sm:gap-8">
          {/* Icon - modern gradient with glow effect */}
          <div className="flex-shrink-0">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl blur-xl opacity-40 animate-pulse"></div>
              <div className="relative w-16 h-16 sm:w-20 sm:h-20 bg-gradient-to-br from-blue-500 via-indigo-600 to-purple-600 rounded-2xl flex items-center justify-center shadow-xl transform hover:scale-105 transition-transform duration-300">
                <svg
                  className="w-8 h-8 sm:w-10 sm:h-10 text-white"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 10V3L4 14h7v7l9-11h-7z"
                  />
                </svg>
              </div>
            </div>
          </div>

          {/* Text content - centered on mobile, left-aligned on desktop */}
          <div className="flex-1 text-center sm:text-left">
            <h3 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-gray-900 via-gray-800 to-gray-900 dark:from-white dark:via-gray-100 dark:to-white bg-clip-text text-transparent mb-2">
              Ready to join?
            </h3>
            <p className="text-base sm:text-lg text-gray-600 dark:text-gray-400 mb-6 max-w-xl">
              Be part of a community that loves to predict, compete, and
              connect.
            </p>

            {/* Benefits - modern pill design */}
            <div className="flex flex-wrap justify-center sm:justify-start gap-2 sm:gap-3 mb-6">
              <div className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-full border border-green-200 dark:border-green-800">
                <svg
                  className="w-4 h-4 text-green-600 dark:text-green-400 flex-shrink-0"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                    clipRule="evenodd"
                  />
                </svg>
                <span className="text-sm font-semibold text-green-700 dark:text-green-300">
                  Free Forever
                </span>
              </div>
              <div className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-full border border-blue-200 dark:border-blue-800">
                <svg
                  className="w-4 h-4 text-blue-600 dark:text-blue-400 flex-shrink-0"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z"
                    clipRule="evenodd"
                  />
                </svg>
                <span className="text-sm font-semibold text-blue-700 dark:text-blue-300">
                  Join in Seconds
                </span>
              </div>
            </div>

            {/* Call-to-action buttons - modern design with better hierarchy */}
            <div className="flex flex-col sm:flex-row gap-3 justify-center sm:justify-start">
              <Link to="/register" className="inline-block group">
                <Button
                  variant="primary"
                  size="lg"
                  className="w-full sm:w-auto shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 transition-all duration-200 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 px-8"
                >
                  <span className="flex items-center justify-center gap-2">
                    Create Free Account
                    <svg
                      className="w-5 h-5 group-hover:translate-x-1 transition-transform duration-200"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M13 7l5 5m0 0l-5 5m5-5H6"
                      />
                    </svg>
                  </span>
                </Button>
              </Link>
              <Link to="/login" className="inline-block">
                <Button
                  variant="ghost"
                  size="lg"
                  className="w-full sm:w-auto text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 border border-gray-300 dark:border-gray-600 px-8"
                >
                  Sign In
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SignUpPrompt;
