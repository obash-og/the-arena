import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import Avatar from "../shared/Avatar";
import Badge from "../shared/Badge";

const UserMenu = () => {
  const { user, logout, isCommunityManager, isStaff } = useAuth();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const menuRef = useRef(null);
  const triggerRef = useRef(null);
  const menuItemsRef = useRef([]);

  // Close menu on click outside or escape key
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsOpen(false);
        setFocusedIndex(-1);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        setFocusedIndex(-1);
        // Return focus to trigger button
        triggerRef.current?.focus();
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleEscape);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  // Focus first menu item when menu opens
  useEffect(() => {
    if (isOpen && menuItemsRef.current[0]) {
      setFocusedIndex(0);
      menuItemsRef.current[0]?.focus();
    }
  }, [isOpen]);

  const handleLogout = () => {
    logout();
    navigate("/login");
    setIsOpen(false);
  };

  const handleNavigation = (path) => {
    navigate(path);
    setIsOpen(false);
  };

  const handleKeyDown = (event, action) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      action();
    }
  };

  // Handle arrow key navigation in menu
  const handleMenuKeyDown = (event, index) => {
    const totalItems = menuItemsRef.current.length;

    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        const nextIndex = (index + 1) % totalItems;
        setFocusedIndex(nextIndex);
        menuItemsRef.current[nextIndex]?.focus();
        break;

      case "ArrowUp":
        event.preventDefault();
        const prevIndex = (index - 1 + totalItems) % totalItems;
        setFocusedIndex(prevIndex);
        menuItemsRef.current[prevIndex]?.focus();
        break;

      case "Home":
        event.preventDefault();
        setFocusedIndex(0);
        menuItemsRef.current[0]?.focus();
        break;

      case "End":
        event.preventDefault();
        const lastIndex = totalItems - 1;
        setFocusedIndex(lastIndex);
        menuItemsRef.current[lastIndex]?.focus();
        break;

      case "Tab":
        // Allow tab to close menu and move to next element
        setIsOpen(false);
        setFocusedIndex(-1);
        break;

      default:
        break;
    }
  };

  // Profile & Settings section
  const profileItems = [
    {
      label: "My Profile",
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
          />
        </svg>
      ),
      onClick: () => handleNavigation("/profile"),
    },
    {
      label: "My Stats",
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
          />
        </svg>
      ),
      onClick: () => handleNavigation("/stats"),
    },
    {
      label: "Settings",
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
          />
        </svg>
      ),
      onClick: () => handleNavigation("/settings"),
    },
    {
      label: "Fan-Cam",
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z M15 13a3 3 0 11-6 0 3 3 0 016 0z"
          />
        </svg>
      ),
      onClick: () => handleNavigation("/fancam"),
    },
    {
      label: "Feedback",
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"
          />
        </svg>
      ),
      onClick: () => handleNavigation("/feedback"),
    },
  ];

  // Management section (conditional)
  const managementItems = [];
  if (isCommunityManager()) {
    managementItems.push({
      label: "Manage Communities",
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
          />
        </svg>
      ),
      onClick: () => handleNavigation("/manage/communities"),
    });
  }
  if (isStaff()) {
    managementItems.push({
      label: "Manage Predictions",
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
          />
        </svg>
      ),
      onClick: () => handleNavigation("/manage/predictions"),
    });
  }

  // Account section
  const accountItems = [
    {
      label: "Logout",
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
          />
        </svg>
      ),
      onClick: handleLogout,
    },
  ];

  // Combine all menu items for keyboard navigation
  const allMenuItems = [...profileItems, ...managementItems, ...accountItems];

  return (
    <div className="relative" ref={menuRef}>
      {/* Trigger Button */}
      <button
        ref={triggerRef}
        onClick={() => setIsOpen(!isOpen)}
        onKeyDown={(e) => handleKeyDown(e, () => setIsOpen(!isOpen))}
        className="flex items-center gap-1 sm:gap-2 p-1 sm:p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 active:bg-gray-200 dark:active:bg-gray-700 min-h-[44px] transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-gray-900"
        aria-label="User menu"
        aria-haspopup="true"
        aria-expanded={isOpen}
      >
        <Avatar
          src={user?.profile_picture}
          alt={user?.full_name || user?.username || 'User'}
          fallback={user?.full_name || user?.username || 'User'}
          size="sm"
        />
        {(user?.full_name || user?.username) && (
          <span className="hidden md:block text-sm font-medium text-gray-900 dark:text-white max-w-[100px] truncate">
            {user.full_name || user.username}
          </span>
        )}
        <svg
          className={`hidden md:block w-4 h-4 transition-transform ${
            isOpen ? "rotate-180" : ""
          }`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 9l-7 7-7-7"
          />
        </svg>
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div
          className="absolute right-0 mt-2 w-64 bg-white dark:bg-gray-900 rounded-lg shadow-lg border border-gray-200 dark:border-gray-800 z-50"
          role="menu"
          aria-orientation="vertical"
        >
          {/* User Info Header */}
          <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-800">
            <div className="flex items-center gap-3">
              <Avatar
                src={user?.profile_picture}
                alt={user?.full_name || user?.username || 'User'}
                fallback={user?.full_name || user?.username || 'User'}
                size="lg"
              />
              <div className="flex-1 min-w-0">
                {(user?.full_name || user?.username) && (
                  <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                    {user.full_name || user.username}
                  </p>
                )}
                {user?.current_badge && (
                  <div className="mt-1">
                    <Badge
                      tier={user.current_badge}
                      size="sm"
                      showLabel={false}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Profile & Settings Section */}
          <div className="py-2">
            <div className="px-3 py-1">
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Profile & Settings
              </p>
            </div>
            {profileItems.map((item, index) => (
              <button
                key={index}
                ref={(el) => (menuItemsRef.current[index] = el)}
                onClick={item.onClick}
                onKeyDown={(e) => {
                  handleMenuKeyDown(e, index);
                  handleKeyDown(e, item.onClick);
                }}
                className="w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors flex items-center gap-3 focus:outline-none focus:bg-gray-100 dark:focus:bg-gray-800 focus:ring-2 focus:ring-inset focus:ring-blue-500"
                role="menuitem"
                tabIndex={-1}
              >
                <span className="flex-shrink-0 text-gray-500 dark:text-gray-400">
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </button>
            ))}
          </div>

          {/* Management Section (Conditional) */}
          {managementItems.length > 0 && (
            <>
              <div className="border-t border-gray-200 dark:border-gray-800" />
              <div className="py-2">
                <div className="px-3 py-1">
                  <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Management
                  </p>
                </div>
                {managementItems.map((item, index) => {
                  const itemIndex = profileItems.length + index;
                  return (
                    <button
                      key={index}
                      ref={(el) => (menuItemsRef.current[itemIndex] = el)}
                      onClick={item.onClick}
                      onKeyDown={(e) => {
                        handleMenuKeyDown(e, itemIndex);
                        handleKeyDown(e, item.onClick);
                      }}
                      className="w-full text-left px-4 py-2 text-sm text-blue-600 dark:text-blue-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors flex items-center gap-3 font-semibold focus:outline-none focus:bg-gray-100 dark:focus:bg-gray-800 focus:ring-2 focus:ring-inset focus:ring-blue-500"
                      role="menuitem"
                      tabIndex={-1}
                    >
                      <span className="flex-shrink-0">{item.icon}</span>
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {/* Account Section */}
          <div className="border-t border-gray-200 dark:border-gray-800" />
          <div className="py-2">
            {accountItems.map((item, index) => {
              const itemIndex = profileItems.length + managementItems.length + index;
              return (
                <button
                  key={index}
                  ref={(el) => (menuItemsRef.current[itemIndex] = el)}
                  onClick={item.onClick}
                  onKeyDown={(e) => {
                    handleMenuKeyDown(e, itemIndex);
                    handleKeyDown(e, item.onClick);
                  }}
                  className="w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors flex items-center gap-3 focus:outline-none focus:bg-gray-100 dark:focus:bg-gray-800 focus:ring-2 focus:ring-inset focus:ring-blue-500"
                  role="menuitem"
                  tabIndex={-1}
                >
                  <span className="flex-shrink-0 text-gray-500 dark:text-gray-400">
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default UserMenu;
