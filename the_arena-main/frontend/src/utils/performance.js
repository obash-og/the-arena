/**
 * Performance Monitoring Utilities
 * 
 * Utilities for monitoring and optimizing application performance.
 * 
 * Requirements: 1.4 - Optimize initial load time
 */

/**
 * Measure page load performance
 */
export const measurePageLoad = () => {
  if (!window.performance || !window.performance.timing) {
    return null;
  }

  const timing = window.performance.timing;
  const metrics = {
    // Time to first byte
    ttfb: timing.responseStart - timing.requestStart,
    
    // DOM content loaded
    domContentLoaded: timing.domContentLoadedEventEnd - timing.navigationStart,
    
    // Full page load
    pageLoad: timing.loadEventEnd - timing.navigationStart,
    
    // DNS lookup
    dnsLookup: timing.domainLookupEnd - timing.domainLookupStart,
    
    // TCP connection
    tcpConnection: timing.connectEnd - timing.connectStart,
    
    // Server response
    serverResponse: timing.responseEnd - timing.requestStart,
    
    // DOM processing
    domProcessing: timing.domComplete - timing.domLoading,
  };

  return metrics;
};

/**
 * Measure component render time
 */
export const measureRender = (componentName, callback) => {
  const startTime = performance.now();
  
  const result = callback();
  
  const endTime = performance.now();
  const renderTime = endTime - startTime;
  
  if (renderTime > 16) { // More than one frame (60fps)
    console.warn(`${componentName} render took ${renderTime.toFixed(2)}ms`);
  }
  
  return result;
};

/**
 * Create a performance mark
 */
export const mark = (name) => {
  if (window.performance && window.performance.mark) {
    window.performance.mark(name);
  }
};

/**
 * Measure time between two marks
 */
export const measure = (name, startMark, endMark) => {
  if (window.performance && window.performance.measure) {
    try {
      window.performance.measure(name, startMark, endMark);
      const measure = window.performance.getEntriesByName(name)[0];
      return measure.duration;
    } catch (error) {
      console.error('Performance measurement failed:', error);
      return null;
    }
  }
  return null;
};

/**
 * Get all performance entries
 */
export const getPerformanceEntries = () => {
  if (window.performance && window.performance.getEntries) {
    return window.performance.getEntries();
  }
  return [];
};

/**
 * Clear performance marks and measures
 */
export const clearPerformance = () => {
  if (window.performance) {
    if (window.performance.clearMarks) {
      window.performance.clearMarks();
    }
    if (window.performance.clearMeasures) {
      window.performance.clearMeasures();
    }
  }
};

/**
 * Monitor long tasks (tasks that block the main thread for >50ms)
 */
export const monitorLongTasks = (callback) => {
  if ('PerformanceObserver' in window) {
    try {
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.duration > 50) {
            callback({
              name: entry.name,
              duration: entry.duration,
              startTime: entry.startTime,
            });
          }
        }
      });

      observer.observe({ entryTypes: ['longtask'] });
      return observer;
    } catch (error) {
      console.error('Long task monitoring not supported:', error);
    }
  }
  return null;
};

/**
 * Monitor First Contentful Paint (FCP)
 */
export const monitorFCP = (callback) => {
  if ('PerformanceObserver' in window) {
    try {
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.name === 'first-contentful-paint') {
            callback(entry.startTime);
            observer.disconnect();
          }
        }
      });

      observer.observe({ entryTypes: ['paint'] });
      return observer;
    } catch (error) {
      console.error('FCP monitoring not supported:', error);
    }
  }
  return null;
};

/**
 * Monitor Largest Contentful Paint (LCP)
 */
export const monitorLCP = (callback) => {
  if ('PerformanceObserver' in window) {
    try {
      const observer = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const lastEntry = entries[entries.length - 1];
        callback(lastEntry.startTime);
      });

      observer.observe({ entryTypes: ['largest-contentful-paint'] });
      return observer;
    } catch (error) {
      console.error('LCP monitoring not supported:', error);
    }
  }
  return null;
};

/**
 * Monitor Cumulative Layout Shift (CLS)
 */
export const monitorCLS = (callback) => {
  if ('PerformanceObserver' in window) {
    try {
      let clsScore = 0;
      
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (!entry.hadRecentInput) {
            clsScore += entry.value;
            callback(clsScore);
          }
        }
      });

      observer.observe({ entryTypes: ['layout-shift'] });
      return observer;
    } catch (error) {
      console.error('CLS monitoring not supported:', error);
    }
  }
  return null;
};

/**
 * Get Web Vitals metrics
 */
export const getWebVitals = () => {
  const vitals = {
    fcp: null,
    lcp: null,
    cls: null,
    fid: null,
    ttfb: null,
  };

  // Monitor FCP
  monitorFCP((time) => {
    vitals.fcp = time;
  });

  // Monitor LCP
  monitorLCP((time) => {
    vitals.lcp = time;
  });

  // Monitor CLS
  monitorCLS((score) => {
    vitals.cls = score;
  });

  // Get TTFB
  const timing = window.performance?.timing;
  if (timing) {
    vitals.ttfb = timing.responseStart - timing.requestStart;
  }

  return vitals;
};

/**
 * Log performance metrics to console (development only)
 */
export const logPerformanceMetrics = () => {
  if (import.meta.env.DEV) {
    const metrics = measurePageLoad();
    if (metrics) {
      console.group('Performance Metrics');
      console.table(metrics);
      console.groupEnd();
    }

    const vitals = getWebVitals();
    console.group('Web Vitals');
    console.table(vitals);
    console.groupEnd();
  }
};
