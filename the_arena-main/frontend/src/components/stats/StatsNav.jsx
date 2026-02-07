import { Link, useLocation } from 'react-router-dom';

const StatsNav = ({ userId }) => {
  const location = useLocation();
  
  // Determine base path - if viewing another user's stats, include userId
  const basePath = userId ? `/stats/${userId}` : '/stats';
  
  const navItems = [
    {
      path: basePath,
      label: 'Overview',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
      ),
    },
    {
      path: `${basePath}/analytics`,
      label: 'Analytics',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
      ),
      requiresOwnProfile: true,
    },
    {
      path: `${basePath}/gameweeks`,
      label: 'Game Weeks',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      ),
      requiresOwnProfile: true,
    },
  ];

  // Check if current path matches (exact or starts with for nested routes)
  const isActive = (itemPath) => {
    if (itemPath === basePath) {
      // For overview, only match exact path
      return location.pathname === itemPath;
    }
    // For other tabs, match if path starts with the item path
    return location.pathname.startsWith(itemPath);
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md mb-6">
      <nav className="flex border-b border-gray-200 dark:border-gray-700 overflow-x-auto">
        {navItems.map((item) => {
          // Skip items that require own profile if viewing another user
          if (item.requiresOwnProfile && userId) {
            return null;
          }

          const active = isActive(item.path);

          return (
            <Link
              key={item.path}
              to={item.path}
              className={`
                flex items-center gap-2 px-6 py-4 text-sm font-medium whitespace-nowrap
                border-b-2 transition-colors
                ${
                  active
                    ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                    : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 hover:border-gray-300 dark:hover:border-gray-600'
                }
              `}
            >
              <span className={active ? 'text-blue-600 dark:text-blue-400' : ''}>
                {item.icon}
              </span>
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
};

export default StatsNav;
