import { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

const AuthPromptModal = ({ isOpen, onClose, pendingAction }) => {
  const navigate = useNavigate();
  const location = useLocation();

  // Handle escape key and body scroll lock (Task 10.1)
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Get action-specific messaging (Task 10.2)
  const getActionMessage = () => {
    if (!pendingAction) {
      return {
        title: 'Join The Arena Hive',
        description: 'Create an account to unlock all features and join the competition.',
      };
    }

    switch (pendingAction.type) {
      case 'like':
      case 'upvote':
      case 'downvote':
        return {
          title: 'Like this post?',
          description: 'Sign in to show your support and engage with the community.',
        };
      case 'comment':
        return {
          title: 'Join the conversation',
          description: 'Create an account to share your thoughts and connect with other fans.',
        };
      case 'joinCommunity':
        return {
          title: 'Join this community',
          description: 'Sign in to become a member and stay updated with the latest posts.',
        };
      case 'save':
        return {
          title: 'Save this post?',
          description: 'Create an account to save posts and build your personal collection.',
        };
      case 'createPost':
        return {
          title: 'Share your thoughts',
          description: 'Sign in to create posts and engage with the community.',
        };
      default:
        return {
          title: 'Join The Arena Hive',
          description: 'Create an account to unlock all features and join the competition.',
        };
    }
  };

  const { title, description } = getActionMessage();

  // Handle backdrop click (Task 10.1)
  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  // Store return URL and navigate to login (Task 10.3)
  const handleSignIn = () => {
    // Store current location for post-auth redirect
    const returnUrl = location.pathname + location.search;
    localStorage.setItem('returnUrl', returnUrl);
    navigate('/login');
  };

  // Store return URL and navigate to register (Task 10.3)
  const handleRegister = () => {
    // Store current location for post-auth redirect
    const returnUrl = location.pathname + location.search;
    localStorage.setItem('returnUrl', returnUrl);
    navigate('/register');
  };

  return (
    // Modal overlay with backdrop (Task 10.1)
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black bg-opacity-50 animate-fadeIn"
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-prompt-title"
      aria-describedby="auth-prompt-description"
    >
      {/* Modal container with animations (Task 10.1) */}
      <div
        className="relative w-full max-w-md bg-white dark:bg-background-dark-secondary rounded-lg shadow-xl animate-slideUp"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button (Task 10.1) */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 min-w-[44px] min-h-[44px] flex items-center justify-center z-10"
          aria-label="Close modal"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Modal content (Task 10.2) */}
        <div className="p-6 sm:p-8">
          {/* Icon */}
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center">
              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </div>
          </div>

          {/* Title (Task 10.2) */}
          <h2
            id="auth-prompt-title"
            className="text-2xl font-bold text-center text-gray-900 dark:text-white mb-2"
          >
            {title}
          </h2>

          {/* Description (Task 10.2) */}
          <p
            id="auth-prompt-description"
            className="text-center text-gray-600 dark:text-gray-400 mb-6"
          >
            {description}
          </p>

          {/* Benefits list (Task 10.2) */}
          <div className="bg-gray-50 dark:bg-gray-800/50 rounded-lg p-4 mb-6">
            <ul className="space-y-3">
              <li className="flex items-start gap-3">
                <svg className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                <span className="text-sm text-gray-700 dark:text-gray-300">
                  Make predictions and compete on the leaderboard
                </span>
              </li>
              <li className="flex items-start gap-3">
                <svg className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                <span className="text-sm text-gray-700 dark:text-gray-300">
                  Join communities and connect with fellow fans
                </span>
              </li>
              <li className="flex items-start gap-3">
                <svg className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                <span className="text-sm text-gray-700 dark:text-gray-300">
                  Comment, like, and engage with content
                </span>
              </li>
              <li className="flex items-start gap-3">
                <svg className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                <span className="text-sm text-gray-700 dark:text-gray-300">
                  Track your progress and earn achievements
                </span>
              </li>
            </ul>
          </div>

          {/* Action buttons (Task 10.3) */}
          <div className="space-y-3">
            {/* Create Account button - Primary CTA */}
            <button
              onClick={handleRegister}
              className="w-full py-3 px-4 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-semibold rounded-lg transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98] shadow-lg hover:shadow-xl focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              Create Account
            </button>

            {/* Sign In button - Secondary CTA */}
            <button
              onClick={handleSignIn}
              className="w-full py-3 px-4 bg-white dark:bg-gray-800 border-2 border-gray-300 dark:border-gray-600 hover:border-blue-500 dark:hover:border-blue-500 text-gray-700 dark:text-gray-200 font-semibold rounded-lg transition-all duration-200 hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              Sign In
            </button>

            {/* Maybe Later button - Tertiary action */}
            <button
              onClick={onClose}
              className="w-full py-2 px-4 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 font-medium transition-colors focus:outline-none"
            >
              Maybe Later
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthPromptModal;
