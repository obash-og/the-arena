import { useEffect } from "react";

/**
 * Custom hook to set the page title with the Arena icon
 * @param {string} pageTitle - The specific page title (e.g., "Dashboard", "Login")
 */
const usePageTitle = (pageTitle) => {
  useEffect(() => {
    const arenaIcon = "⚽";
    document.title = pageTitle
      ? `${arenaIcon} ${pageTitle}`
      : `${arenaIcon} The Arena Hive`;

    return () => {
      document.title = `${arenaIcon} The Arena Hive`;
    };
  }, [pageTitle]);
};

export default usePageTitle;
