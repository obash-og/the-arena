import { useEffect, useState } from 'react';
import Modal from '../shared/Modal';
import Button from '../shared/Button';

const BadgeCelebrationModal = ({ badges, isOpen, onClose, onShare }) => {
  const [currentBadgeIndex, setCurrentBadgeIndex] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    if (isOpen && badges && badges.length > 0) {
      setCurrentBadgeIndex(0);
      setIsAnimating(true);
      
      // Reset animation after it completes
      const timer = setTimeout(() => setIsAnimating(false), 1000);
      return () => clearTimeout(timer);
    }
  }, [isOpen, badges]);

  if (!badges || badges.length === 0) return null;

  const currentBadge = badges[currentBadgeIndex];
  const hasMultipleBadges = badges.length > 1;

  const handleNext = () => {
    if (currentBadgeIndex < badges.length - 1) {
      setCurrentBadgeIndex(currentBadgeIndex + 1);
      setIsAnimating(true);
      setTimeout(() => setIsAnimating(false), 1000);
    }
  };

  const handlePrevious = () => {
    if (currentBadgeIndex > 0) {
      setCurrentBadgeIndex(currentBadgeIndex - 1);
      setIsAnimating(true);
      setTimeout(() => setIsAnimating(false), 1000);
    }
  };

  const handleShare = () => {
    if (onShare) {
      onShare(currentBadge);
    }
  };

  const getBadgeIcon = (badgeName) => {
    // Map badge names to icons
    const icons = {
      'Rookie': '🌟',
      'Rising Star': '⭐',
      'All-Star': '🏆',
      'Legend': '👑',
      'Game Week Winner': '🥇',
      'Monthly Top 10': '🎖️',
    };
    return icons[badgeName] || '🏅';
  };

  const getBadgeColor = (tier) => {
    const colors = {
      1: 'from-gray-400 to-gray-600',
      2: 'from-yellow-400 to-yellow-600',
      3: 'from-purple-400 to-purple-600',
      4: 'from-orange-400 to-orange-600',
    };
    return colors[tier] || 'from-blue-400 to-blue-600';
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="md">
      <div className="text-center py-8 px-6">
        {/* Confetti Animation Background */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {isAnimating && (
            <>
              {[...Array(20)].map((_, i) => (
                <div
                  key={i}
                  className="absolute animate-confetti"
                  style={{
                    left: `${Math.random() * 100}%`,
                    top: '-10%',
                    animationDelay: `${Math.random() * 0.5}s`,
                    animationDuration: `${2 + Math.random() * 2}s`,
                  }}
                >
                  <div
                    className="w-2 h-2 rounded-full"
                    style={{
                      backgroundColor: ['#FFD700', '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A'][
                        Math.floor(Math.random() * 5)
                      ],
                    }}
                  />
                </div>
              ))}
            </>
          )}
        </div>

        {/* Badge Icon with Animation */}
        <div className="relative mb-6">
          <div
            className={`inline-flex items-center justify-center w-32 h-32 rounded-full bg-gradient-to-br ${getBadgeColor(
              currentBadge.tier
            )} shadow-2xl transform transition-all duration-500 ${
              isAnimating ? 'scale-0 rotate-180' : 'scale-100 rotate-0'
            }`}
          >
            <span className="text-6xl">{getBadgeIcon(currentBadge.badge_name)}</span>
          </div>
          
          {/* Glow Effect */}
          <div
            className={`absolute inset-0 rounded-full bg-gradient-to-br ${getBadgeColor(
              currentBadge.tier
            )} opacity-30 blur-xl transform transition-all duration-500 ${
              isAnimating ? 'scale-150' : 'scale-100'
            }`}
          />
        </div>

        {/* Congratulations Message */}
        <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
          🎉 Congratulations! 🎉
        </h2>
        
        <p className="text-lg text-gray-600 dark:text-gray-400 mb-4">
          You've earned a new badge!
        </p>

        {/* Badge Details */}
        <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-6 mb-6">
          <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            {currentBadge.badge_name}
          </h3>
          
          {currentBadge.tier && (
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">
              Tier {currentBadge.tier}
            </p>
          )}
          
          <div className="flex items-center justify-center gap-4 text-sm text-gray-600 dark:text-gray-400">
            {currentBadge.points_required && (
              <div className="flex items-center gap-1">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
                <span>{currentBadge.points_required} points</span>
              </div>
            )}
            
            {currentBadge.current_score && (
              <div className="flex items-center gap-1">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                <span>Your score: {currentBadge.current_score}</span>
              </div>
            )}
          </div>

          {currentBadge.earned_at && (
            <p className="text-xs text-gray-500 dark:text-gray-500 mt-3">
              Earned on {new Date(currentBadge.earned_at).toLocaleDateString('en-US', {
                month: 'long',
                day: 'numeric',
                year: 'numeric',
              })}
            </p>
          )}
        </div>

        {/* Multiple Badges Navigation */}
        {hasMultipleBadges && (
          <div className="flex items-center justify-center gap-2 mb-6">
            <button
              onClick={handlePrevious}
              disabled={currentBadgeIndex === 0}
              className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              aria-label="Previous badge"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>

            <div className="flex items-center gap-1">
              {badges.map((_, index) => (
                <div
                  key={index}
                  className={`w-2 h-2 rounded-full transition-colors ${
                    index === currentBadgeIndex
                      ? 'bg-blue-600 dark:bg-blue-400'
                      : 'bg-gray-300 dark:bg-gray-600'
                  }`}
                />
              ))}
            </div>

            <button
              onClick={handleNext}
              disabled={currentBadgeIndex === badges.length - 1}
              className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              aria-label="Next badge"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button
            variant="primary"
            onClick={handleShare}
            className="flex items-center justify-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"
              />
            </svg>
            Share Achievement
          </Button>

          <Button variant="secondary" onClick={onClose}>
            {hasMultipleBadges && currentBadgeIndex < badges.length - 1 ? 'Skip' : 'Close'}
          </Button>
        </div>

        {/* Badge Counter */}
        {hasMultipleBadges && (
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-4">
            Badge {currentBadgeIndex + 1} of {badges.length}
          </p>
        )}
      </div>

      {/* Custom Confetti Animation Styles */}
      <style jsx>{`
        @keyframes confetti {
          0% {
            transform: translateY(0) rotate(0deg);
            opacity: 1;
          }
          100% {
            transform: translateY(100vh) rotate(720deg);
            opacity: 0;
          }
        }
        .animate-confetti {
          animation: confetti linear forwards;
        }
      `}</style>
    </Modal>
  );
};

export default BadgeCelebrationModal;
