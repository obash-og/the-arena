import { useState, useEffect } from 'react';
import NotificationDropdown from './NotificationDropdown';
import { getUnreadNotificationCount, getUnreadCelebrations } from '../../services/apiHelpers';

const NotificationBell = ({ onCelebrationClick }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [hasCelebrations, setHasCelebrations] = useState(false);
  const [celebrationCount, setCelebrationCount] = useState(0);

  useEffect(() => {
    // Fetch unread count on mount
    fetchUnreadCount();
    fetchCelebrations();

    // Poll for new notifications every 30 seconds
    const interval = setInterval(() => {
      fetchUnreadCount();
      fetchCelebrations();
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  const fetchUnreadCount = async () => {
    try {
      const count = await getUnreadNotificationCount();
      setUnreadCount(count);
    } catch (err) {
      console.error('Failed to fetch unread count:', err);
    }
  };

  const fetchCelebrations = async () => {
    try {
      const celebrations = await getUnreadCelebrations();
      setHasCelebrations(celebrations && celebrations.length > 0);
      setCelebrationCount(celebrations?.length || 0);
    } catch (err) {
      console.error('Failed to fetch celebrations:', err);
    }
  };

  const toggleDropdown = () => {
    setIsOpen(!isOpen);
  };

  const handleClose = () => {
    setIsOpen(false);
    // Refresh unread count when dropdown closes
    fetchUnreadCount();
    fetchCelebrations();
  };

  const handleCelebrationBadgeClick = (e) => {
    e.stopPropagation();
    
    // Trigger celebration check via custom event
    window.dispatchEvent(new Event('checkCelebrations'));
    
    if (onCelebrationClick) {
      onCelebrationClick();
    }
  };

  return (
    <div className="relative">
      <button
        onClick={toggleDropdown}
        className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 relative transition-colors"
        aria-label="Notifications"
        aria-expanded={isOpen}
      >
        <svg
          className={`w-5 h-5 transition-colors ${
            hasCelebrations
              ? 'text-yellow-600 dark:text-yellow-400'
              : 'text-gray-700 dark:text-gray-300'
          }`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
          />
        </svg>
        
        {/* Badge Celebration Indicator */}
        {hasCelebrations && (
          <button
            onClick={handleCelebrationBadgeClick}
            className="absolute -top-1 -right-1 flex items-center justify-center w-5 h-5 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-full shadow-lg animate-pulse"
            aria-label={`${celebrationCount} new badge${celebrationCount > 1 ? 's' : ''}`}
          >
            <span className="text-xs">🏆</span>
          </button>
        )}
        
        {/* Red indicator dot for unread notifications (when no celebrations) */}
        {!hasCelebrations && unreadCount > 0 && (
          <span className="absolute top-0 right-0 w-3 h-3 bg-red-500 rounded-full border-2 border-white dark:border-gray-900"></span>
        )}
      </button>

      <NotificationDropdown 
        isOpen={isOpen} 
        onClose={handleClose}
        hasCelebrations={hasCelebrations}
        onRefresh={() => {
          fetchUnreadCount();
          fetchCelebrations();
        }}
      />
    </div>
  );
};

export default NotificationBell;
