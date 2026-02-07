import { useState } from 'react';

/**
 * MobilePredictionConfirmation Component
 * 
 * Success screen displayed after prediction submission on mobile
 * - Celebratory success message with animation
 * - Summary of submitted predictions
 * - Option to review predictions
 * - Share functionality
 * 
 * Requirements: 7.11
 */
const MobilePredictionConfirmation = ({ 
  gameWeek,
  predictions = [],
  games = [],
  onReviewPredictions,
  onClose,
  className = ''
}) => {
  const [showShareOptions, setShowShareOptions] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);

  // Calculate prediction summary
  const totalPredictions = predictions.length;
  const predictionsByType = predictions.reduce((acc, pred) => {
    acc[pred.predicted_result] = (acc[pred.predicted_result] || 0) + 1;
    return acc;
  }, {});

  const homeWins = predictionsByType['1'] || 0;
  const draws = predictionsByType['X'] || 0;
  const awayWins = predictionsByType['2'] || 0;

  // Format deadline
  const formatDeadline = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      month: 'long', 
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Share functionality
  const handleShare = async () => {
    const shareText = `I just submitted my predictions for Game Week ${gameWeek?.week_number || ''}! ${homeWins} home wins, ${draws} draws, ${awayWins} away wins. Can you beat my score? 🏆⚽`;
    const shareUrl = window.location.origin + '/predictions';

    // Check if Web Share API is available (mobile browsers)
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'The Arena Hive - My Predictions',
          text: shareText,
          url: shareUrl,
        });
      } catch (error) {
        if (error.name !== 'AbortError') {
          console.error('Error sharing:', error);
          setShowShareOptions(true);
        }
      }
    } else {
      // Fallback to showing share options
      setShowShareOptions(true);
    }
  };

  // Copy link to clipboard
  const handleCopyLink = async () => {
    try {
      const shareUrl = window.location.origin + '/predictions';
      await navigator.clipboard.writeText(shareUrl);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    } catch (error) {
      console.error('Failed to copy:', error);
    }
  };

  // Share to social media
  const handleSocialShare = (platform) => {
    const shareText = `I just submitted my predictions for Game Week ${gameWeek?.week_number || ''}! ${homeWins} home wins, ${draws} draws, ${awayWins} away wins. Can you beat my score? 🏆⚽`;
    const shareUrl = window.location.origin + '/predictions';
    
    let url = '';
    switch (platform) {
      case 'twitter':
        url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`;
        break;
      case 'facebook':
        url = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`;
        break;
      case 'whatsapp':
        url = `https://wa.me/?text=${encodeURIComponent(shareText + ' ' + shareUrl)}`;
        break;
      default:
        return;
    }
    
    window.open(url, '_blank', 'width=600,height=400');
    setShowShareOptions(false);
  };

  return (
    <div className={`
      min-h-screen bg-gradient-to-b from-green-50 to-white dark:from-gray-900 dark:to-gray-800
      flex flex-col items-center justify-center p-6
      ${className}
    `}>
      {/* Success Animation */}
      <div className="mb-8 animate-bounce-in">
        <div className="relative">
          {/* Checkmark Circle */}
          <div className="w-24 h-24 bg-green-500 dark:bg-green-600 rounded-full flex items-center justify-center shadow-2xl animate-scale-in">
            <svg 
              className="w-16 h-16 text-white animate-check-draw" 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                strokeWidth={3} 
                d="M5 13l4 4L19 7" 
              />
            </svg>
          </div>
          
          {/* Confetti Effect */}
          <div className="absolute inset-0 pointer-events-none">
            {[...Array(8)].map((_, i) => (
              <div
                key={i}
                className="absolute w-2 h-2 bg-yellow-400 rounded-full animate-confetti"
                style={{
                  left: '50%',
                  top: '50%',
                  animationDelay: `${i * 0.1}s`,
                  transform: `rotate(${i * 45}deg) translateY(-40px)`,
                }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Success Message */}
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-3">
          Predictions Submitted! 🎉
        </h1>
        <p className="text-lg text-gray-600 dark:text-gray-300">
          Your {totalPredictions} predictions for Game Week {gameWeek?.week_number || ''} have been saved
        </p>
      </div>

      {/* Prediction Summary Card */}
      <div className="w-full max-w-md bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6 mb-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
          <svg className="w-5 h-5 text-blue-600 dark:text-blue-400" fill="currentColor" viewBox="0 0 20 20">
            <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
            <path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd" />
          </svg>
          Your Predictions
        </h2>

        {/* Prediction Breakdown */}
        <div className="space-y-3 mb-4">
          <div className="flex items-center justify-between p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-600 dark:bg-blue-500 rounded-lg flex items-center justify-center text-white font-bold">
                1
              </div>
              <span className="text-gray-700 dark:text-gray-300 font-medium">Home Wins</span>
            </div>
            <span className="text-2xl font-bold text-blue-600 dark:text-blue-400">{homeWins}</span>
          </div>

          <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gray-600 dark:bg-gray-500 rounded-lg flex items-center justify-center text-white font-bold">
                X
              </div>
              <span className="text-gray-700 dark:text-gray-300 font-medium">Draws</span>
            </div>
            <span className="text-2xl font-bold text-gray-600 dark:text-gray-400">{draws}</span>
          </div>

          <div className="flex items-center justify-between p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-red-600 dark:bg-red-500 rounded-lg flex items-center justify-center text-white font-bold">
                2
              </div>
              <span className="text-gray-700 dark:text-gray-300 font-medium">Away Wins</span>
            </div>
            <span className="text-2xl font-bold text-red-600 dark:text-red-400">{awayWins}</span>
          </div>
        </div>

        {/* Deadline Info */}
        <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
          <div className="flex items-start gap-2 text-sm text-gray-600 dark:text-gray-400">
            <svg className="w-5 h-5 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div>
              <p className="font-medium text-gray-700 dark:text-gray-300">Deadline</p>
              <p>{formatDeadline(gameWeek?.prediction_deadline)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="w-full max-w-md space-y-3 mb-6">
        {/* Review Predictions Button */}
        <button
          onClick={onReviewPredictions}
          className="
            w-full h-14 rounded-xl
            bg-blue-600 hover:bg-blue-700 active:bg-blue-800
            dark:bg-blue-500 dark:hover:bg-blue-600 dark:active:bg-blue-700
            text-white font-semibold text-lg
            shadow-lg hover:shadow-xl
            transition-all duration-200 transform active:scale-98
            flex items-center justify-center gap-2
            touch-manipulation
          "
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
          </svg>
          Review My Predictions
        </button>

        {/* Share Button */}
        <button
          onClick={handleShare}
          className="
            w-full h-14 rounded-xl
            bg-green-600 hover:bg-green-700 active:bg-green-800
            dark:bg-green-500 dark:hover:bg-green-600 dark:active:bg-green-700
            text-white font-semibold text-lg
            shadow-lg hover:shadow-xl
            transition-all duration-200 transform active:scale-98
            flex items-center justify-center gap-2
            touch-manipulation
          "
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
          </svg>
          Share with Friends
        </button>

        {/* Close Button */}
        <button
          onClick={onClose}
          className="
            w-full h-14 rounded-xl
            bg-gray-100 hover:bg-gray-200 active:bg-gray-300
            dark:bg-gray-700 dark:hover:bg-gray-600 dark:active:bg-gray-500
            text-gray-700 dark:text-gray-300 font-semibold text-lg
            transition-all duration-200 transform active:scale-98
            flex items-center justify-center gap-2
            touch-manipulation
          "
        >
          Done
        </button>
      </div>

      {/* Share Options Modal */}
      {showShareOptions && (
        <div 
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-end justify-center p-4"
          onClick={() => setShowShareOptions(false)}
        >
          <div 
            className="bg-white dark:bg-gray-800 rounded-t-3xl w-full max-w-md p-6 animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                Share Your Predictions
              </h3>
              <button
                onClick={() => setShowShareOptions(false)}
                className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="space-y-3">
              {/* Copy Link */}
              <button
                onClick={handleCopyLink}
                className="
                  w-full p-4 rounded-xl
                  bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600
                  text-left transition-colors
                  flex items-center gap-4
                "
              >
                <div className="w-12 h-12 bg-blue-600 dark:bg-blue-500 rounded-full flex items-center justify-center">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-gray-900 dark:text-white">
                    {copySuccess ? 'Link Copied!' : 'Copy Link'}
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {copySuccess ? 'Share it anywhere' : 'Copy to clipboard'}
                  </p>
                </div>
                {copySuccess && (
                  <svg className="w-6 h-6 text-green-600 dark:text-green-400" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                )}
              </button>

              {/* Twitter */}
              <button
                onClick={() => handleSocialShare('twitter')}
                className="
                  w-full p-4 rounded-xl
                  bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600
                  text-left transition-colors
                  flex items-center gap-4
                "
              >
                <div className="w-12 h-12 bg-sky-500 rounded-full flex items-center justify-center">
                  <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z"/>
                  </svg>
                </div>
                <div>
                  <p className="font-semibold text-gray-900 dark:text-white">Twitter</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Share on Twitter</p>
                </div>
              </button>

              {/* Facebook */}
              <button
                onClick={() => handleSocialShare('facebook')}
                className="
                  w-full p-4 rounded-xl
                  bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600
                  text-left transition-colors
                  flex items-center gap-4
                "
              >
                <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center">
                  <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                  </svg>
                </div>
                <div>
                  <p className="font-semibold text-gray-900 dark:text-white">Facebook</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Share on Facebook</p>
                </div>
              </button>

              {/* WhatsApp */}
              <button
                onClick={() => handleSocialShare('whatsapp')}
                className="
                  w-full p-4 rounded-xl
                  bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600
                  text-left transition-colors
                  flex items-center gap-4
                "
              >
                <div className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center">
                  <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
                  </svg>
                </div>
                <div>
                  <p className="font-semibold text-gray-900 dark:text-white">WhatsApp</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Share on WhatsApp</p>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Motivational Message */}
      <div className="text-center text-sm text-gray-500 dark:text-gray-400 max-w-md">
        <p>Good luck! Check back after the games to see your score and climb the leaderboard 🚀</p>
      </div>
    </div>
  );
};

export default MobilePredictionConfirmation;
