import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { act } from 'react';
import useFollow from '../useFollow';
import api from '../../services/api';

vi.mock('../../services/api');

describe('useFollow', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('initializes with correct follow state', () => {
    const { result } = renderHook(() => useFollow(1, true));

    expect(result.current.isFollowing).toBe(true);
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBe(null);
  });

  it('follows a user successfully', async () => {
    api.post.mockResolvedValue({ data: { success: true } });

    const { result } = renderHook(() => useFollow(1, false));

    expect(result.current.isFollowing).toBe(false);

    let followResult;
    await act(async () => {
      followResult = await result.current.followUser();
    });

    expect(api.post).toHaveBeenCalledWith('/users/1/follow/');
    expect(followResult.success).toBe(true);
    expect(result.current.isFollowing).toBe(true);
  });

  it('unfollows a user successfully', async () => {
    api.delete.mockResolvedValue({ data: { success: true } });

    const { result } = renderHook(() => useFollow(1, true));

    expect(result.current.isFollowing).toBe(true);

    let unfollowResult;
    await act(async () => {
      unfollowResult = await result.current.unfollowUser();
    });

    expect(api.delete).toHaveBeenCalledWith('/users/1/follow/');
    expect(unfollowResult.success).toBe(true);
    expect(result.current.isFollowing).toBe(false);
  });

  it('handles follow error', async () => {
    const errorMessage = 'Failed to follow user';
    api.post.mockRejectedValue({ message: errorMessage });

    const { result } = renderHook(() => useFollow(1, false));

    let followResult;
    await act(async () => {
      followResult = await result.current.followUser();
    });

    expect(followResult.success).toBe(false);
    expect(followResult.error).toBe(errorMessage);
    expect(result.current.error).toBe(errorMessage);
    expect(result.current.isFollowing).toBe(false);
  });

  it('handles unfollow error', async () => {
    const errorMessage = 'Failed to unfollow user';
    api.delete.mockRejectedValue({ message: errorMessage });

    const { result } = renderHook(() => useFollow(1, true));

    let unfollowResult;
    await act(async () => {
      unfollowResult = await result.current.unfollowUser();
    });

    expect(unfollowResult.success).toBe(false);
    expect(unfollowResult.error).toBe(errorMessage);
    expect(result.current.error).toBe(errorMessage);
    expect(result.current.isFollowing).toBe(true);
  });

  it('toggles follow status', async () => {
    api.post.mockResolvedValue({ data: { success: true } });
    api.delete.mockResolvedValue({ data: { success: true } });

    const { result } = renderHook(() => useFollow(1, false));

    // Toggle to follow
    await act(async () => {
      await result.current.toggleFollow();
    });

    expect(result.current.isFollowing).toBe(true);
    expect(api.post).toHaveBeenCalledWith('/users/1/follow/');

    // Toggle to unfollow
    await act(async () => {
      await result.current.toggleFollow();
    });

    expect(result.current.isFollowing).toBe(false);
    expect(api.delete).toHaveBeenCalledWith('/users/1/follow/');
  });

  it('sets loading state during follow operation', async () => {
    let resolveFollow;
    api.post.mockReturnValue(new Promise((resolve) => {
      resolveFollow = resolve;
    }));

    const { result } = renderHook(() => useFollow(1, false));

    expect(result.current.loading).toBe(false);

    act(() => {
      result.current.followUser();
    });

    await waitFor(() => {
      expect(result.current.loading).toBe(true);
    });

    await act(async () => {
      resolveFollow({ data: { success: true } });
    });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });
  });

  it('does not make API call if userId is not provided', async () => {
    const { result } = renderHook(() => useFollow(null, false));

    await act(async () => {
      await result.current.followUser();
    });

    expect(api.post).not.toHaveBeenCalled();
  });

  it('does not make API call if already loading', async () => {
    let resolveFollow;
    api.post.mockReturnValue(new Promise((resolve) => {
      resolveFollow = resolve;
    }));

    const { result } = renderHook(() => useFollow(1, false));

    act(() => {
      result.current.followUser();
    });

    await waitFor(() => {
      expect(result.current.loading).toBe(true);
    });

    // Try to follow again while loading
    await act(async () => {
      await result.current.followUser();
    });

    // Should only be called once
    expect(api.post).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveFollow({ data: { success: true } });
    });
  });
});
