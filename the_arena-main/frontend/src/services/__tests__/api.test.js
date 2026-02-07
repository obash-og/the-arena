import { describe, it, expect, beforeEach, vi } from 'vitest';
import api from '../api';

describe('API Service', () => {
  beforeEach(() => {
    // Clear localStorage before each test
    localStorage.clear();
  });

  it('should create axios instance with correct base URL', () => {
    expect(api.defaults.baseURL).toBeDefined();
    expect(api.defaults.timeout).toBe(10000);
  });

  it('should have correct default headers', () => {
    expect(api.defaults.headers['Content-Type']).toBe('application/json');
  });

  it('should have request interceptor', () => {
    expect(api.interceptors.request.handlers.length).toBeGreaterThan(0);
  });

  it('should have response interceptor', () => {
    expect(api.interceptors.response.handlers.length).toBeGreaterThan(0);
  });
});
