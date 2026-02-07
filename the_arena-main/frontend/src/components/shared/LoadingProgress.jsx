import { useEffect, useState } from 'react';

/**
 * LoadingProgress Component
 * 
 * Shows a progress bar at the top of the page during navigation or data loading.
 * Provides visual feedback for async operations.
 * 
 * Requirements: 1.4 - Show loading indicators for interactions
 */
const LoadingProgress = ({ isLoading, duration = 300 }) => {
  const [progress, setProgress] = useState(0);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (isLoading) {
      setIsVisible(true);
      setProgress(0);

      // Simulate progress
      const interval = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 90) {
            clearInterval(interval);
            return 90;
          }
          return prev + 10;
        });
      }, duration / 10);

      return () => clearInterval(interval);
    } else {
      // Complete the progress bar
      setProgress(100);
      
      // Hide after animation completes
      const timeout = setTimeout(() => {
        setIsVisible(false);
        setProgress(0);
      }, 200);

      return () => clearTimeout(timeout);
    }
  }, [isLoading, duration]);

  if (!isVisible) return null;

  return (
    <div
      className="fixed top-0 left-0 right-0 z-50 h-1 bg-gray-200 dark:bg-gray-800"
      role="progressbar"
      aria-valuenow={progress}
      aria-valuemin="0"
      aria-valuemax="100"
    >
      <div
        className="h-full bg-gradient-to-r from-primary-500 to-accent-500 transition-all duration-200 ease-out"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
};

export default LoadingProgress;
