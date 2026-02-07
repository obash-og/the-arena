import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { useCommunity } from '../useCommunity';
import { api } from '../../services/api';

vi.mock('../../services/api', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    delete: vi.fn()
  }
}));

describe('useCommunity', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('joinCommunity', () => {
    it('successfully joins a community', async () => {
      const mockResponse = { data: { message: 'Joined successfully' } };
      api.post.mockResolvedValue(mockResponse);

      const { result } = renderHook(() => useCommunity());

      const response = await result.current.joinCommunity('test-community');

      expect(api.post).toHaveBeenCalledWith('/communities/test-community/join/');
      expect(response.success).toBe(true);
      expect(response.data).toEqual(mockResponse.data);
    });

    it('handles join error', async () => {
      const mockError = {
        response: {
          data: {
            error: { message: 'Already a member' }
          }
        }
      };
      api.post.mockRejectedValue(mockError);

      const { result } = renderHook(() => useCommunity());

      const response = await result.current.joinCommunity('test-community');

      expect(response.success).toBe(false);
      expect(response.error).toBe('Already a member');
    });
  });

  describe('leaveCommunity', () => {
    it('successfully leaves a community', async () => {
      const mockResponse = { data: { message: 'Left successfully' } };
      api.delete.mockResolvedValue(mockResponse);

      const { result } = renderHook(() => useCommunity());

      const response = await result.current.leaveCommunity('test-community');

      expect(api.delete).toHaveBeenCalledWith('/communities/test-community/leave/');
      expect(response.success).toBe(true);
      expect(response.data).toEqual(mockResponse.data);
    });

    it('handles leave error', async () => {
      const mockError = {
        response: {
          data: {
            error: { message: 'Not a member' }
          }
        }
      };
      api.delete.mockRejectedValue(mockError);

      const { result } = renderHook(() => useCommunity());

      const response = await result.current.leaveCommunity('test-community');

      expect(response.success).toBe(false);
      expect(response.error).toBe('Not a member');
    });
  });

  describe('fetchCommunities', () => {
    it('successfully fetches communities', async () => {
      const mockCommunities = {
        data: {
          results: [
            { id: 1, name: 'Community 1' },
            { id: 2, name: 'Community 2' }
          ]
        }
      };
      api.get.mockResolvedValue(mockCommunities);

      const { result } = renderHook(() => useCommunity());

      const response = await result.current.fetchCommunities();

      expect(api.get).toHaveBeenCalledWith('/communities/', { params: {} });
      expect(response.success).toBe(true);
      expect(response.data).toEqual(mockCommunities.data);
    });

    it('fetches communities with filter params', async () => {
      const mockCommunities = { data: { results: [] } };
      api.get.mockResolvedValue(mockCommunities);

      const { result } = renderHook(() => useCommunity());

      await result.current.fetchCommunities({ league: 'EPL' });

      expect(api.get).toHaveBeenCalledWith('/communities/', { 
        params: { league: 'EPL' } 
      });
    });
  });

  describe('fetchCommunity', () => {
    it('successfully fetches a single community', async () => {
      const mockCommunity = {
        data: {
          id: 1,
          slug: 'test-community',
          name: 'Test Community'
        }
      };
      api.get.mockResolvedValue(mockCommunity);

      const { result } = renderHook(() => useCommunity());

      const response = await result.current.fetchCommunity('test-community');

      expect(api.get).toHaveBeenCalledWith('/communities/test-community/');
      expect(response.success).toBe(true);
      expect(response.data).toEqual(mockCommunity.data);
    });

    it('handles fetch error', async () => {
      const mockError = {
        response: {
          data: {
            error: { message: 'Community not found' }
          }
        }
      };
      api.get.mockRejectedValue(mockError);

      const { result } = renderHook(() => useCommunity());

      const response = await result.current.fetchCommunity('non-existent');

      expect(response.success).toBe(false);
      expect(response.error).toBe('Community not found');
    });
  });

  describe('fetchUserCommunities', () => {
    it('successfully fetches user communities', async () => {
      const mockCommunities = {
        data: {
          results: [
            { id: 1, slug: 'community-1' },
            { id: 2, slug: 'community-2' }
          ]
        }
      };
      api.get.mockResolvedValue(mockCommunities);

      const { result } = renderHook(() => useCommunity());

      const response = await result.current.fetchUserCommunities();

      expect(api.get).toHaveBeenCalledWith('/communities/my-communities/');
      expect(response.success).toBe(true);
      expect(response.data).toEqual(mockCommunities.data);
    });
  });

  describe('fetchCommunityPosts', () => {
    it('successfully fetches community posts', async () => {
      const mockPosts = {
        data: {
          results: [
            { id: 1, content: 'Post 1' },
            { id: 2, content: 'Post 2' }
          ]
        }
      };
      api.get.mockResolvedValue(mockPosts);

      const { result } = renderHook(() => useCommunity());

      const response = await result.current.fetchCommunityPosts('test-community');

      expect(api.get).toHaveBeenCalledWith('/communities/test-community/posts/', { 
        params: {} 
      });
      expect(response.success).toBe(true);
      expect(response.data).toEqual(mockPosts.data);
    });

    it('fetches community posts with pagination params', async () => {
      const mockPosts = { data: { results: [] } };
      api.get.mockResolvedValue(mockPosts);

      const { result } = renderHook(() => useCommunity());

      await result.current.fetchCommunityPosts('test-community', { page: 2 });

      expect(api.get).toHaveBeenCalledWith('/communities/test-community/posts/', { 
        params: { page: 2 } 
      });
    });
  });

  describe('loading state', () => {
    it('sets loading to true during API call', async () => {
      api.get.mockImplementation(() => new Promise(resolve => setTimeout(resolve, 100)));

      const { result } = renderHook(() => useCommunity());

      const promise = result.current.fetchCommunities();
      
      await waitFor(() => {
        expect(result.current.loading).toBe(true);
      });

      await promise;
    });

    it('sets loading to false after API call completes', async () => {
      api.get.mockResolvedValue({ data: { results: [] } });

      const { result } = renderHook(() => useCommunity());

      await result.current.fetchCommunities();

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });
    });
  });

  describe('error handling', () => {
    it('sets error state on API failure', async () => {
      const mockError = {
        response: {
          data: {
            error: { message: 'Network error' }
          }
        }
      };
      api.get.mockRejectedValue(mockError);

      const { result } = renderHook(() => useCommunity());

      await result.current.fetchCommunities();

      await waitFor(() => {
        expect(result.current.error).toBe('Network error');
      });
    });

    it('clears error when clearError is called', async () => {
      const mockError = {
        response: {
          data: {
            error: { message: 'Network error' }
          }
        }
      };
      api.get.mockRejectedValue(mockError);

      const { result } = renderHook(() => useCommunity());

      await result.current.fetchCommunities();

      await waitFor(() => {
        expect(result.current.error).toBe('Network error');
      });

      result.current.clearError();

      await waitFor(() => {
        expect(result.current.error).toBeNull();
      });
    });

    it('uses default error message when response has no error message', async () => {
      const mockError = { response: { data: {} } };
      api.get.mockRejectedValue(mockError);

      const { result } = renderHook(() => useCommunity());

      await result.current.fetchCommunities();

      await waitFor(() => {
        expect(result.current.error).toBe('Failed to fetch communities');
      });
    });
  });
});
