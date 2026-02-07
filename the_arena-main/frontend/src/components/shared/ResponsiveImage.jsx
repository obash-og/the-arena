import { useState, useEffect, useRef } from 'react';
import useResponsive from '../../hooks/useResponsive';
import ImageViewer from './ImageViewer';

/**
 * ResponsiveImage component with lazy loading, progressive loading, and WebP support
 * 
 * Features:
 * - Lazy loading with Intersection Observer (200px before viewport)
 * - Responsive image sizes with srcset
 * - WebP format with JPEG/PNG fallback
 * - Progressive loading (low-res to high-res)
 * - Blur-up placeholder technique
 * - Aspect ratio maintenance to prevent layout shift
 * - Click to view full-size image in highest quality
 * 
 * @param {string|object} src - Image source URL or sizes object with multiple resolutions
 * @param {string} alt - Alt text for accessibility
 * @param {object} sizes - Object containing different image sizes and formats
 *   Example: { 
 *     thumbnail: { jpeg: 'url', webp: 'url' },
 *     small: { jpeg: 'url', webp: 'url' },
 *     medium: { jpeg: 'url', webp: 'url' },
 *     large: { jpeg: 'url', webp: 'url' }
 *   }
 * @param {string} className - Additional CSS classes
 * @param {string} sizesAttr - Responsive sizes attribute for srcset
 * @param {boolean} lazy - Enable lazy loading (default: true)
 * @param {string|number} aspectRatio - CSS aspect-ratio value (e.g., '16/9', 1.5)
 * @param {string} objectFit - CSS object-fit value (default: 'cover')
 * @param {boolean} progressive - Enable progressive loading (default: true)
 * @param {boolean} blurUp - Enable blur-up placeholder (default: true)
 * @param {string} placeholder - Tiny base64 placeholder image for blur-up
 * @param {boolean} clickToView - Enable click to view full-size image (default: true)
 */
const ResponsiveImage = ({
  src,
  alt,
  sizes = null,
  className = '',
  sizesAttr,
  lazy = true,
  aspectRatio = null,
  objectFit = 'cover',
  progressive = true,
  blurUp = true,
  placeholder = null,
  clickToView = true,
  onLoad,
  onError,
  ...props
}) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [isInView, setIsInView] = useState(!lazy);
  const [hasError, setHasError] = useState(false);
  const [lowResLoaded, setLowResLoaded] = useState(false);
  const [showViewer, setShowViewer] = useState(false);
  const imgRef = useRef(null);
  const { isMobile, isTablet } = useResponsive();

  // Intersection Observer for lazy loading - 200px before viewport
  useEffect(() => {
    if (!lazy || !imgRef.current) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsInView(true);
            observer.disconnect();
          }
        });
      },
      {
        rootMargin: '200px', // Load 200px before entering viewport (Requirement 4.2)
        threshold: 0.01
      }
    );

    observer.observe(imgRef.current);

    return () => {
      if (imgRef.current) {
        observer.unobserve(imgRef.current);
      }
    };
  }, [lazy]);

  const handleLoad = (e) => {
    setIsLoaded(true);
    if (onLoad) onLoad(e);
  };

  const handleError = (e) => {
    setHasError(true);
    if (onError) onError(e);
  };

  const handleLowResLoad = () => {
    setLowResLoaded(true);
  };

  // Generate srcset for different sizes (Requirement 2.1, 2.2)
  const generateSrcSet = (format = 'jpeg') => {
    if (!sizes || typeof sizes !== 'object' || Object.keys(sizes).length === 0) {
      return '';
    }
    
    const srcsetParts = [];
    
    // Add different sizes with their widths
    if (sizes.thumbnail?.[format]) {
      srcsetParts.push(`${sizes.thumbnail[format]} 150w`);
    }
    if (sizes.small?.[format]) {
      srcsetParts.push(`${sizes.small[format]} 400w`);
    }
    if (sizes.medium?.[format]) {
      srcsetParts.push(`${sizes.medium[format]} 800w`);
    }
    if (sizes.large?.[format]) {
      srcsetParts.push(`${sizes.large[format]} 1200w`);
    }
    
    return srcsetParts.join(', ');
  };

  // Generate responsive sizes attribute if not provided
  const responsiveSizes = sizesAttr || (
    isMobile 
      ? '100vw' 
      : isTablet 
      ? '50vw' 
      : '33vw'
  );

  // Determine the source URL (handle both string and object formats)
  const getSourceUrl = () => {
    if (typeof src === 'string') {
      return src;
    }
    // If sizes object is provided, use medium JPEG as default
    if (sizes?.medium?.jpeg) {
      return sizes.medium.jpeg;
    }
    if (sizes?.small?.jpeg) {
      return sizes.small.jpeg;
    }
    return '';
  };

  // Get low-res placeholder for progressive loading
  const getLowResUrl = () => {
    if (placeholder) return placeholder;
    if (sizes?.thumbnail?.jpeg) return sizes.thumbnail.jpeg;
    return null;
  };

  const sourceUrl = getSourceUrl();
  const lowResUrl = getLowResUrl();
  const hasWebP = sizes && (sizes.small?.webp || sizes.medium?.webp || sizes.large?.webp);
  const hasMultipleSizes = sizes && Object.keys(sizes).length > 0;

  // Container styles with aspect ratio to prevent layout shift (Requirement 4.5, 9.2)
  const containerStyle = {
    backgroundColor: '#f3f4f6',
    ...(aspectRatio && { aspectRatio: aspectRatio.toString() })
  };

  const handleImageClick = (e) => {
    if (clickToView && !hasError) {
      e.stopPropagation();
      setShowViewer(true);
    }
  };

  return (
    <>
      <div 
        ref={imgRef}
        className={`responsive-image-wrapper relative overflow-hidden ${clickToView && !hasError ? 'cursor-pointer' : ''} ${className}`}
        style={containerStyle}
        onClick={handleImageClick}
        role={clickToView ? 'button' : undefined}
        tabIndex={clickToView ? 0 : undefined}
        onKeyDown={clickToView ? (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleImageClick(e);
          }
        } : undefined}
        aria-label={clickToView ? `View full size: ${alt}` : undefined}
      >
      {/* Blur-up placeholder (Task 5.3) */}
      {blurUp && lowResUrl && !isLoaded && isInView && (
        <img
          src={lowResUrl}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full blur-sm scale-110 transition-opacity duration-300"
          style={{ 
            objectFit,
            opacity: lowResLoaded ? 1 : 0
          }}
          onLoad={handleLowResLoad}
        />
      )}

      {/* Loading placeholder (Requirement 4.3) */}
      {!isLoaded && !hasError && (!blurUp || !lowResLoaded) && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-200 dark:bg-gray-800 animate-pulse">
          <svg 
            className="w-12 h-12 text-gray-400 dark:text-gray-600" 
            fill="none" 
            stroke="currentColor" 
            viewBox="0 0 24 24"
          >
            <path 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              strokeWidth={2} 
              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" 
            />
          </svg>
        </div>
      )}

      {/* Error state (Requirement 4.4) */}
      {hasError && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-200 dark:bg-gray-800">
          <div className="text-center">
            <svg 
              className="w-12 h-12 text-gray-400 dark:text-gray-600 mx-auto mb-2" 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                strokeWidth={2} 
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" 
              />
            </svg>
            <p className="text-sm text-gray-500 dark:text-gray-400">Failed to load image</p>
          </div>
        </div>
      )}

      {/* Actual image with picture element for WebP support (Requirements 3.1-3.5) */}
      {isInView && sourceUrl && !hasError && (
        <picture>
          {/* WebP sources with srcset (Requirement 3.2) */}
          {hasWebP && hasMultipleSizes && (
            <source
              type="image/webp"
              srcSet={generateSrcSet('webp')}
              sizes={responsiveSizes}
            />
          )}
          
          {/* JPEG/PNG fallback with srcset (Requirement 3.3) */}
          {hasMultipleSizes && (
            <source
              type="image/jpeg"
              srcSet={generateSrcSet('jpeg')}
              sizes={responsiveSizes}
            />
          )}
          
          {/* Fallback img element */}
          <img
            src={sourceUrl}
            alt={alt}
            loading={lazy ? 'lazy' : 'eager'}
            sizes={hasMultipleSizes ? responsiveSizes : undefined}
            srcSet={hasMultipleSizes ? generateSrcSet('jpeg') : undefined}
            onLoad={handleLoad}
            onError={handleError}
            className={`responsive-image w-full h-full transition-opacity duration-300 ${
              isLoaded ? 'opacity-100' : 'opacity-0'
            }`}
            style={{ objectFit }}
            {...props}
          />
        </picture>
      )}

      {/* Zoom indicator overlay */}
      {clickToView && isLoaded && !hasError && (
        <div className="absolute top-2 right-2 p-1.5 rounded-full bg-black bg-opacity-50 text-white opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
          <svg 
            className="w-4 h-4" 
            fill="none" 
            stroke="currentColor" 
            viewBox="0 0 24 24"
          >
            <path 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              strokeWidth={2} 
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v6m3-3H7" 
            />
          </svg>
        </div>
      )}
      </div>

      {/* Image Viewer Modal */}
      <ImageViewer
        isOpen={showViewer}
        onClose={() => setShowViewer(false)}
        src={src}
        sizes={sizes}
        alt={alt}
      />
    </>
  );
};

export default ResponsiveImage;
