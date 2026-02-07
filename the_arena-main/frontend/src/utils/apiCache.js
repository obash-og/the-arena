/**
 * Simple in-memory cache for API responses
 * Implements request deduplication and TTL-based caching
 */

class ApiCache {
  constructor() {
    this.cache = new Map();
    this.pendingRequests = new Map();
    this.defaultTTL = 5 * 60 * 1000; // 5 minutes default TTL
  }

  /**
   * Generate cache key from request config
   */
  generateKey(method, url, params = {}) {
    const sortedParams = Object.keys(params)
      .sort()
      .reduce((acc, key) => {
        acc[key] = params[key];
        return acc;
      }, {});
    
    return `${method}:${url}:${JSON.stringify(sortedParams)}`;
  }

  /**
   * Get cached response if valid
   */
  get(key) {
    const cached = this.cache.get(key);
    
    if (!cached) {
      return null;
    }

    // Check if cache is still valid
    if (Date.now() > cached.expiresAt) {
      this.cache.delete(key);
      return null;
    }

    return cached.data;
  }

  /**
   * Set cache entry with TTL
   */
  set(key, data, ttl = this.defaultTTL) {
    this.cache.set(key, {
      data,
      expiresAt: Date.now() + ttl,
    });
  }

  /**
   * Invalidate cache entry
   */
  invalidate(key) {
    this.cache.delete(key);
  }

  /**
   * Invalidate all cache entries matching a pattern
   */
  invalidatePattern(pattern) {
    const regex = new RegExp(pattern);
    
    for (const key of this.cache.keys()) {
      if (regex.test(key)) {
        this.cache.delete(key);
      }
    }
  }

  /**
   * Clear all cache
   */
  clear() {
    this.cache.clear();
    this.pendingRequests.clear();
  }

  /**
   * Get or set pending request (for deduplication)
   */
  getPendingRequest(key) {
    return this.pendingRequests.get(key);
  }

  /**
   * Set pending request
   */
  setPendingRequest(key, promise) {
    this.pendingRequests.set(key, promise);
    
    // Clean up after request completes
    promise.finally(() => {
      this.pendingRequests.delete(key);
    });
  }

  /**
   * Get cache statistics
   */
  getStats() {
    return {
      size: this.cache.size,
      pendingRequests: this.pendingRequests.size,
    };
  }
}

// Export singleton instance
export const apiCache = new ApiCache();

/**
 * Cache configuration for different endpoints
 * TTL in milliseconds
 */
export const CACHE_CONFIG = {
  // User data - cache for 5 minutes
  'GET:/users/profile/': 5 * 60 * 1000,
  'GET:/users/': 5 * 60 * 1000,
  
  // Communities - cache for 10 minutes
  'GET:/communities/': 10 * 60 * 1000,
  'GET:/communities/my-communities/': 5 * 60 * 1000,
  
  // Leaderboards - cache for 2 minutes
  'GET:/gamification/leaderboards/global/': 2 * 60 * 1000,
  'GET:/gamification/leaderboards/league/': 2 * 60 * 1000,
  
  // Trending hashtags - cache for 5 minutes
  'GET:/hashtags/trending/': 5 * 60 * 1000,
  
  // Game weeks - cache for 10 minutes
  'GET:/gamification/gameweeks/current/': 10 * 60 * 1000,
  'GET:/gamification/gameweeks/': 10 * 60 * 1000,
  
  // Badges - cache for 30 minutes
  'GET:/badges/': 30 * 60 * 1000,
};

/**
 * Get TTL for a specific endpoint
 */
export const getCacheTTL = (method, url) => {
  // Try exact match first
  const exactKey = `${method}:${url}`;
  if (CACHE_CONFIG[exactKey]) {
    return CACHE_CONFIG[exactKey];
  }
  
  // Try pattern match
  for (const [pattern, ttl] of Object.entries(CACHE_CONFIG)) {
    if (url.includes(pattern.split(':')[1])) {
      return ttl;
    }
  }
  
  // Return null if endpoint should not be cached
  return null;
};

/**
 * Check if endpoint should be cached
 */
export const shouldCache = (method, url) => {
  // Only cache GET requests
  if (method !== 'GET') {
    return false;
  }
  
  // Check if endpoint has cache config
  return getCacheTTL(method, url) !== null;
};

/**
 * Invalidate cache for mutations
 * This helps keep cache fresh after create/update/delete operations
 */
export const invalidateCacheOnMutation = (method, url) => {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    // Invalidate related caches based on the endpoint
    if (url.includes('/posts')) {
      apiCache.invalidatePattern('GET:/posts');
    } else if (url.includes('/communities')) {
      apiCache.invalidatePattern('GET:/communities');
    } else if (url.includes('/predictions')) {
      apiCache.invalidatePattern('GET:/predictions');
      apiCache.invalidatePattern('GET:/leaderboards');
    } else if (url.includes('/users')) {
      apiCache.invalidatePattern('GET:/users');
    }
  }
};

export default apiCache;
