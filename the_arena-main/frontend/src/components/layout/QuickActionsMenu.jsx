import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { FiPlus } from "../shared/Icons";
import { getCurrentGameWeek } from "../../services/apiHelpers";

const QuickActionsMenu = ({ onCreatePost }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeGameWeek, setActiveGameWeek] = useState(null);
  const [, setFocusedIndex] = useState(-1);
  const menuRef = useRef(null);
  const triggerRef = useRef(null);
  const menuItemsRef = useRef([]);
  const navigate = useNavigate();

  // Fetch active game week on mount
  useEffect(() => {
    fetchActiveGameWeek();
  }, []);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () =>
        document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [isOpen]);

  // Close menu on escape key
  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        setFocusedIndex(-1);
        // Return focus to trigger button
        triggerRef.current?.focus();
      }
    };

    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
      return () => document.removeEventListener("keydown", handleEscape);
    }
  }, [isOpen]);

  // Focus first available menu item when menu opens
  useEffect(() => {
    if (isOpen) {
      const firstAvailableIndex = menuItemsRef.current.findIndex(
        (item) => item !== null
      );
      if (firstAvailableIndex >= 0) {
        setFocusedIndex(firstAvailableIndex);
        menuItemsRef.current[firstAvailableIndex]?.focus();
      }
    }
  }, [isOpen]);

  const fetchActiveGameWeek = async () => {
    try {
      const gameWeekData = await getCurrentGameWeek();
      setActiveGameWeek(gameWeekData);
    } catch (err) {
      console.error("Error fetching active game week:", err);
      setActiveGameWeek(null);
    }
  };

  const toggleMenu = () => {
    setIsOpen(!isOpen);
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      toggleMenu();
    }
  };

  // Handle arrow key navigation in menu
  const handleMenuKeyDown = (event, index, availableItems) => {
    const availableIndices = availableItems
      .map((item, idx) => (item.available ? idx : null))
      .filter((idx) => idx !== null);

    const currentPosition = availableIndices.indexOf(index);

    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        if (currentPosition < availableIndices.length - 1) {
          const nextIndex = availableIndices[currentPosition + 1];
          setFocusedIndex(nextIndex);
          menuItemsRef.current[nextIndex]?.focus();
        }
        break;

      case "ArrowUp":
        event.preventDefault();
        if (currentPosition > 0) {
          const prevIndex = availableIndices[currentPosition - 1];
          setFocusedIndex(prevIndex);
          menuItemsRef.current[prevIndex]?.focus();
        }
        break;

      case "Home":
        event.preventDefault();
        const firstIndex = availableIndices[0];
        setFocusedIndex(firstIndex);
        menuItemsRef.current[firstIndex]?.focus();
        break;

      case "End":
        event.preventDefault();
        const lastIndex = availableIndices[availableIndices.length - 1];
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

  const handleCreatePost = () => {
    setIsOpen(false);
    if (onCreatePost) {
      onCreatePost();
    }
  };

  const handleSubmitPredictions = () => {
    setIsOpen(false);
    navigate("/predictions");
  };

  const handleUploadFanCam = () => {
    setIsOpen(false);
    navigate("/fancam");
  };

  // Check if predictions are available
  const isPredictionsAvailable = () => {
    if (!activeGameWeek) return false;

    // Check if game week is published and not closed
    const isPublished = activeGameWeek.is_published !== false; // Default to true if not specified
    const isClosed = activeGameWeek.is_closed === true;
    const deadlinePassed = activeGameWeek.prediction_deadline
      ? new Date(activeGameWeek.prediction_deadline) < new Date()
      : false;

    return isPublished && !isClosed && !deadlinePassed;
  };

  const getPredictionsDisabledMessage = () => {
    if (!activeGameWeek) return "No active game week";
    if (!activeGameWeek.is_published) return "Game week not published yet";
    if (activeGameWeek.is_closed) return "Game week is closed";
    if (new Date(activeGameWeek.prediction_deadline) < new Date())
      return "Prediction deadline has passed";
    return "Predictions not available";
  };

  const actions = [
    {
      id: "create-post",
      label: "Create Post",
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
            d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
          />
        </svg>
      ),
      onClick: handleCreatePost,
      available: true,
    },
    {
      id: "submit-predictions",
      label: "Submit Predictions",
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
            d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z"
          />
        </svg>
      ),
      onClick: handleSubmitPredictions,
      available: isPredictionsAvailable(),
      disabledMessage: getPredictionsDisabledMessage(),
    },
    {
      id: "upload-fancam",
      label: "Upload Fan-Cam",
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
            d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
          />
        </svg>
      ),
      onClick: handleUploadFanCam,
      available: true,
    },
  ];

  return (
    <div className="relative" ref={menuRef}>
      {/* Trigger Button */}
      <button
        ref={triggerRef}
        onClick={toggleMenu}
        onKeyDown={handleKeyDown}
        className="px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white active:bg-blue-800 dark:active:bg-blue-700 min-w-[44px] min-h-[44px] flex items-center justify-center gap-2 transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-gray-900"
        aria-label="Quick actions"
        aria-haspopup="true"
        aria-expanded={isOpen}
      >
        <FiPlus className="w-5 h-5" />
        <span className="hidden sm:inline text-sm font-medium">Create</span>
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div
          className="fixed sm:absolute right-4 sm:right-0 mt-2 w-56 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 py-2 z-50 animate-fadeIn"
          role="menu"
          aria-orientation="vertical"
        >
          {actions.map((action, index) => (
            <div key={action.id}>
              {action.available ? (
                <button
                  ref={(el) => (menuItemsRef.current[index] = el)}
                  onClick={action.onClick}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      action.onClick();
                    }
                    handleMenuKeyDown(e, index, actions);
                  }}
                  className="w-full px-4 py-3 flex items-center gap-3 hover:bg-gray-100 dark:hover:bg-gray-700 text-left transition-colors duration-150 focus:outline-none focus:bg-gray-100 dark:focus:bg-gray-700 focus:ring-2 focus:ring-inset focus:ring-blue-500"
                  role="menuitem"
                  tabIndex={-1}
                >
                  <span className="text-gray-700 dark:text-gray-300">
                    {action.icon}
                  </span>
                  <span className="text-sm font-medium text-gray-900 dark:text-white">
                    {action.label}
                  </span>
                </button>
              ) : (
                <div className="relative group">
                  <div
                    role="menuitem"
                    aria-disabled="true"
                    className="w-full px-4 py-3 flex items-center gap-3 text-left opacity-50 cursor-not-allowed text-sm font-medium text-gray-500 dark:text-gray-400"
                  >
                    <span className="text-gray-400 dark:text-gray-500">
                      {action.icon}
                    </span>
                    {action.label}
                  </div>
                  {/* Tooltip */}
                  <div className="absolute left-0 right-0 top-full mt-1 px-4 py-2 bg-gray-900 dark:bg-gray-700 text-white text-xs rounded shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-50">
                    {action.disabledMessage}
                  </div>
                </div>
              )}
              {/* Divider between items */}
              {index < actions.length - 1 && (
                <div className="my-1 border-t border-gray-200 dark:border-gray-700" />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default QuickActionsMenu;
