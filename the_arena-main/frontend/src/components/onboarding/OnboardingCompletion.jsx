import { memo, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../shared/Button';
import useOnboarding from '../../hooks/useOnboarding';

/**
 * OnboardingCompletion Component
 * Displays congratulations message and summary of user selections
 * Shows celebration animation with confetti effect
 * Completes onboarding and redirects to home feed
 *
 * Requirements: 10.1, 10.2, 10.3, 10.4, 10.5
 *
 * @param {Object} userData - User's profile data (username, leagues, teams, etc.)
 * @param {Array} selectedLeagues - Array of selected league objects
 * @param {Array} selectedTeams - Array of selected team names
 */
const OnboardingCompletion = memo(({
  userData = {},
  selectedLeagues = [],
  selectedTeams = []
}) => {
  const navigate = useNavigate();
  const { completeOnboarding, loading } = useOnboarding();
  const [showConfetti, setShowConfetti] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);

  // Trigger confetti animation on mount
  useEffect(() => {
    setShowConfetti(true);

    // Stop confetti after 5 seconds
    const timer = setTimeout(() => {
      setShowConfetti(false);
    }, 5000);

    return () => clearTimeout(timer);
  }, []);

  /**
   * Handle completion button click
   * Calls completeOnboarding API and redirects to feed
   */
  const handleComplete = async () => {
    setIsCompleting(true);

    try {
      const result = await completeOnboarding();

      if (result.success) {
        // Redirect to home feed after successful completion
        navigate('/feed');
      } else {
        // If completion fails, still redirect but show error
        console.error('Failed to complete onboarding:', result.error);
        // Still redirect to feed as user has completed all steps
        navigate('/feed');
      }
    } catch (error) {
      console.error('Error completing onboarding:', error);
      // Still redirect to feed as user has completed all steps
      navigate('/feed');
    }
  };

  return (
    <div className="text-center space-y-6 sm:space-y-8 relative">
      {/* Confetti Animation */}
      {showConfetti && (
        <div className="confetti-container" aria-hidden="true">
          {[...Array(50)].map((_, i) => (
            <div
              key={i}
              className="confetti"
              style={{
                left: `${Math.random() * 100}%`,
                animationDelay: `${Math.random() * 3}s`,
                backgroundColor: [
                  '#3B82F6', // blue
                  '#10B981', // green
                  '#F59E0B', // yellow
                  '#EF4444', // red
                  '#8B5CF6', // purple
                  '#EC4899', // pink
                ][Math.floor(Math.random() * 6)],
              }}
            />
          ))}
        </div>
      )}

      {/* Congratulations Section */}
      <header className="space-y-4 animate-fade-in">
        {/* Trophy Icon with Glow */}
        <div className="flex justify-center animate-bounce-in" aria-hidden="true">
          <div className="relative">
            {/* Glow effect */}
            <div className="absolute inset-0 bg-yellow-400/30 dark:bg-yellow-300/20 rounded-full blur-3xl animate-pulse"></div>

            {/* Trophy Icon */}
            <svg
              className="w-24 h-24 sm:w-32 sm:h-32 text-yellow-500 dark:text-yellow-400 relative z-10"
              viewBox="0 0 64 64"
              fill="none"
              role="img"
              aria-label="Trophy icon"
            >
              {/* Trophy cup */}
              <path
                d="M16 12 L16 24 Q16 32 24 32 L40 32 Q48 32 48 24 L48 12 Z"
                fill="currentColor"
                opacity="0.9"
              />

              {/* Trophy handles */}
              <path
                d="M12 12 Q8 12 8 16 Q8 20 12 20 L16 20"
                stroke="currentColor"
                strokeWidth="2"
                fill="none"
              />
              <path
                d="M52 12 Q56 12 56 16 Q56 20 52 20 L48 20"
                stroke="currentColor"
                strokeWidth="2"
                fill="none"
              />

              {/* Trophy stem */}
              <rect
                x="28"
                y="32"
                width="8"
                height="12"
                fill="currentColor"
                opacity="0.8"
              />

              {/* Trophy base */}
              <rect
                x="20"
                y="44"
                width="24"
                height="6"
                rx="2"
                fill="currentColor"
              />

              {/* Shine effect */}
              <circle
                cx="26"
                cy="20"
                r="3"
                fill="white"
                opacity="0.6"
              />
            </svg>
          </div>
        </div>

        {/* Congratulations Message */}
        <div className="space-y-2 animate-slide-up animation-delay-200">
          <h2
            className="text-3xl sm:text-4xl lg:text-5xl font-bold text-gray-900 dark:text-white"
            id="completion-heading"
          >
            You're All Set! 🎉
          </h2>
          <p className="text-lg sm:text-xl text-gray-600 dark:text-gray-300">
            Welcome to The Arena Hive community
          </p>
        </div>
      </header>

      {/* Summary Section */}
      <section
        className="space-y-4 sm:space-y-5 animate-fade-in animation-delay-400"
        aria-labelledby="summary-heading"
      >
        <h3
          id="summary-heading"
          className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-white"
        >
          Your Profile Summary
        </h3>

        <ul className="space-y-3 sm:space-y-4 text-left max-w-md mx-auto" role="list">
          {/* Username */}
          {userData.username && (
            <li className="flex items-center gap-3 sm:gap-4 p-3 sm:p-4 rounded-lg bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800">
              <div className="flex-shrink-0 w-10 h-10 rounded-full bg-blue-600 dark:bg-blue-500 flex items-center justify-center">
                <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-gray-500 dark:text-gray-400">Username</p>
                <p className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white truncate">
                  {userData.username}
                </p>
              </div>
            </li>
          )}

          {/* Full Name */}
          {(userData.first_name || userData.last_name) && (
            <li className="flex items-center gap-3 sm:gap-4 p-3 sm:p-4 rounded-lg bg-purple-50 dark:bg-purple-900/20 border border-purple-100 dark:border-purple-800">
              <div className="flex-shrink-0 w-10 h-10 rounded-full bg-purple-600 dark:bg-purple-500 flex items-center justify-center">
                <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0zm6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-gray-500 dark:text-gray-400">Full Name</p>
                <p className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white truncate">
                  {userData.first_name} {userData.last_name}
                </p>
              </div>
            </li>
          )}

          {/* Favorite Leagues */}
          {selectedLeagues.length > 0 && (
            <li className="flex items-start gap-3 sm:gap-4 p-3 sm:p-4 rounded-lg bg-green-50 dark:bg-green-900/20 border border-green-100 dark:border-green-800">
              <div className="flex-shrink-0 w-10 h-10 rounded-full bg-green-600 dark:bg-green-500 flex items-center justify-center">
                <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-gray-500 dark:text-gray-400">Favorite Leagues</p>
                <p className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white">
                  {selectedLeagues.map(league => league.name).join(', ')}
                </p>
              </div>
            </li>
          )}

          {/* Favorite Teams */}
          {selectedTeams.length > 0 && (
            <li className="flex items-start gap-3 sm:gap-4 p-3 sm:p-4 rounded-lg bg-orange-50 dark:bg-orange-900/20 border border-orange-100 dark:border-orange-800">
              <div className="flex-shrink-0 w-10 h-10 rounded-full bg-orange-600 dark:bg-orange-500 flex items-center justify-center">
                <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-gray-500 dark:text-gray-400">Favorite Teams</p>
                <p className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white">
                  {selectedTeams.join(', ')}
                </p>
              </div>
            </li>
          )}
        </ul>
      </section>

      {/* Call to Action */}
      <section className="space-y-4 animate-slide-up animation-delay-600">
        <p className="text-base sm:text-lg text-gray-600 dark:text-gray-300">
          You're ready to make predictions, join communities, and compete with fans worldwide!
        </p>

        {/* Start Exploring Button */}
        <Button
          variant="primary"
          size="lg"
          onClick={handleComplete}
          disabled={loading || isCompleting}
          className="w-full sm:w-auto sm:min-w-[250px] shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          aria-label="Complete onboarding and start exploring The Arena Hive"
          aria-describedby="completion-heading"
        >
          <span className="flex items-center justify-center gap-2 text-lg font-semibold">
            {isCompleting ? (
              <>
                <svg className="animate-spin h-6 w-6" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Completing...
              </>
            ) : (
              <>
                Start Exploring
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
              </>
            )}
          </span>
        </Button>
      </section>

      {/* CSS for animations */}
      <style>{`
        /* Confetti Container */
        .confetti-container {
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          pointer-events: none;
          z-index: 9999;
          overflow: hidden;
        }

        /* Individual Confetti Piece */
        .confetti {
          position: absolute;
          width: 10px;
          height: 10px;
          top: -10px;
          opacity: 0;
          animation: confetti-fall 3s linear forwards;
        }

        /* Confetti Fall Animation */
        @keyframes confetti-fall {
          0% {
            opacity: 1;
            top: -10px;
            transform: translateX(0) rotateZ(0deg);
          }
          100% {
            opacity: 0;
            top: 100vh;
            transform: translateX(calc(var(--random-x, 0) * 100px)) rotateZ(calc(var(--random-rotation, 0) * 720deg));
          }
        }

        /* Fade In Animation */
        @keyframes fade-in {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        /* Slide Up Animation */
        @keyframes slide-up {
          from {
            opacity: 0;
            transform: translateY(30px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        /* Bounce In Animation */
        @keyframes bounce-in {
          0% {
            opacity: 0;
            transform: scale(0.3);
          }
          50% {
            opacity: 1;
            transform: scale(1.1);
          }
          70% {
            transform: scale(0.9);
          }
          100% {
            transform: scale(1);
          }
        }

        .animate-fade-in {
          animation: fade-in 0.8s ease-out forwards;
        }

        .animate-slide-up {
          animation: slide-up 0.8s ease-out forwards;
        }

        .animate-bounce-in {
          animation: bounce-in 1s ease-out forwards;
        }

        .animation-delay-200 {
          animation-delay: 0.2s;
          opacity: 0;
        }

        .animation-delay-400 {
          animation-delay: 0.4s;
          opacity: 0;
        }

        .animation-delay-600 {
          animation-delay: 0.6s;
          opacity: 0;
        }
      `}</style>
    </div>
  );
});

OnboardingCompletion.displayName = 'OnboardingCompletion';

export default OnboardingCompletion;
