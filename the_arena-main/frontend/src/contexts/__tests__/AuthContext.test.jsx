import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from '../AuthContext';
import api from '../../services/api';

// Mock the api module
vi.mock('../../services/api', () => ({
  default: {
    post: vi.fn(),
    get: vi.fn(),
  },
}));

describe('AuthContext', () => {
  beforeEach(() => {
    // Clear localStorage before each test
    localStorage.clear();
    vi.clearAllMocks();
    vi.resetAllMocks();
  });

  afterEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('provides initial auth state', () => {
    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    });

    expect(result.current.user).toBeNull();
    expect(result.current.token).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.loading).toBe(false);
  });

  it('throws error when useAuth is used outside AuthProvider', () => {
    // Suppress console.error for this test
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => {
      renderHook(() => useAuth());
    }).toThrow('useAuth must be used within an AuthProvider');

    consoleError.mockRestore();
  });

  it('loads auth state from localStorage on mount', () => {
    const mockToken = 'test-token';
    const mockUser = { id: 1, username: 'testuser', email: 'test@example.com' };

    localStorage.setItem('authToken', mockToken);
    localStorage.setItem('user', JSON.stringify(mockUser));

    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    });

    expect(result.current.token).toBe(mockToken);
    expect(result.current.user).toEqual(mockUser);
    expect(result.current.isAuthenticated).toBe(true);
  });

  it('registers user successfully', async () => {
    const mockAccessToken = 'new-access-token';
    const mockRefreshToken = 'new-refresh-token';
    const mockUser = { id: 1, username: 'newuser', email: 'new@example.com' };

    api.post.mockResolvedValueOnce({
      data: { 
        tokens: {
          access: mockAccessToken,
          refresh: mockRefreshToken
        },
        user: mockUser 
      },
    });

    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    });

    let registerResult;
    await act(async () => {
      registerResult = await result.current.register({
        email: 'new@example.com',
        password: 'Password123',
        password_confirm: 'Password123',
      });
    });

    expect(registerResult.success).toBe(true);
    expect(result.current.token).toBe(mockAccessToken);
    expect(result.current.user).toEqual(mockUser);
    expect(result.current.isAuthenticated).toBe(true);
    expect(localStorage.getItem('authToken')).toBe(mockAccessToken);
    expect(localStorage.getItem('refreshToken')).toBe(mockRefreshToken);
    expect(localStorage.getItem('user')).toBe(JSON.stringify(mockUser));
  });

  it('handles registration failure', async () => {
    localStorage.clear();
    const errorMessage = 'Email already exists';
    api.post.mockRejectedValueOnce({
      message: errorMessage,
      data: { email: ['A user with this email already exists.'] },
    });

    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    });

    let registerResult;
    await act(async () => {
      registerResult = await result.current.register({
        email: 'existing@example.com',
        password: 'Password123',
        password_confirm: 'Password123',
      });
    });

    expect(registerResult.success).toBe(false);
    expect(registerResult.error).toBe('A user with this email already exists.');
    expect(result.current.isAuthenticated).toBe(false);
  });

  it('logs in user successfully', async () => {
    localStorage.clear();
    const mockAccessToken = 'login-access-token';
    const mockRefreshToken = 'login-refresh-token';
    const mockUser = { id: 1, username: 'testuser', email: 'test@example.com' };

    api.post.mockResolvedValueOnce({
      data: { 
        tokens: {
          access: mockAccessToken,
          refresh: mockRefreshToken
        },
        user: mockUser 
      },
    });

    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    });

    let loginResult;
    await act(async () => {
      loginResult = await result.current.login({
        email: 'test@example.com',
        password: 'password123',
      });
    });

    expect(loginResult.success).toBe(true);
    expect(result.current.token).toBe(mockAccessToken);
    expect(result.current.user).toEqual(mockUser);
    expect(result.current.isAuthenticated).toBe(true);
    expect(localStorage.getItem('authToken')).toBe(mockAccessToken);
    expect(localStorage.getItem('refreshToken')).toBe(mockRefreshToken);
  });

  it('handles login failure', async () => {
    localStorage.clear();
    const errorMessage = 'Invalid credentials';
    api.post.mockRejectedValueOnce({
      message: errorMessage,
    });

    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    });

    let loginResult;
    await act(async () => {
      loginResult = await result.current.login({
        email: 'test@example.com',
        password: 'wrongpassword',
      });
    });

    expect(loginResult.success).toBe(false);
    expect(loginResult.error).toBe(errorMessage);
    expect(result.current.isAuthenticated).toBe(false);
  });

  it('logs out user successfully', async () => {
    const mockToken = 'test-token';
    const mockRefreshToken = 'test-refresh-token';
    const mockUser = { id: 1, username: 'testuser', email: 'test@example.com' };

    localStorage.setItem('authToken', mockToken);
    localStorage.setItem('refreshToken', mockRefreshToken);
    localStorage.setItem('user', JSON.stringify(mockUser));

    api.post.mockResolvedValueOnce({});

    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    });

    await act(async () => {
      await result.current.logout();
    });

    expect(result.current.token).toBeNull();
    expect(result.current.user).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
    expect(localStorage.getItem('authToken')).toBeNull();
    expect(localStorage.getItem('refreshToken')).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
  });

  it('clears auth state on logout even if API call fails', async () => {
    const mockToken = 'test-token';
    const mockRefreshToken = 'test-refresh-token';
    const mockUser = { id: 1, username: 'testuser', email: 'test@example.com' };

    localStorage.setItem('authToken', mockToken);
    localStorage.setItem('refreshToken', mockRefreshToken);
    localStorage.setItem('user', JSON.stringify(mockUser));

    api.post.mockRejectedValueOnce(new Error('Network error'));

    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    });

    await act(async () => {
      await result.current.logout();
    });

    expect(result.current.token).toBeNull();
    expect(result.current.user).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
    expect(localStorage.getItem('refreshToken')).toBeNull();
  });

  it('updates user data', () => {
    const mockToken = 'test-token';
    const mockUser = { id: 1, username: 'testuser', email: 'test@example.com' };

    localStorage.setItem('authToken', mockToken);
    localStorage.setItem('user', JSON.stringify(mockUser));

    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    });

    const updatedUser = { ...mockUser, username: 'updateduser' };

    act(() => {
      result.current.updateUser(updatedUser);
    });

    expect(result.current.user).toEqual(updatedUser);
    expect(localStorage.getItem('user')).toBe(JSON.stringify(updatedUser));
  });

  it('sets isEmailVerified from user data on load', () => {
    const mockToken = 'test-token';
    const mockUser = { 
      id: 1, 
      username: 'testuser', 
      email: 'test@example.com',
      is_email_verified: true
    };

    localStorage.setItem('authToken', mockToken);
    localStorage.setItem('user', JSON.stringify(mockUser));

    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    });

    expect(result.current.isEmailVerified).toBe(true);
  });

  it('sets isEmailVerified on login', async () => {
    localStorage.clear();
    const mockAccessToken = 'login-access-token';
    const mockRefreshToken = 'login-refresh-token';
    const mockUser = { 
      id: 1, 
      username: 'testuser', 
      email: 'test@example.com',
      is_email_verified: true
    };

    api.post.mockResolvedValueOnce({
      data: { 
        tokens: {
          access: mockAccessToken,
          refresh: mockRefreshToken
        },
        user: mockUser 
      },
    });

    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    });

    await act(async () => {
      await result.current.login({
        email: 'test@example.com',
        password: 'password123',
      });
    });

    expect(result.current.isEmailVerified).toBe(true);
  });

  it('clears isEmailVerified on logout', async () => {
    const mockToken = 'test-token';
    const mockRefreshToken = 'test-refresh-token';
    const mockUser = { 
      id: 1, 
      username: 'testuser', 
      email: 'test@example.com',
      is_email_verified: true
    };

    localStorage.setItem('authToken', mockToken);
    localStorage.setItem('refreshToken', mockRefreshToken);
    localStorage.setItem('user', JSON.stringify(mockUser));

    api.post.mockResolvedValueOnce({});

    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    });

    expect(result.current.isEmailVerified).toBe(true);

    await act(async () => {
      await result.current.logout();
    });

    expect(result.current.isEmailVerified).toBeNull();
  });

  it('updates isEmailVerified when updateUser is called with verification status', () => {
    const mockToken = 'test-token';
    const mockUser = { 
      id: 1, 
      username: 'testuser', 
      email: 'test@example.com',
      is_email_verified: false
    };

    localStorage.setItem('authToken', mockToken);
    localStorage.setItem('user', JSON.stringify(mockUser));

    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    });

    expect(result.current.isEmailVerified).toBe(false);

    const updatedUser = { ...mockUser, is_email_verified: true };

    act(() => {
      result.current.updateUser(updatedUser);
    });

    expect(result.current.isEmailVerified).toBe(true);
  });
});
