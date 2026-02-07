import { Link } from 'react-router-dom';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import NotificationBell from '../notifications/NotificationBell';
import UserMenu from './UserMenu';
import QuickActionsMenu from './QuickActionsMenu';
import SearchBar from './SearchBar';
import GamingMenu from '../navigation/GamingMenu';
import Button from '../shared/Button';

const Header = ({ onMobileMenuToggle, onCreatePost }) => {
  const { theme, toggleTheme } = useTheme();
  const { isAuthenticated } = useAuth();

  return (
    <header className="sticky top-0 z-50 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center h-16 gap-4">
          {/* Left: Mobile Menu Toggle and Logo */}
          <div className="flex items-center gap-2 sm:gap-4 flex-shrink-0">
            <button
              onClick={onMobileMenuToggle}
              className="lg:hidden p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 active:bg-gray-200 dark:active:bg-gray-700 min-w-[44px] min-h-[44px] flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-gray-900"
              aria-label="Toggle mobile menu"
              aria-expanded={false}
            >
              <svg className="w-6 h-6 text-gray-700 dark:text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>

            <Link to="/" className="flex items-center gap-2">
              <svg
                className="w-8 h-8 text-blue-600 dark:text-blue-400"
                viewBox="0 0 48 48"
                fill="none"
                aria-label="The Arena Hive"
              >
                {/* Football Stadium/Arena Icon */}
                {/* Outer stadium structure */}
                <path
                  d="M4 16 L4 32 L8 34 L8 14 L4 16 Z M44 16 L44 32 L40 34 L40 14 L44 16 Z"
                  fill="currentColor"
                  opacity="0.3"
                />
                {/* Main stadium bowl */}
                <rect
                  x="8"
                  y="12"
                  width="32"
                  height="24"
                  rx="2"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  fill="none"
                />
                {/* Football field markings */}
                <line x1="24" y1="12" x2="24" y2="36" stroke="currentColor" strokeWidth="1.5" opacity="0.6" />
                <circle cx="24" cy="24" r="4" stroke="currentColor" strokeWidth="1.5" fill="none" opacity="0.6" />
                {/* Goal areas */}
                <path d="M14 18 Q14 24 14 30" stroke="currentColor" strokeWidth="1.5" fill="none" opacity="0.6" />
                <path d="M34 18 Q34 24 34 30" stroke="currentColor" strokeWidth="1.5" fill="none" opacity="0.6" />
                {/* Stadium lights/towers */}
                <circle cx="12" cy="10" r="2" fill="currentColor" opacity="0.4" />
                <circle cx="36" cy="10" r="2" fill="currentColor" opacity="0.4" />
              </svg>
            </Link>
          </div>

          {/* Center: Desktop Search Bar - Wider and Centered */}
          <div className="hidden md:flex flex-1 justify-center max-w-2xl mx-auto">
            <div className="w-full max-w-xl">
              <SearchBar />
            </div>
          </div>

          {/* Spacer for mobile to push items right */}
          <div className="flex-1 md:hidden"></div>

          {/* Right: Actions */}
          <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 active:bg-gray-200 dark:active:bg-gray-700 min-w-[44px] min-h-[44px] flex items-center justify-center flex-shrink-0 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-gray-900"
              aria-label="Toggle theme"
            >
              {theme === 'light' ? (
                <svg className="w-5 h-5 sm:w-6 sm:h-6 text-gray-700 dark:text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                </svg>
              ) : (
                <svg className="w-5 h-5 sm:w-6 sm:h-6 text-gray-700 dark:text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
              )}
            </button>

            {isAuthenticated ? (
              <>
                {/* Quick Actions Menu */}
                <QuickActionsMenu onCreatePost={onCreatePost} />

                {/* Notifications */}
                <NotificationBell />

                {/* User Menu */}
                <UserMenu />
              </>
            ) : (
              <>
                {/* Sign In Button */}
                <Link to="/login" className="hidden sm:block">
                  <Button variant="outline" size="sm">
                    Sign In
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Mobile Search Bar */}
        <div className="md:hidden pb-3">
          <SearchBar isMobile={true} />
        </div>
      </div>
    </header>
  );
};

export default Header;
