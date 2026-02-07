/**
 * Centralized error handling utilities for public access
 * Task 24: Implement error handling for public access
 * Requirements: 3.1, 3.2, 3.3, 3.4
 */

/**
 * Error types for categorization
 */
export const ErrorType = {
  AUTHENTICATION: 'authentication',
  AUTHORIZATION: 'authorization',
  NETWORK: 'network',
  VALIDATION: 'validation',
  SERVER: 'server',
  NOT_FOUND: 'not_found',
  UNKNOWN: 'unknown',
};

/**
 * Categorize error based on status code
 * @param {number} status - HTTP status code
 * @returns {string} Error type
 */
export const categorizeError = (status) => {
  if (status === 401) return ErrorType.AUTHENTICATION;
  if (status === 403) return ErrorType.AUTHORIZATION;
  if (status === 404) return ErrorType.NOT_FOUND;
  if (status === 422 || status === 400) return ErrorType.VALIDATION;
  if (status >= 500) return ErrorType.SERVER;
  if (status === 0) return ErrorType.NETWORK;
  return ErrorType.UNKNOWN;
};

/**
 * Extract user-friendly error message from API response
 * Requirement: Display user-friendly error messages
 * 
 * @param {object} data - Error response data
 * @param {string} defaultMessage - Default message if none found
 * @returns {string} User-friendly error message
 */
export const extractErrorMessage = (data, defaultMessage = "An error occurred") => {
  // Handle string responses
  if (typeof data === 'string') {
    return data;
  }
  
  // Try different common error message formats
  if (data?.error) {
    if (typeof data.error === 'string') {
      return data.error;
    }
    if (data.error.message) {
      return data.error.message;
    }
  }
  
  if (data?.message) {
    return data.message;
  }
  
  if (data?.detail) {
    return data.detail;
  }
  
  // Handle validation errors (Django REST Framework format)
  if (data?.non_field_errors && Array.isArray(data.non_field_errors)) {
    return data.non_field_errors.join(', ');
  }
  
  // Handle field-specific errors
  if (typeof data === 'object' && data !== null) {
    const keys = Object.keys(data);
    if (keys.length > 0) {
      const firstKey = keys[0];
      const value = data[firstKey];
      
      if (Array.isArray(value)) {
        return `${firstKey}: ${value.join(', ')}`;
      }
      if (typeof value === 'string') {
        return `${firstKey}: ${value}`;
      }
    }
  }
  
  return defaultMessage;
};

/**
 * Get user-friendly message for 401 errors
 * Requirement: Handle 401 errors gracefully (show auth prompt)
 * 
 * @param {object} data - Error response data
 * @param {boolean} isPublicPage - Whether the error occurred on a public page
 * @returns {string} User-friendly message
 */
export const get401Message = (data, isPublicPage = false) => {
  if (isPublicPage) {
    return "Please sign in to perform this action.";
  }
  return extractErrorMessage(data, "Your session has expired. Please log in again.");
};

/**
 * Get user-friendly message for 403 errors
 * Requirement: Handle 403 errors for private content (show message)
 * 
 * @param {object} data - Error response data
 * @returns {string} User-friendly message
 */
export const get403Message = (data) => {
  const customMessage = extractErrorMessage(data);
  
  // Check if it's a private content error
  if (customMessage.toLowerCase().includes('private')) {
    return "This content is private. Please sign in or request access.";
  }
  
  return customMessage || "You don't have permission to access this content.";
};

/**
 * Get user-friendly message for network errors
 * Requirement: Handle network errors (show retry option)
 * 
 * @returns {string} User-friendly message
 */
export const getNetworkErrorMessage = () => {
  return "Unable to connect to the server. Please check your internet connection and try again.";
};

/**
 * Check if an error is retryable
 * Requirement: Handle network errors (show retry option)
 * 
 * @param {number} status - HTTP status code
 * @returns {boolean} Whether the error is retryable
 */
export const isRetryableError = (status) => {
  // Network errors (status 0) and server errors (5xx) are retryable
  return status === 0 || status >= 500;
};

/**
 * Sanitize error details to prevent exposing sensitive information
 * Requirement: Don't expose sensitive error details
 * 
 * @param {object} data - Error response data
 * @returns {object|null} Sanitized error details or null
 */
export const sanitizeErrorDetails = (data) => {
  if (!data || typeof data !== 'object') {
    return null;
  }
  
  // List of sensitive keys to exclude
  const sensitiveKeys = [
    'password',
    'token',
    'secret',
    'key',
    'authorization',
    'auth',
    'session',
    'cookie',
    'csrf',
  ];
  
  // Create a sanitized copy
  const sanitized = {};
  
  for (const [key, value] of Object.entries(data)) {
    // Skip sensitive keys
    const lowerKey = key.toLowerCase();
    if (sensitiveKeys.some(sensitive => lowerKey.includes(sensitive))) {
      continue;
    }
    
    // Include non-sensitive data
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
      sanitized[key] = value;
    } else if (Array.isArray(value)) {
      sanitized[key] = value;
    }
  }
  
  return Object.keys(sanitized).length > 0 ? sanitized : null;
};

/**
 * Create a standardized error object
 * 
 * @param {number} status - HTTP status code
 * @param {object} data - Error response data
 * @param {boolean} isPublicPage - Whether the error occurred on a public page
 * @returns {object} Standardized error object
 */
export const createErrorObject = (status, data, isPublicPage = false) => {
  const errorType = categorizeError(status);
  let message;
  
  switch (errorType) {
    case ErrorType.AUTHENTICATION:
      message = get401Message(data, isPublicPage);
      break;
    case ErrorType.AUTHORIZATION:
      message = get403Message(data);
      break;
    case ErrorType.NETWORK:
      message = getNetworkErrorMessage();
      break;
    case ErrorType.NOT_FOUND:
      message = extractErrorMessage(data, "The requested resource was not found.");
      break;
    case ErrorType.VALIDATION:
      message = extractErrorMessage(data, "Please check your input and try again.");
      break;
    case ErrorType.SERVER:
      message = "A server error occurred. Please try again later.";
      break;
    default:
      message = extractErrorMessage(data, "An unexpected error occurred.");
  }
  
  return {
    status,
    type: errorType,
    message,
    details: sanitizeErrorDetails(data),
    isRetryable: isRetryableError(status),
    timestamp: new Date().toISOString(),
  };
};

/**
 * Determine if error should trigger auth prompt
 * Requirement: Handle 401 errors gracefully (show auth prompt)
 * 
 * @param {object} error - Error object
 * @param {boolean} isPublicPage - Whether the error occurred on a public page
 * @returns {boolean} Whether to show auth prompt
 */
export const shouldShowAuthPrompt = (error, isPublicPage = false) => {
  // Show auth prompt for 401 errors on public pages
  return error.status === 401 && isPublicPage;
};

/**
 * Log error for debugging (without sensitive data)
 * Requirement: Don't expose sensitive error details
 * 
 * @param {object} error - Error object
 * @param {string} context - Context where error occurred
 */
export const logError = (error, context = 'Unknown') => {
  const logData = {
    context,
    status: error.status,
    type: error.type,
    message: error.message,
    timestamp: error.timestamp,
  };
  
  // Only log details in development
  if (import.meta.env.DEV && error.details) {
    logData.details = error.details;
  }
  
  console.error('[Error Handler]', logData);
};
