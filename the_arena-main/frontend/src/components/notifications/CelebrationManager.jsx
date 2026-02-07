import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import BadgeCelebrationModal from './BadgeCelebrationModal';
import BadgeShareCard from './BadgeShareCard';
import Modal from '../shared/Modal';
import { getUnreadCelebrations, markCelebrationViewed } from '../../services/apiHelpers';

const CelebrationManager = () => {
  const { user, isAuthenticated } = useAuth();
  const [celebrations, setCelebrations] = useState([]);
  const [showCelebrationModal, setShowCelebrationModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [currentBadgeToShare, setCurrentBadgeToShare] = useState(null);
  const [hasCheckedCelebrations, setHasCheckedCelebrations] = useState(false);

  useEffect(() => {
    // Check for celebrations when user logs in
    if (isAuthenticated && user && !hasCheckedCelebrations) {
      checkForCelebrations();
      setHasCheckedCelebrations(true);
    }
  }, [isAuthenticated, user, hasCheckedCelebrations]);

  const checkForCelebrations = async () => {
    try {
      const unreadCelebrations = await getUnreadCelebrations();
      
      if (unreadCelebrations && unreadCelebrations.length > 0) {
        // Transform notifications into badge format
        const badges = unreadCelebrations.map(notif => ({
          id: notif.id,
          badge_name: notif.title || 'Achievement',
          tier: notif.metadata?.tier || null,
          points_required: notif.metadata?.points_required || null,
          current_score: notif.metadata?.current_score || null,
          earned_at: notif.created_at,
          notification_id: notif.id,
        }));
        
        setCelebrations(badges);
        setShowCelebrationModal(true);
      }
    } catch (err) {
      console.error('Failed to fetch celebrations:', err);
    }
  };

  const handleCloseCelebrationModal = async () => {
    // Mark all celebrations as viewed
    try {
      for (const badge of celebrations) {
        if (badge.notification_id) {
          await markCelebrationViewed(badge.notification_id);
        }
      }
    } catch (err) {
      console.error('Failed to mark celebrations as viewed:', err);
    }
    
    setShowCelebrationModal(false);
    setCelebrations([]);
  };

  const handleShare = (badge) => {
    setCurrentBadgeToShare(badge);
    setShowShareModal(true);
  };

  const handleCloseShareModal = () => {
    setShowShareModal(false);
    setCurrentBadgeToShare(null);
  };

  // Expose method to manually trigger celebration check (can be called from NotificationBell)
  useEffect(() => {
    // Add event listener for manual celebration check
    const handleCheckCelebrations = () => {
      checkForCelebrations();
    };

    window.addEventListener('checkCelebrations', handleCheckCelebrations);

    return () => {
      window.removeEventListener('checkCelebrations', handleCheckCelebrations);
    };
  }, []);

  if (!isAuthenticated || !user) return null;

  return (
    <>
      {/* Badge Celebration Modal */}
      <BadgeCelebrationModal
        badges={celebrations}
        isOpen={showCelebrationModal}
        onClose={handleCloseCelebrationModal}
        onShare={handleShare}
      />

      {/* Badge Share Modal */}
      {currentBadgeToShare && (
        <Modal
          isOpen={showShareModal}
          onClose={handleCloseShareModal}
          size="md"
          title="Share Your Achievement"
        >
          <BadgeShareCard
            badge={currentBadgeToShare}
            user={user}
            onClose={handleCloseShareModal}
          />
        </Modal>
      )}
    </>
  );
};

export default CelebrationManager;
