import { describe, it, expect } from 'vitest';
import {
  ErrorType,
  categorizeError,
  extractErrorMessage,
  get401Message,
  get403Message,
  getNetworkErrorMessage,
  isRetryableError,
  sanitizeErrorDetails,
  createErrorObject,
  shouldShowAuthPrompt,
} from '../errorHandler';

describe('errorHandler', () => {
  describe('categorizeError', () => {
    it('should categorize 401 as authentication error', () => {
      expect(categorizeError(401)).toBe(ErrorType.AUTHENTICATION);
    });

    it('should categorize 403 as authorization error', () => {
      expect(categorizeError(403)).toBe(ErrorType.AUTHORIZATION);
    });

    it('should categorize 404 as not found error', () => {
      expect(categorizeError(404)).toBe(ErrorType.NOT_FOUND);
    });

    it('should categorize 400 and 422 as validation errors', () => {
      expect(categorizeError(400)).toBe(ErrorType.VALIDATION);
      expect(categorizeError(422)).toBe(ErrorType.VALIDATION);
    });

    it('should categorize 5xx as server errors', () => {
      expect(categorizeError(500)).toBe(ErrorType.SERVER);
      expect(categorizeError(503)).toBe(ErrorType.SERVER);
    });

    it('should categorize 0 as network error', () => {
      expect(categorizeError(0)).toBe(ErrorType.NETWORK);
    });

    it('should categorize unknown status as unknown error', () => {
      expect(categorizeError(418)).toBe(ErrorType.UNKNOWN);
    });
  });

  describe('extractErrorMessage', () => {
    it('should extract string error', () => {
      expect(extractErrorMessage('Error message')).toBe('Error message');
    });

    it('should extract error from error object', () => {
      expect(extractErrorMessage({ error: 'Error message' })).toBe('Error message');
    });

    it('should extract message from message field', () => {
      expect(extractErrorMessage({ message: 'Error message' })).toBe('Error message');
    });

    it('should extract detail from detail field', () => {
      expect(extractErrorMessage({ detail: 'Error detail' })).toBe('Error detail');
    });

    it('should extract non_field_errors', () => {
      expect(extractErrorMessage({ non_field_errors: ['Error 1', 'Error 2'] }))
        .toBe('Error 1, Error 2');
    });

    it('should extract field-specific errors', () => {
      expect(extractErrorMessage({ email: ['Invalid email'] }))
        .toBe('email: Invalid email');
    });

    it('should return default message for unknown format', () => {
      expect(extractErrorMessage({})).toBe('An error occurred');
      expect(extractErrorMessage(null, 'Custom default')).toBe('Custom default');
    });
  });

  describe('get401Message', () => {
    it('should return sign-in message for public pages', () => {
      expect(get401Message({}, true)).toBe('Please sign in to perform this action.');
    });

    it('should return session expired message for authenticated pages', () => {
      expect(get401Message({}, false)).toContain('session has expired');
    });
  });

  describe('get403Message', () => {
    it('should return private content message for private errors', () => {
      const message = get403Message({ detail: 'This community is private' });
      expect(message).toContain('private');
    });

    it('should return permission message for other 403 errors', () => {
      const message = get403Message({ detail: 'Permission denied' });
      expect(message.toLowerCase()).toContain('permission');
    });
  });

  describe('getNetworkErrorMessage', () => {
    it('should return network error message', () => {
      const message = getNetworkErrorMessage();
      expect(message).toContain('connect');
      expect(message).toContain('internet');
    });
  });

  describe('isRetryableError', () => {
    it('should mark network errors as retryable', () => {
      expect(isRetryableError(0)).toBe(true);
    });

    it('should mark server errors as retryable', () => {
      expect(isRetryableError(500)).toBe(true);
      expect(isRetryableError(503)).toBe(true);
    });

    it('should not mark client errors as retryable', () => {
      expect(isRetryableError(400)).toBe(false);
      expect(isRetryableError(401)).toBe(false);
      expect(isRetryableError(403)).toBe(false);
      expect(isRetryableError(404)).toBe(false);
    });
  });

  describe('sanitizeErrorDetails', () => {
    it('should remove sensitive keys', () => {
      const data = {
        username: 'user123',
        password: 'secret',
        token: 'abc123',
        message: 'Error occurred',
      };
      const sanitized = sanitizeErrorDetails(data);
      expect(sanitized).toHaveProperty('username');
      expect(sanitized).toHaveProperty('message');
      expect(sanitized).not.toHaveProperty('password');
      expect(sanitized).not.toHaveProperty('token');
    });

    it('should handle null and undefined', () => {
      expect(sanitizeErrorDetails(null)).toBe(null);
      expect(sanitizeErrorDetails(undefined)).toBe(null);
    });

    it('should handle non-object values', () => {
      expect(sanitizeErrorDetails('string')).toBe(null);
      expect(sanitizeErrorDetails(123)).toBe(null);
    });

    it('should preserve arrays', () => {
      const data = { errors: ['Error 1', 'Error 2'] };
      const sanitized = sanitizeErrorDetails(data);
      expect(sanitized.errors).toEqual(['Error 1', 'Error 2']);
    });
  });

  describe('createErrorObject', () => {
    it('should create error object for 401', () => {
      const error = createErrorObject(401, { detail: 'Unauthorized' }, true);
      expect(error.status).toBe(401);
      expect(error.type).toBe(ErrorType.AUTHENTICATION);
      expect(error.message).toContain('sign in');
      expect(error.isRetryable).toBe(false);
    });

    it('should create error object for 403', () => {
      const error = createErrorObject(403, { detail: 'Forbidden' });
      expect(error.status).toBe(403);
      expect(error.type).toBe(ErrorType.AUTHORIZATION);
      // Should extract the detail message
      expect(error.message).toBe('Forbidden');
    });

    it('should create error object for network error', () => {
      const error = createErrorObject(0, null);
      expect(error.status).toBe(0);
      expect(error.type).toBe(ErrorType.NETWORK);
      expect(error.isRetryable).toBe(true);
    });

    it('should create error object for server error', () => {
      const error = createErrorObject(500, { detail: 'Internal error' });
      expect(error.status).toBe(500);
      expect(error.type).toBe(ErrorType.SERVER);
      expect(error.isRetryable).toBe(true);
    });

    it('should include timestamp', () => {
      const error = createErrorObject(404, {});
      expect(error.timestamp).toBeDefined();
      expect(new Date(error.timestamp)).toBeInstanceOf(Date);
    });
  });

  describe('shouldShowAuthPrompt', () => {
    it('should return true for 401 on public pages', () => {
      const error = { status: 401 };
      expect(shouldShowAuthPrompt(error, true)).toBe(true);
    });

    it('should return false for 401 on authenticated pages', () => {
      const error = { status: 401 };
      expect(shouldShowAuthPrompt(error, false)).toBe(false);
    });

    it('should return false for non-401 errors', () => {
      expect(shouldShowAuthPrompt({ status: 403 }, true)).toBe(false);
      expect(shouldShowAuthPrompt({ status: 500 }, true)).toBe(false);
    });
  });
});
