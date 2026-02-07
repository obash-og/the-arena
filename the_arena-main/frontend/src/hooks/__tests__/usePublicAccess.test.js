import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import usePublicAccess from '../usePublicAccess';
import { useAuth } from '../../contexts/AuthContext';
import useAuthPrompt from '../useAuthPrompt';

// Mock the dependencies
vi.mock('../../contexts/AuthContext', () => ({
  useAuth: vi.fn(),
}));

vi.mock('../useAuthPrompt', () => ({
  default: vi.fn(),
}));

describe('usePublicAccess', () => {
  const mockShowAuthPrompt = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    useAuthPrompt.mockReturnValue({
      showAuthPrompt: mockShowAuthPrompt,
    });
  });

  describe('when user is authenticated', () => {
    beforeEach(() => {
      useAuth.mockReturnValue({
        isAuthenticated: true,
      });
    });

    it('should return isPublic as false', () => {
      const { result } = renderHook(() => usePublicAccess());

      expect(result.current.isPublic).toBe(false);
      expect(result.current.isAuthenticated).toBe(true);
    });

    it('should execute action immediately without showing auth prompt', () => {
      const { result } = renderHook(() => usePublicAccess());
      const mockAction = vi.fn();

      let actionExecuted;
      act(() => {
        actionExecuted = result.current.requireAuth(
          mockAction,
          'like',
          { postId: 123 }
        );
      });

      expect(actionExecuted).toBe(true);
      expect(mockAction).toHaveBeenCalledTimes(1);
      expect(mockShowAuthPrompt).not.toHaveBeenCalled();
    });

    it('should handle action that is not a function', () => {
      const { result } = renderHook(() => usePublicAccess());

      let actionExecuted;
      act(() => {
        actionExecuted = result.current.requireAuth(
          null,
          'like',
          { postId: 123 }
        );
      });

      expect(actionExecuted).toBe(true);
      expect(mockShowAuthPrompt).not.toHaveBeenCalled();
    });
  });

  describe('when user is not authenticated', () => {
    beforeEach(() => {
      useAuth.mockReturnValue({
        isAuthenticated: false,
      });
    });

    it('should return isPublic as true', () => {
      const { result } = renderHook(() => usePublicAccess());

      expect(result.current.isPublic).toBe(true);
      expect(result.current.isAuthenticated).toBe(false);
    });

    it('should show auth prompt instead of executing action', () => {
      const { result } = renderHook(() => usePublicAccess());
      const mockAction = vi.fn();

      let actionExecuted;
      act(() => {
        actionExecuted = result.current.requireAuth(
          mockAction,
          'like',
          { postId: 456 }
        );
      });

      expect(actionExecuted).toBe(false);
      expect(mockAction).not.toHaveBeenCalled();
      expect(mockShowAuthPrompt).toHaveBeenCalledWith('like', { postId: 456 });
    });

    it('should show auth prompt for comment action', () => {
      const { result } = renderHook(() => usePublicAccess());
      const mockAction = vi.fn();

      act(() => {
        result.current.requireAuth(
          mockAction,
          'comment',
          { postId: 789 }
        );
      });

      expect(mockShowAuthPrompt).toHaveBeenCalledWith('comment', { postId: 789 });
      expect(mockAction).not.toHaveBeenCalled();
    });

    it('should show auth prompt for join community action', () => {
      const { result } = renderHook(() => usePublicAccess());
      const mockAction = vi.fn();

      act(() => {
        result.current.requireAuth(
          mockAction,
          'joinCommunity',
          { communitySlug: 'test-community' }
        );
      });

      expect(mockShowAuthPrompt).toHaveBeenCalledWith(
        'joinCommunity',
        { communitySlug: 'test-community' }
      );
      expect(mockAction).not.toHaveBeenCalled();
    });

    it('should show auth prompt for save action', () => {
      const { result } = renderHook(() => usePublicAccess());
      const mockAction = vi.fn();

      act(() => {
        result.current.requireAuth(
          mockAction,
          'save',
          { postId: 999 }
        );
      });

      expect(mockShowAuthPrompt).toHaveBeenCalledWith('save', { postId: 999 });
      expect(mockAction).not.toHaveBeenCalled();
    });
  });

  describe('requireAuth function stability', () => {
    it('should maintain stable reference when auth state does not change', () => {
      useAuth.mockReturnValue({
        isAuthenticated: true,
      });

      const { result, rerender } = renderHook(() => usePublicAccess());
      const firstRequireAuth = result.current.requireAuth;

      rerender();

      expect(result.current.requireAuth).toBe(firstRequireAuth);
    });
  });
});
