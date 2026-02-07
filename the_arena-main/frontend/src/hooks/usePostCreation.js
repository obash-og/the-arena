import { useState } from 'react';
import api from '../services/api';

const usePostCreation = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  /**
   * Validate post data before submission
   */
  const validatePost = (postData) => {
    const { post_type, content, image, video_url } = postData;

    // Check post type
    if (!['text', 'image', 'video'].includes(post_type)) {
      return { valid: false, error: 'Invalid post type' };
    }

    // Text post validation
    if (post_type === 'text') {
      if (!content || content.trim().length === 0) {
        return { valid: false, error: 'Text content cannot be empty' };
      }
      if (content.length > 5000) {
        return { valid: false, error: 'Text content exceeds maximum length of 5000 characters' };
      }
    }

    // Image post validation
    if (post_type === 'image') {
      if (!image) {
        return { valid: false, error: 'Please select an image to upload' };
      }

      // Validate file type
      const allowedTypes = ['image/jpeg', 'image/png', 'image/gif'];
      if (!allowedTypes.includes(image.type)) {
        return { valid: false, error: 'Image must be JPEG, PNG, or GIF' };
      }

      // Validate file size (10MB)
      const maxSize = 10 * 1024 * 1024;
      if (image.size > maxSize) {
        return { valid: false, error: 'Image size must be less than 10MB' };
      }

      // Caption is optional but has length limit
      if (content && content.length > 5000) {
        return { valid: false, error: 'Caption exceeds maximum length of 5000 characters' };
      }
    }

    // Video post validation
    if (post_type === 'video') {
      if (!video_url || video_url.trim().length === 0) {
        return { valid: false, error: 'Please enter a video URL' };
      }

      // Validate URL format
      const youtubePattern = /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/;
      const vimeoPattern = /(?:vimeo\.com\/|player\.vimeo\.com\/video\/)(\d+)/;

      if (!youtubePattern.test(video_url) && !vimeoPattern.test(video_url)) {
        return { valid: false, error: 'Please enter a valid YouTube or Vimeo URL' };
      }

      // Caption is optional but has length limit
      if (content && content.length > 5000) {
        return { valid: false, error: 'Caption exceeds maximum length of 5000 characters' };
      }
    }

    return { valid: true };
  };

  /**
   * Create a new post
   */
  const createPost = async (postData) => {
    setLoading(true);
    setError(null);

    try {
      // Validate post data
      const validation = validatePost(postData);
      if (!validation.valid) {
        throw new Error(validation.error);
      }

      // Prepare form data for file upload
      const formData = new FormData();
      formData.append('post_type', postData.post_type);

      if (postData.content) {
        formData.append('content', postData.content);
      }

      if (postData.image) {
        formData.append('image', postData.image);
      }

      if (postData.video_url) {
        formData.append('video_url', postData.video_url);
      }

      // Add league tags if present
      if (postData.league_tags && postData.league_tags.length > 0) {
        postData.league_tags.forEach(tag => {
          formData.append('league_tag_codes', tag);
        });
      }

      // Add community if present
      if (postData.community) {
        formData.append('community', postData.community);
      }

      // Make API request
      const response = await api.post('/posts/', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      setLoading(false);
      return { success: true, data: response.data };
    } catch (err) {
      const errorMessage = err.message || err.details?.message || 'Failed to create post';
      setError(errorMessage);
      setLoading(false);
      return { success: false, error: errorMessage };
    }
  };

  /**
   * Update an existing post
   */
  const updatePost = async (postId, postData) => {
    setLoading(true);
    setError(null);

    try {
      // Validate post data
      const validation = validatePost(postData);
      if (!validation.valid) {
        throw new Error(validation.error);
      }

      // Prepare form data
      const formData = new FormData();
      formData.append('post_type', postData.post_type);

      if (postData.content) {
        formData.append('content', postData.content);
      }

      if (postData.image) {
        formData.append('image', postData.image);
      }

      if (postData.video_url) {
        formData.append('video_url', postData.video_url);
      }

      // Add league tags if present
      if (postData.league_tags && postData.league_tags.length > 0) {
        postData.league_tags.forEach(tag => {
          formData.append('league_tag_codes', tag);
        });
      }

      // Make API request
      const response = await api.put(`/posts/${postId}/`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      setLoading(false);
      return { success: true, data: response.data };
    } catch (err) {
      const errorMessage = err.message || err.details?.message || 'Failed to update post';
      setError(errorMessage);
      setLoading(false);
      return { success: false, error: errorMessage };
    }
  };

  /**
   * Delete a post
   */
  const deletePost = async (postId) => {
    setLoading(true);
    setError(null);

    try {
      await api.delete(`/posts/${postId}/`);
      setLoading(false);
      return { success: true };
    } catch (err) {
      const errorMessage = err.message || err.details?.message || 'Failed to delete post';
      setError(errorMessage);
      setLoading(false);
      return { success: false, error: errorMessage };
    }
  };

  return {
    loading,
    error,
    createPost,
    updatePost,
    deletePost,
  };
};

export default usePostCreation;
