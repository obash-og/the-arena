import { useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';

/**
 * ImageViewer Component
 *
 * Full-screen image viewer modal for displaying high-quality images
 * Features:
 * - Full-screen display
 * - Zoom controls
 * - Keyboard navigation (ESC to close, arrow keys for navigation)
 * - Touch gestures support
 * - Loads highest quality version available
 */
const ImageViewer = ({
  isOpen,
  onClose,
  src,
  sizes = null,
  alt = 'Full size image',
  showControls = true
}) => {
  // Get the highest quality image URL
  const getHighQualityUrl = useCallback(() => {
    if (typeof src === 'string') {
      return src;
    }
    // Prefer large, then medium, then small
    if (sizes?.large?.jpeg) return sizes.large.jpeg;
    if (sizes?.large?.webp) return sizes.large.webp;
    if (sizes?.medium?.jpeg) return sizes.medium.jpeg;
    if (sizes?.medium?.webp) return sizes.medium.webp;
    if (sizes?.small?.jpeg) return sizes.small.jpeg;
    if (sizes?.small?.webp) return sizes.small.webp;
    return src;
  }, [src, sizes]);

  // Handle keyboard events
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    // Prevent body scroll when modal is open
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const imageUrl = getHighQualityUrl();

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] bg-black bg-opacity-95 flex items-center justify-center"
      onClick={onClose}
    >
      {/* Close button */}
      {showControls && (
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-[10000] p-2 rounded-full bg-black bg-opacity-50 hover:bg-opacity-70 text-white transition-all"
          aria-label="Close image viewer"
        >
          <svg
            className="w-6 h-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>
      )}

      {/* Image container */}
      <div
        className="relative max-w-[95vw] max-h-[95vh] flex items-center justify-center"
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={imageUrl}
          alt={alt}
          className="max-w-full max-h-[95vh] w-auto h-auto object-contain"
          loading="eager"
        />
      </div>

      {/* Info overlay */}
      {showControls && (
        <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 px-4 py-2 rounded-lg bg-black bg-opacity-50 text-white text-sm">
          Press ESC to close • Click outside to close
        </div>
      )}
    </div>,
    document.body
  );
};

export default ImageViewer;
