import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import useFanCam from '../useFanCam';
import api from '../../services/api';

// Mock the api module
vi.mock('../../services/api');

describe('useFanCam', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('uploadContent', () => {
    it('uploads content successfully', async () => {
      const mockResponse = {
        data: {
          id: 1,
          media_file: 'https://example.com/photo.jpg',
          caption: 'Test caption',
        },
      };
      
      api.post.mockResolvedValue(mockResponse);
      
      const { result } = renderHook(() => useFanCam());
      
      const file = new File(['content'], 'photo.jpg', { type: 'image/jpeg' });
      const response = await result.current.uploadContent(1, file, 'Test caption', 'photo');
      
      expect(api.post).toHaveBeenCalledWith(
        '/api/fancam/',
        expect.any(FormData),
        expect.objectContaining({
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        })
      );
      
      expect(response).toEqual(mockResponse.data);
    });

    it('sets loading state during upload', async () => {
      api.post.mockImplementation(() => new Promise(resolve => setTimeout(resolve, 100)));
      
      const { result } = renderHook(() => useFanCam());
      
      const file = new File(['content'], 'photo.jpg', { type: 'image/jpeg' });
      const uploadPromise = result.current.uploadContent(1, file, 'Test', 'photo');
      
      await waitFor(() => {
        expect(result.current.loading).toBe(true);
      });
      
      await uploadPromise;
      
      expect(result.current.loading).toBe(false);
    });

    it('handles upload errors', async () => {
      const mockError = {
        response: {
          data: {
            error: {
              message: 'Upload failed',
            },
          },
        },
      };
      
      api.post.mockRejectedValue(mockError);
      
      const { result } = renderHook(() => useFanCam());
      
      const file = new File(['content'], 'photo.jpg', { type: 'image/jpeg' });
      
      await expect(
        result.current.uploadContent(1, file, 'Test', 'photo')
      ).rejects.toThrow('Upload failed');
      
      expect(result.current.error).toBe('Upload failed');
    });
  });

  describe('fetchGameContent', () => {
    it('fetches game content successfully', async () => {
      const mockContent = [
        { id: 1, caption: 'Content 1' },
        { id: 2, caption: 'Content 2' },
      ];
      
      api.get.mockResolvedValue({ data: mockContent });
      
      const { result } = renderHook(() => useFanCam());
      
      const content = await result.current.fetchGameContent(1);
      
      expect(api.get).toHaveBeenCalledWith('/api/fancam/game/1/');
      expect(content).toEqual(mockContent);
    });

    it('handles fetch errors', async () => {
      const mockError = {
        response: {
          data: {
            error: {
              message: 'Failed to fetch content',
            },
          },
        },
      };
      
      api.get.mockRejectedValue(mockError);
      
      const { result } = renderHook(() => useFanCam());
      
      await expect(result.current.fetchGameContent(1)).rejects.toThrow(
        'Failed to fetch content'
      );
      
      expect(result.current.error).toBe('Failed to fetch content');
    });
  });

  describe('fetchLiveFeed', () => {
    it('fetches live feed successfully', async () => {
      const mockContent = [
        { id: 1, caption: 'Live content 1' },
        { id: 2, caption: 'Live content 2' },
      ];
      
      api.get.mockResolvedValue({ data: mockContent });
      
      const { result } = renderHook(() => useFanCam());
      
      const content = await result.current.fetchLiveFeed();
      
      expect(api.get).toHaveBeenCalledWith('/api/fancam/live/');
      expect(content).toEqual(mockContent);
    });

    it('handles live feed errors', async () => {
      api.get.mockRejectedValue(new Error('Network error'));
      
      const { result } = renderHook(() => useFanCam());
      
      await expect(result.current.fetchLiveFeed()).rejects.toThrow();
      expect(result.current.error).toBe('Failed to fetch live feed');
    });
  });

  describe('reactToContent', () => {
    it('submits reaction successfully', async () => {
      const mockResponse = {
        data: {
          id: 1,
          reaction_type: 'fire',
        },
      };
      
      api.post.mockResolvedValue(mockResponse);
      
      const { result } = renderHook(() => useFanCam());
      
      const response = await result.current.reactToContent(1, 'fire');
      
      expect(api.post).toHaveBeenCalledWith('/api/fancam/1/react/', {
        reaction_type: 'fire',
      });
      
      expect(response).toEqual(mockResponse.data);
    });

    it('handles reaction errors', async () => {
      const mockError = {
        response: {
          data: {
            error: {
              message: 'Failed to react',
            },
          },
        },
      };
      
      api.post.mockRejectedValue(mockError);
      
      const { result } = renderHook(() => useFanCam());
      
      await expect(result.current.reactToContent(1, 'fire')).rejects.toThrow(
        'Failed to react'
      );
      
      expect(result.current.error).toBe('Failed to react');
    });

    it('supports all reaction types', async () => {
      api.post.mockResolvedValue({ data: {} });
      
      const { result } = renderHook(() => useFanCam());
      
      const reactionTypes = ['fire', 'heart', 'laugh', 'wow', 'sad'];
      
      for (const type of reactionTypes) {
        await result.current.reactToContent(1, type);
        
        expect(api.post).toHaveBeenCalledWith('/api/fancam/1/react/', {
          reaction_type: type,
        });
      }
    });
  });

  describe('error handling', () => {
    it('clears error on successful operation', async () => {
      // First, cause an error
      api.get.mockRejectedValueOnce(new Error('Error'));
      
      const { result } = renderHook(() => useFanCam());
      
      await expect(result.current.fetchGameContent(1)).rejects.toThrow();
      expect(result.current.error).toBeTruthy();
      
      // Then, perform successful operation
      api.get.mockResolvedValueOnce({ data: [] });
      await result.current.fetchGameContent(1);
      
      expect(result.current.error).toBeNull();
    });
  });
});
