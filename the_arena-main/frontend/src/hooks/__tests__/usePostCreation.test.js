import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import usePostCreation from '../usePostCreation';

// Mock the API
vi.mock('../../services/api', () => ({
  default: {
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

import api from '../../services/api';

describe('usePostCreation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('createPost', () => {
    it('successfully creates a text post', async () => {
      const mockResponse = { data: { id: 1, content: 'Test post' } };
      api.post.mockResolvedValue(mockResponse);

      const { result } = renderHook(() => usePostCreation());

      const postData = {
        post_type: 'text',
        content: 'Test post',
        league_tags: ['EPL'],
      };

      let response;
      await waitFor(async () => {
        response = await result.current.createPost(postData);
      });

      expect(response.success).toBe(true);
      expect(response.data).toEqual(mockResponse.data);
      expect(api.post).toHaveBeenCalledWith(
        '/posts/',
        expect.any(FormData),
        expect.objectContaining({
          headers: { 'Content-Type': 'multipart/form-data' },
        })
      );
    });

    it('validates empty text content', async () => {
      const { result } = renderHook(() => usePostCreation());

      const postData = {
        post_type: 'text',
        content: '',
      };

      let response;
      await waitFor(async () => {
        response = await result.current.createPost(postData);
      });

      expect(response.success).toBe(false);
      expect(response.error).toContain('cannot be empty');
    });

    it('validates text content length', async () => {
      const { result } = renderHook(() => usePostCreation());

      const postData = {
        post_type: 'text',
        content: 'a'.repeat(5001),
      };

      let response;
      await waitFor(async () => {
        response = await result.current.createPost(postData);
      });

      expect(response.success).toBe(false);
      expect(response.error).toContain('exceeds maximum length');
    });

    it('validates image post requires image file', async () => {
      const { result } = renderHook(() => usePostCreation());

      const postData = {
        post_type: 'image',
        content: 'Caption',
      };

      let response;
      await waitFor(async () => {
        response = await result.current.createPost(postData);
      });

      expect(response.success).toBe(false);
      expect(response.error).toContain('select an image');
    });

    it('validates image file type', async () => {
      const { result } = renderHook(() => usePostCreation());

      const invalidFile = new File(['content'], 'test.txt', { type: 'text/plain' });

      const postData = {
        post_type: 'image',
        image: invalidFile,
        content: 'Caption',
      };

      let response;
      await waitFor(async () => {
        response = await result.current.createPost(postData);
      });

      expect(response.success).toBe(false);
      expect(response.error).toContain('JPEG, PNG, or GIF');
    });

    it('validates image file size', async () => {
      const { result } = renderHook(() => usePostCreation());

      // Create a file larger than 10MB
      const largeFile = new File(['x'.repeat(11 * 1024 * 1024)], 'large.jpg', { 
        type: 'image/jpeg' 
      });

      const postData = {
        post_type: 'image',
        image: largeFile,
        content: 'Caption',
      };

      let response;
      await waitFor(async () => {
        response = await result.current.createPost(postData);
      });

      expect(response.success).toBe(false);
      expect(response.error).toContain('less than 10MB');
    });

    it('validates video post requires URL', async () => {
      const { result } = renderHook(() => usePostCreation());

      const postData = {
        post_type: 'video',
        video_url: '',
        content: 'Caption',
      };

      let response;
      await waitFor(async () => {
        response = await result.current.createPost(postData);
      });

      expect(response.success).toBe(false);
      expect(response.error).toContain('enter a video URL');
    });

    it('validates YouTube URL format', async () => {
      const { result } = renderHook(() => usePostCreation());

      const postData = {
        post_type: 'video',
        video_url: 'https://invalid-url.com/video',
        content: 'Caption',
      };

      let response;
      await waitFor(async () => {
        response = await result.current.createPost(postData);
      });

      expect(response.success).toBe(false);
      expect(response.error).toContain('valid YouTube or Vimeo URL');
    });

    it('accepts valid YouTube URL', async () => {
      const mockResponse = { data: { id: 1 } };
      api.post.mockResolvedValue(mockResponse);

      const { result } = renderHook(() => usePostCreation());

      const postData = {
        post_type: 'video',
        video_url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        content: 'Caption',
      };

      let response;
      await waitFor(async () => {
        response = await result.current.createPost(postData);
      });

      expect(response.success).toBe(true);
    });

    it('accepts valid Vimeo URL', async () => {
      const mockResponse = { data: { id: 1 } };
      api.post.mockResolvedValue(mockResponse);

      const { result } = renderHook(() => usePostCreation());

      const postData = {
        post_type: 'video',
        video_url: 'https://vimeo.com/123456789',
        content: 'Caption',
      };

      let response;
      await waitFor(async () => {
        response = await result.current.createPost(postData);
      });

      expect(response.success).toBe(true);
    });
  });

  describe('updatePost', () => {
    it('successfully updates a post', async () => {
      const mockResponse = { data: { id: 1, content: 'Updated post' } };
      api.put.mockResolvedValue(mockResponse);

      const { result } = renderHook(() => usePostCreation());

      const postData = {
        post_type: 'text',
        content: 'Updated post',
      };

      let response;
      await waitFor(async () => {
        response = await result.current.updatePost(1, postData);
      });

      expect(response.success).toBe(true);
      expect(response.data).toEqual(mockResponse.data);
      expect(api.put).toHaveBeenCalledWith(
        '/posts/1/',
        expect.any(FormData),
        expect.objectContaining({
          headers: { 'Content-Type': 'multipart/form-data' },
        })
      );
    });
  });

  describe('deletePost', () => {
    it('successfully deletes a post', async () => {
      api.delete.mockResolvedValue({});

      const { result } = renderHook(() => usePostCreation());

      let response;
      await waitFor(async () => {
        response = await result.current.deletePost(1);
      });

      expect(response.success).toBe(true);
      expect(api.delete).toHaveBeenCalledWith('/posts/1/');
    });

    it('handles delete error', async () => {
      api.delete.mockRejectedValue(new Error('Delete failed'));

      const { result } = renderHook(() => usePostCreation());

      let response;
      await waitFor(async () => {
        response = await result.current.deletePost(1);
      });

      expect(response.success).toBe(false);
      expect(response.error).toBeDefined();
    });
  });
});
