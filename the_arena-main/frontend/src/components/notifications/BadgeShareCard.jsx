import { useState, useRef } from 'react';
import Button from '../shared/Button';

const BadgeShareCard = ({ badge, user, onClose }) => {
  const [copied, setCopied] = useState(false);
  const [shareImageGenerated, setShareImageGenerated] = useState(false);
  const cardRef = useRef(null);

  const getBadgeIcon = (badgeName) => {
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

  const handleCopyLink = async () => {
    try {
      const shareUrl = `${window.location.origin}/profile/${user.id}`;
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy link:', err);
    }
  };

  const handleDownloadImage = async () => {
    try {
      // Use html2canvas to generate image from the card
      const html2canvas = (await import('html2canvas')).default;
      const canvas = await html2canvas(cardRef.current, {
        backgroundColor: '#1F2937',
        scale: 2,
      });
      
      const link = document.createElement('a');
      link.download = `${badge.badge_name.replace(/\s+/g, '_')}_${user.username}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      
      setShareImageGenerated(true);
    } catch (err) {
      console.error('Failed to generate image:', err);
    }
  };

  const handleShare = async () => {
    const shareData = {
      title: `${user.username} earned ${badge.badge_name}!`,
      text: `I just earned the ${badge.badge_name} badge on The Arena Hive! 🎉`,
      url: `${window.location.origin}/profile/${user.id}`,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        // Fallback to copy link
        handleCopyLink();
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        console.error('Error sharing:', err);
      }
    }
  };

  return (
    <div className="space-y-4">
      {/* Shareable Card Preview */}
      <div
        ref={cardRef}
        className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl p-8 text-center shadow-2xl"
      >
        {/* Platform Logo/Name */}
        <div className="mb-6">
          <h3 className="text-2xl font-bold text-white">The Arena Hive</h3>
          <p className="text-sm text-gray-400">Football Prediction Platform</p>
        </div>

        {/* Badge Icon */}
        <div className="relative mb-6 inline-block">
          <div
            className={`inline-flex items-center justify-center w-24 h-24 rounded-full bg-gradient-to-br ${getBadgeColor(
              badge.tier
            )} shadow-xl`}
          >
            <span className="text-5xl">{getBadgeIcon(badge.badge_name)}</span>
          </div>
          <div
            className={`absolute inset-0 rounded-full bg-gradient-to-br ${getBadgeColor(
              badge.tier
            )} opacity-30 blur-xl`}
          />
        </div>

        {/* Achievement Text */}
        <div className="mb-6">
          <p className="text-gray-300 text-sm mb-2">Achievement Unlocked</p>
          <h2 className="text-3xl font-bold text-white mb-2">{badge.badge_name}</h2>
          {badge.tier && (
            <p className="text-gray-400 text-sm">Tier {badge.tier}</p>
          )}
        </div>

        {/* User Info */}
        <div className="flex items-center justify-center gap-3 mb-6">
          {user.profile_picture ? (
            <img
              src={user.profile_picture}
              alt={user.username}
              className="w-12 h-12 rounded-full border-2 border-white"
            />
          ) : (
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center border-2 border-white">
              <span className="text-white font-bold text-lg">
                {user.username?.charAt(0).toUpperCase()}
              </span>
            </div>
          )}
          <div className="text-left">
            <p className="text-white font-semibold">{user.username}</p>
            {badge.points_required && (
              <p className="text-gray-400 text-sm">{badge.points_required} points</p>
            )}
          </div>
        </div>

        {/* Date */}
        {badge.earned_at && (
          <p className="text-gray-500 text-xs">
            {new Date(badge.earned_at).toLocaleDateString('en-US', {
              month: 'long',
              day: 'numeric',
              year: 'numeric',
            })}
          </p>
        )}
      </div>

      {/* Share Actions */}
      <div className="space-y-2">
        {/* Native Share Button (if supported) */}
        {navigator.share && (
          <Button
            variant="primary"
            onClick={handleShare}
            className="w-full flex items-center justify-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"
              />
            </svg>
            Share
          </Button>
        )}

        {/* Copy Link Button */}
        <Button
          variant="secondary"
          onClick={handleCopyLink}
          className="w-full flex items-center justify-center gap-2"
        >
          {copied ? (
            <>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
              Link Copied!
            </>
          ) : (
            <>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                />
              </svg>
              Copy Profile Link
            </>
          )}
        </Button>

        {/* Download Image Button */}
        <Button
          variant="ghost"
          onClick={handleDownloadImage}
          className="w-full flex items-center justify-center gap-2"
        >
          {shareImageGenerated ? (
            <>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
              Image Downloaded!
            </>
          ) : (
            <>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                />
              </svg>
              Download Image
            </>
          )}
        </Button>
      </div>

      {/* Close Button */}
      {onClose && (
        <Button variant="ghost" onClick={onClose} className="w-full">
          Close
        </Button>
      )}

      {/* Social Media Share Buttons */}
      <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-3 text-center">
          Share on social media
        </p>
        <div className="flex justify-center gap-3">
          {/* Twitter/X */}
          <a
            href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(
              `I just earned the ${badge.badge_name} badge on The Arena Hive! 🎉`
            )}&url=${encodeURIComponent(`${window.location.origin}/profile/${user.id}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="p-3 rounded-lg bg-black hover:bg-gray-800 text-white transition-colors"
            aria-label="Share on X"
          >
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
            </svg>
          </a>

          {/* Facebook */}
          <a
            href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
              `${window.location.origin}/profile/${user.id}`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="p-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors"
            aria-label="Share on Facebook"
          >
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
              <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
            </svg>
          </a>

          {/* LinkedIn */}
          <a
            href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
              `${window.location.origin}/profile/${user.id}`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="p-3 rounded-lg bg-blue-700 hover:bg-blue-800 text-white transition-colors"
            aria-label="Share on LinkedIn"
          >
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
              <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
            </svg>
          </a>
        </div>
      </div>
    </div>
  );
};

export default BadgeShareCard;
