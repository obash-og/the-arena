/**
 * Prefetch Utilities
 * 
 * Utilities for prefetching and caching public content to optimize initial load time.
 * 
 * Requirements: 1.4 - Optimize initial load time
 */

/**
 * Prefetch critical public content
 * This can be called on app initialization to warm up the cache
 */
export const prefetchPublicContent = async () => {
  // Only prefetch if user is not authenticated (public view)
  const token = localStorage.getItem('token');
  if (token) return;

  try {
    // Prefetch public feed (first page)
    const feedPromise = fetch('/api/posts/?page=1', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Prefetch public communities
    const communitiesPromise = fetch('/api/communities/', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Wait for both to complete
    await Promise.all([feedPromise, communitiesPromise]);
  } catch (error) {
    // Silently fail - prefetching is an optimization, not critical
    console.debug('Prefetch failed:', error);
  }
};

/**
 * Prefetch a specific route's data
 */
export const prefetchRoute = (url) => {
  const link = document.createElement('link');
  link.rel = 'prefetch';
  link.href = url;
  document.head.appendChild(link);
};

/**
 * Preload critical resources
 */
export const preloadCriticalResources = () => {
  // Preload fonts
  const fonts = [
    '/fonts/inter-var.woff2',
    // Add other critical fonts
  ];

  fonts.forEach((font) => {
    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'font';
    link.type = 'font/woff2';
    link.crossOrigin = 'anonymous';
    link.href = font;
    document.head.appendChild(link);
  });
};

/**
 * Implement resource hints for better performance
 */
export const addResourceHints = () => {
  const apiDomain = new URL(import.meta.env.VITE_API_URL || window.location.origin).origin;

  // DNS prefetch for API domain
  const dnsPrefetch = document.createElement('link');
  dnsPrefetch.rel = 'dns-prefetch';
  dnsPrefetch.href = apiDomain;
  document.head.appendChild(dnsPrefetch);

  // Preconnect to API domain
  const preconnect = document.createElement('link');
  preconnect.rel = 'preconnect';
  preconnect.href = apiDomain;
  document.head.appendChild(preconnect);
};

/**
 * Lazy load images using Intersection Observer
 */
export const setupLazyLoading = () => {
  if ('IntersectionObserver' in window) {
    const imageObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const img = entry.target;
          const src = img.getAttribute('data-src');
          if (src) {
            img.src = src;
            img.removeAttribute('data-src');
            observer.unobserve(img);
          }
        }
      });
    });

    // Observe all images with data-src attribute
    document.querySelectorAll('img[data-src]').forEach((img) => {
      imageObserver.observe(img);
    });

    return imageObserver;
  }
};

/**
 * Debounce function for performance optimization
 */
export const debounce = (func, wait) => {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
};

/**
 * Throttle function for performance optimization
 */
export const throttle = (func, limit) => {
  let inThrottle;
  return function executedFunction(...args) {
    if (!inThrottle) {
      func.apply(this, args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
};
