import { useState, useEffect } from 'react';
import Modal from '../shared/Modal';
import Button from '../shared/Button';
import { postAPI } from '../../services/apiHelpers';
import { toast } from '../../utils/toast';
import { useAuth } from '../../contexts/AuthContext';

const ShareModal = ({ isOpen, onClose, post, onShareSuccess }) => {
  const { user } = useAuth();
  const [copied, setCopied] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [isUnsharing, setIsUnsharing] = useState(false);
  const [localShareCount, setLocalShareCount] = useState(post?.share_count || 0);
  const [hasShared, setHasShared] = useState(post?.user_has_shared || false);
  const [supportsNativeShare, setSupportsNativeShare] = useState(false);

  // Detect if native share is supported
  useEffect(() => {
    setSupportsNativeShare(
      typeof navigator !== 'undefined' && 
      navigator.share !== undefined
    );
  }, []);

  // Update local state when post prop changes
  useEffect(() => {
    if (post) {
      setLocalShareCount(post.share_count || 0);
      setHasShared(post.user_has_shared || false);
    }
  }, [post]);

  const postUrl = `${window.location.origin}/posts/${post?.id}`;
  const postTitle = `Post by ${post?.author?.username || 'User'} on The Arena Hive`;
  const postText = post?.content ? post.content.substring(0, 200) : '';

  /**
   * Handle internal share to feed
   * Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7
   */
  const handleShareToFeed = async () => {
    if (!user) {
      toast.error('Please sign in to share posts');
      return;
    }

    if (isSharing) return;

    setIsSharing(true);

    try {
      const response = await postAPI.sharePost(post.id);
      
      // Update local state optimistically
      setLocalShareCount(response.share_count || localShareCount + 1);
      setHasShared(true);

      toast.success('Post shared to your feed!');
      
      if (onShareSuccess) {
        onShareSuccess('internal', response.share_count);
      }
    } catch (error) {
      console.error('Failed to share post:', error);
      toast.error(error.message || 'Failed to share post. Please try again.');
    } finally {
      setIsSharing(false);
    }
  };

  /**
   * Handle unshare from feed
   * Requirements: 3.7, 6.4
   */
  const handleUnshare = async () => {
    if (!user) return;
    if (isUnsharing) return;

    setIsUnsharing(true);

    try {
      const response = await postAPI.unsharePost(post.id);
      
      // Update local state
      setLocalShareCount(response.share_count || Math.max(0, localShareCount - 1));
      setHasShared(false);

      toast.success('Post removed from your feed');
      
      if (onShareSuccess) {
        onShareSuccess('unshare', response.share_count);
      }
    } catch (error) {
      console.error('Failed to unshare post:', error);
      toast.error(error.message || 'Failed to remove post. Please try again.');
    } finally {
      setIsUnsharing(false);
    }
  };

  /**
   * Handle copy link to clipboard
   * Requirements: 3.3, 3.5
   */
  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(postUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);

      // Track copy action (only for authenticated users)
      if (user) {
        try {
          await postAPI.trackShareAction(post.id, 'copy_link');
          setLocalShareCount(prev => prev + 1);
        } catch (trackError) {
          console.error('Failed to track copy action:', trackError);
        }
      }

      toast.success('Link copied to clipboard!');
    } catch (error) {
      console.error('Failed to copy link:', error);
      toast.error('Failed to copy link. Please try again.');
    }
  };

  /**
   * Handle external platform sharing
   * Requirements: 4.1, 4.2, 4.3, 4.4, 4.5
   */
  const handleExternalShare = async (platform, url) => {
    // Open share dialog
    window.open(url, '_blank', 'width=600,height=400');

    // Track external share (only for authenticated users)
    if (user) {
      try {
        await postAPI.trackShareAction(post.id, platform);
        setLocalShareCount(prev => prev + 1);
        
        if (onShareSuccess) {
          onShareSuccess(platform);
        }
      } catch (error) {
        console.error('Failed to track share action:', error);
      }
    }
  };

  /**
   * Handle native mobile share
   * Requirements: 9.1, 9.2, 9.3, 9.4, 9.5
   */
  const handleNativeShare = async () => {
    if (!navigator.share) {
      toast.error('Native sharing is not supported on this device');
      return;
    }

    try {
      await navigator.share({
        title: postTitle,
        text: postText,
        url: postUrl,
      });

      // Track native share (only for authenticated users)
      if (user) {
        try {
          await postAPI.trackShareAction(post.id, 'native');
          setLocalShareCount(prev => prev + 1);
          
          if (onShareSuccess) {
            onShareSuccess('native');
          }
        } catch (trackError) {
          console.error('Failed to track native share:', trackError);
        }
      }
    } catch (error) {
      // User cancelled or error occurred
      if (error.name !== 'AbortError') {
        console.error('Failed to share:', error);
        toast.error('Failed to share. Please try again.');
      }
    }
  };

  const shareOptions = [
    {
      name: 'Twitter',
      icon: (
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
          <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z" />
        </svg>
      ),
      url: `https://twitter.com/intent/tweet?url=${encodeURIComponent(postUrl)}&text=${encodeURIComponent(postText || 'Check out this post on The Arena Hive')}`,
      color: 'hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:text-blue-600 dark:hover:text-blue-400',
      platform: 'twitter',
    },
    {
      name: 'Facebook',
      icon: (
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
        </svg>
      ),
      url: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(postUrl)}`,
      color: 'hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:text-blue-700 dark:hover:text-blue-500',
      platform: 'facebook',
    },
    {
      name: 'LinkedIn',
      icon: (
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
          <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
        </svg>
      ),
      url: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(postUrl)}`,
      color: 'hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:text-blue-800 dark:hover:text-blue-600',
      platform: 'linkedin',
    },
    {
      name: 'WhatsApp',
      icon: (
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
        </svg>
      ),
      url: `https://wa.me/?text=${encodeURIComponent(`${postText || 'Check out this post on The Arena Hive'} ${postUrl}`)}`,
      color: 'hover:bg-green-50 dark:hover:bg-green-900/20 hover:text-green-600 dark:hover:text-green-400',
      platform: 'whatsapp',
    },
  ];

  if (!post) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Share Post" size="md">
      <div className="space-y-4">
        {/* Share Count Display */}
        {localShareCount > 0 && (
          <div className="text-sm text-gray-600 dark:text-gray-400 text-center">
            Shared {localShareCount} {localShareCount === 1 ? 'time' : 'times'}
          </div>
        )}

        {/* Share to Feed (Internal) - Only for authenticated users */}
        {user && (
          <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary-100 dark:bg-primary-900/30 rounded-lg">
                  <svg className="w-5 h-5 text-primary-600 dark:text-primary-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                  </svg>
                </div>
                <div>
                  <div className="font-medium text-gray-900 dark:text-gray-100">
                    {hasShared ? 'Shared to Your Feed' : 'Share to Feed'}
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    {hasShared ? 'Remove from your feed' : 'Share with your followers'}
                  </div>
                </div>
              </div>
              {hasShared ? (
                <Button
                  onClick={handleUnshare}
                  variant="outline"
                  size="sm"
                  loading={isUnsharing}
                  disabled={isUnsharing}
                >
                  Unshare
                </Button>
              ) : (
                <Button
                  onClick={handleShareToFeed}
                  variant="primary"
                  size="sm"
                  loading={isSharing}
                  disabled={isSharing}
                >
                  Share
                </Button>
              )}
            </div>
          </div>
        )}

        {/* Sign in prompt for unauthenticated users */}
        {!user && (
          <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                  <svg className="w-5 h-5 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </div>
                <div>
                  <div className="font-medium text-gray-900 dark:text-gray-100">
                    Share to Your Feed
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    Sign in to share posts with your followers
                  </div>
                </div>
              </div>
              <Button
                onClick={() => window.location.href = '/login'}
                variant="primary"
                size="sm"
              >
                Sign In
              </Button>
            </div>
          </div>
        )}

        {/* Copy Link */}
        <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Post Link
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={postUrl}
              readOnly
              className="flex-1 px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg 
                       bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100
                       focus:outline-none focus:ring-2 focus:ring-primary-500"
              aria-label="Post URL"
            />
            <Button
              onClick={handleCopyLink}
              variant={copied ? 'secondary' : 'primary'}
              size="sm"
            >
              {copied ? (
                <>
                  <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  Copied!
                </>
              ) : (
                'Copy'
              )}
            </Button>
          </div>
        </div>

        {/* Native Share (Mobile) */}
        {supportsNativeShare && (
          <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <button
              onClick={handleNativeShare}
              className="w-full flex items-center justify-center gap-3 p-3 rounded-lg border border-gray-200 dark:border-gray-700
                        text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              aria-label="Share using device's native share menu"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
              </svg>
              <span className="font-medium">Share via...</span>
            </button>
          </div>
        )}

        {/* Share to Social Media */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
            Share to Social Media
          </label>
          <div className="grid grid-cols-2 gap-3">
            {shareOptions.map((option) => (
              <button
                key={option.name}
                onClick={() => handleExternalShare(option.platform, option.url)}
                className={`flex items-center gap-3 p-3 rounded-lg border border-gray-200 dark:border-gray-700
                          text-gray-700 dark:text-gray-300 transition-colors ${option.color}
                          min-h-[44px]`}
                aria-label={`Share on ${option.name}`}
              >
                {option.icon}
                <span className="font-medium">{option.name}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default ShareModal;
