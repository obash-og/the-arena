import { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { getCurrentGameWeek } from '../../services/apiHelpers';
import './GamingMenu.css';

const GamingMenu = ({ isMobile = false }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [closeTimeout, setCloseTimeout] = useState(null);
  const [predictionsOpen, setPredictionsOpen] = useState(true); // Default to true to avoid flash
  const menuRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  // Check if current page is a gaming page
  const isGamingPage = ['/stats', '/predictions', '/leaderboard'].some(
    path => location.pathname.startsWith(path)
  );

  // Check if predictions are currently open
  useEffect(() => {
    const checkPredictionStatus = async () => {
      try {
        const gameWeek = await getCurrentGameWeek();
        if (gameWeek && gameWeek.prediction_deadline) {
          const deadline = new Date(gameWeek.prediction_deadline);
          const now = new Date();
          setPredictionsOpen(now < deadline && gameWeek.is_published && !gameWeek.is_completed);
        } else {
          setPredictionsOpen(false);
        }
      } catch (error) {
        // If we can't fetch gameweek, assume predictions are closed
        console.error('Error checking prediction status:', error);
        setPredictionsOpen(false);
      }
    };

    checkPredictionStatus();
  }, []);

  // Menu items configuration
  const menuItems = [
    {
      label: 'My Stats',
      path: '/stats',
      icon: '📊',
      requiresAuth: true,
      showBadge: !isAuthenticated,
      badgeText: 'Login Required'
    },
    {
      label: 'Predictions',
      path: '/predictions',
      icon: '🎯',
      requiresAuth: false,
      showBadge: !predictionsOpen,
      badgeText: 'Closed'
    },
    {
      label: 'Leaderboards',
      path: '/leaderboard',
      icon: '🏆',
      requiresAuth: false,
      showBadge: false
    }
  ];

  // Desktop: Open on hover
  const handleMouseEnter = () => {
    if (isMobile) return;
    if (closeTimeout) clearTimeout(closeTimeout);
    setIsOpen(true);
  };

  // Desktop: Close with delay on mouse leave
  const handleMouseLeave = () => {
    if (isMobile) return;
    const timeout = setTimeout(() => setIsOpen(false), 300);
    setCloseTimeout(timeout);
  };

  // Mobile: Toggle on click
  const handleClick = (e) => {
    if (!isMobile) {
      // Desktop: Navigate to default page (Predictions)
      return;
    }
    e.preventDefault();
    setIsOpen(!isOpen);
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Keyboard navigation
  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      setIsOpen(false);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (isMobile) {
        setIsOpen(!isOpen);
      }
    }
  };

  // Handle menu item click with authentication check
  const handleMenuItemClick = (e, item) => {
    // Check if item requires authentication and user is not authenticated
    if (item.requiresAuth && !isAuthenticated) {
      e.preventDefault();
      // Close the dropdown
      setIsOpen(false);
      // Redirect to login with return URL
      navigate('/login', { state: { from: item.path } });
      return;
    }
    
    // Close dropdown on desktop
    if (!isMobile) {
      setIsOpen(false);
    }
  };

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (closeTimeout) {
        clearTimeout(closeTimeout);
      }
    };
  }, [closeTimeout]);

  return (
    <div
      ref={menuRef}
      className={`gaming-menu ${isMobile ? 'mobile' : 'desktop'}`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {/* Menu Trigger */}
      <Link
        to="/predictions"
        className={`gaming-menu-trigger ${isGamingPage ? 'active' : ''}`}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        aria-expanded={isOpen}
        aria-haspopup="true"
      >
        <span className="icon">🎮</span>
        <span className="label">Gaming</span>
        {isMobile && (
          <span className={`arrow ${isOpen ? 'open' : ''}`}>▼</span>
        )}
      </Link>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className={`gaming-dropdown ${isMobile ? 'mobile' : 'desktop'}`}>
          <ul role="menu">
            {menuItems.map((item) => {
              const isActive = location.pathname.startsWith(item.path);
              const isDisabled = item.requiresAuth && !isAuthenticated;

              return (
                <li key={item.path} role="none">
                  <Link
                    to={item.path}
                    role="menuitem"
                    className={`gaming-menu-item ${isActive ? 'active' : ''} ${isDisabled ? 'disabled' : ''}`}
                    onClick={(e) => handleMenuItemClick(e, item)}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    <span className="icon">{item.icon}</span>
                    <span className="label">{item.label}</span>
                    {item.showBadge && (
                      <span className="badge">{item.badgeText}</span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
};

export default GamingMenu;
