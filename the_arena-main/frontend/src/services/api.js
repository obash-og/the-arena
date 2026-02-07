import axios from "axios";
import {
  apiCache,
  shouldCache,
  getCacheTTL,
  invalidateCacheOnMutation,
} from "../utils/apiCache";
import { createErrorObject, logError } from "../utils/errorHandler";

// Create axios instance with base configuration
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8000/api",
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor - Add auth token and handle caching
api.interceptors.request.use(
  async (config) => {
    // Get token from localStorage
    const token = localStorage.getItem("authToken");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Handle caching for GET requests
    const method = config.method.toUpperCase();
    const url = config.url;
    const isAuthenticated = !!token;

    if (shouldCache(method, url)) {
      const cacheKey = apiCache.generateKey(method, url, config.params);

      // Check for cached response
      const cachedData = apiCache.get(cacheKey);
      if (cachedData) {
        // Return cached response
        config.adapter = () => {
          return Promise.resolve({
            data: cachedData,
            status: 200,
            statusText: "OK",
            headers: config.headers,
            config,
            request: {},
          });
        };
      } else {
        // Check for pending request (deduplication)
        const pendingRequest = apiCache.getPendingRequest(cacheKey);
        if (pendingRequest) {
          // Return the pending request instead of making a new one
          config.adapter = () => pendingRequest;
        } else {
          // Mark this request as pending and store auth status
          config.metadata = { cacheKey, isAuthenticated };
        }
      }
    }

    // Invalidate cache on mutations
    invalidateCacheOnMutation(method, url);

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

/**
 * Check if current page is a public page (doesn't require auth)
 */
const isPublicPage = () => {
  const publicPaths = [
    "/",
    "/feed",
    "/posts",
    "/communities",
    "/leaderboard",
    "/search",
    "/login",
    "/register",
  ];
  const currentPath = window.location.pathname;

  return publicPaths.some((path) => {
    if (path === "/") return currentPath === "/";
    return currentPath.startsWith(path);
  });
};

// Track if we're currently refreshing the token to avoid multiple refresh attempts
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });

  failedQueue = [];
};

// Response interceptor - Handle responses, caching, and errors
api.interceptors.response.use(
  (response) => {
    // Cache successful GET responses
    const config = response.config;
    const method = config.method.toUpperCase();
    const url = config.url;

    if (shouldCache(method, url) && config.metadata?.cacheKey) {
      const ttl = getCacheTTL(method, url);
      apiCache.set(config.metadata.cacheKey, response.data, ttl);
    }

    return response;
  },
  async (error) => {
    const originalRequest = error.config;
    const publicPage = isPublicPage();

    // Handle different error scenarios
    if (error.response) {
      // Server responded with error status
      const { status, data } = error.response;

      // Handle 401 errors with token refresh
      if (status === 401 && !originalRequest._retry) {
        // Check if this is a token_not_valid error
        const isTokenError =
          data?.code === "token_not_valid" ||
          data?.detail?.includes("token") ||
          data?.detail?.includes("Token");

        if (isTokenError && !publicPage) {
          const refreshToken = localStorage.getItem("refreshToken");

          // If we have a refresh token, try to refresh
          if (refreshToken) {
            if (isRefreshing) {
              // If already refreshing, queue this request
              return new Promise((resolve, reject) => {
                failedQueue.push({ resolve, reject });
              })
                .then((token) => {
                  originalRequest.headers.Authorization = `Bearer ${token}`;
                  return api(originalRequest);
                })
                .catch((err) => {
                  return Promise.reject(err);
                });
            }

            originalRequest._retry = true;
            isRefreshing = true;

            try {
              // Attempt to refresh the token
              const response = await axios.post(
                `${
                  import.meta.env.VITE_API_URL || "http://localhost:8000/api"
                }/auth/token/refresh/`,
                { refresh: refreshToken }
              );

              const { access } = response.data;

              // Update stored token
              localStorage.setItem("authToken", access);

              // Update the authorization header
              api.defaults.headers.common["Authorization"] = `Bearer ${access}`;
              originalRequest.headers.Authorization = `Bearer ${access}`;

              // Process queued requests
              processQueue(null, access);

              isRefreshing = false;

              // Retry the original request
              return api(originalRequest);
            } catch (refreshError) {
              // Refresh failed - clear auth and redirect to login
              processQueue(refreshError, null);
              isRefreshing = false;

              // Clear all auth data
              localStorage.removeItem("authToken");
              localStorage.removeItem("refreshToken");
              localStorage.removeItem("user");

              // Log the user out
              console.log("Token refresh failed. Logging out user.");

              // Redirect to login if not already there
              if (
                window.location.pathname !== "/login" &&
                window.location.pathname !== "/register"
              ) {
                window.location.href = "/login";
              }

              return Promise.reject(refreshError);
            }
          } else {
            // No refresh token - clear auth and redirect
            localStorage.removeItem("authToken");
            localStorage.removeItem("refreshToken");
            localStorage.removeItem("user");

            if (
              window.location.pathname !== "/login" &&
              window.location.pathname !== "/register"
            ) {
              window.location.href = "/login";
            }
          }
        }
      }

      // Create standardized error object
      const errorObj = createErrorObject(status, data, publicPage);

      // Log error for debugging
      logError(
        errorObj,
        `API ${error.config?.method?.toUpperCase()} ${error.config?.url}`
      );

      // Return standardized error object
      return Promise.reject(errorObj);
    } else if (error.request) {
      // Request made but no response received (network error)
      const errorObj = createErrorObject(0, null, publicPage);
      logError(errorObj, "Network Error");
      return Promise.reject(errorObj);
    } else {
      // Error in request setup
      const errorObj = {
        status: 0,
        type: "unknown",
        message:
          error.message || "An unexpected error occurred. Please try again.",
        details: null,
        isRetryable: false,
        timestamp: new Date().toISOString(),
      };
      logError(errorObj, "Request Setup Error");
      return Promise.reject(errorObj);
    }
  }
);

// Export as both default and named export for flexibility
export { api };
export default api;
