import { renderHook, act, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { BrowserRouter } from 'react-router-dom';
import useAuthPrompt from '../useAuthPrompt';
import * as apiHelpers from '../../services/apiHelpers';
import { api } from '../../services/api';

// Mock the API helpers
vi.mock('../../services/apiHelpers', () => ({
  postAPI: {
    likePost: vi.fn(),
    upvotePost: vi.fn(),
    downvotePost: vi.fn(),
    savePost: vi.fn(),
  },
}));

// Mock the api service
vi.mock('../../services/api', () => ({
  api: {
    post: vi.fn(),
  },
}));

// Mock useNavigate
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

describe('useAuthPrompt', () => {
  beforeEach(() => {
    // Clear localStorage before each test
    localStorage.clear();
    vi.clearAllMocks();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should initialize with closed state and no pending action', () => {
    const { result } = renderHook(() => useAuthPrompt());

    expect(result.current.isOpen).toBe(false);
    expect(result.current.pendingAction).toBe(null);
    expect(result.current.error).toBe(null);
  });

  it('should show auth prompt and store action', () => {
    const { result } = renderHook(() => useAuthPrompt());

    act(() => {
      result.current.showAuthPrompt('like', { postId: 123 });
    });

    expect(result.current.isOpen).toBe(true);
    expect(result.current.pendingAction).toMatchObject({
      type: 'like',
      data: { postId: 123 },
    });
    expect(localStorage.getItem('pendingAction')).toBeTruthy();
  });

  it('should persist action to localStorage', () => {
    const { result } = renderHook(() => useAuthPrompt());

    act(() => {
      result.current.showAuthPrompt('joinCommunity', { communitySlug: 'test-community' });
    });

    const stored = JSON.parse(localStorage.getItem('pendingAction'));
    expect(stored.type).toBe('joinCommunity');
    expect(stored.data.communitySlug).toBe('test-community');
  });

  it('should clear pending action', () => {
    const { result } = renderHook(() => useAuthPrompt());

    act(() => {
      result.current.showAuthPrompt('like', { postId: 123 });
    });

    expect(result.current.isOpen).toBe(true);

    act(() => {
      result.current.clearPendingAction();
    });

    expect(result.current.isOpen).toBe(false);
    expect(result.current.pendingAction).toBe(null);
    expect(localStorage.getItem('pendingAction')).toBe(null);
  });

  it('should execute like action', async () => {
    apiHelpers.postAPI.likePost.mockResolvedValue({ success: true });

    const { result } = renderHook(() => useAuthPrompt());

    act(() => {
      result.current.showAuthPrompt('like', { postId: 456 });
    });

    let executeResult;
    await act(async () => {
      executeResult = await result.current.executePendingAction();
    });

    expect(executeResult.success).toBe(true);
    expect(apiHelpers.postAPI.likePost).toHaveBeenCalledWith(456);
    expect(localStorage.getItem('pendingAction')).toBe(null);
  });

  it('should execute join community action', async () => {
    api.post.mockResolvedValue({ data: { success: true } });

    const { result } = renderHook(() => useAuthPrompt());

    act(() => {
      result.current.showAuthPrompt('joinCommunity', { communitySlug: 'sports' });
    });

    let executeResult;
    await act(async () => {
      executeResult = await result.current.executePendingAction();
    });

    expect(executeResult.success).toBe(true);
    expect(api.post).toHaveBeenCalledWith('/communities/sports/join/');
  });

  it('should execute request join community action', async () => {
    api.post.mockResolvedValue({ data: { success: true } });

    const { result } = renderHook(() => useAuthPrompt());

    act(() => {
      result.current.showAuthPrompt('requestJoinCommunity', { communitySlug: 'private-sports' });
    });

    let executeResult;
    await act(async () => {
      executeResult = await result.current.executePendingAction();
    });

    expect(executeResult.success).toBe(true);
    expect(api.post).toHaveBeenCalledWith('/communities/private-sports/request-join/');
  });

  it('should handle execution errors gracefully', async () => {
    apiHelpers.postAPI.likePost.mockRejectedValue(new Error('Network error'));

    const { result } = renderHook(() => useAuthPrompt());

    act(() => {
      result.current.showAuthPrompt('like', { postId: 789 });
    });

    let executeResult;
    await act(async () => {
      executeResult = await result.current.executePendingAction();
    });

    expect(executeResult.success).toBe(false);
    expect(executeResult.error).toBeTruthy();
    expect(localStorage.getItem('pendingAction')).toBe(null);
  });

  it('should check if there is a pending action', () => {
    const { result } = renderHook(() => useAuthPrompt());

    expect(result.current.hasPendingAction()).toBe(false);

    act(() => {
      result.current.showAuthPrompt('save', { postId: 999 });
    });

    expect(result.current.hasPendingAction()).toBe(true);
  });

  it('should load pending action from localStorage on mount', () => {
    const action = {
      type: 'upvote',
      data: { postId: 111 },
      timestamp: new Date().toISOString(),
    };
    localStorage.setItem('pendingAction', JSON.stringify(action));

    const { result } = renderHook(() => useAuthPrompt());

    waitFor(() => {
      expect(result.current.pendingAction).toMatchObject({
        type: 'upvote',
        data: { postId: 111 },
      });
    });
  });
});
