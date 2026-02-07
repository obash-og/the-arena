/**
 * Image Compression Utility
 * Provides client-side image compression and resizing functionality
 * Maintains aspect ratio and provides progress callbacks
 * 
 * Requirements: 3.1, 3.2, 3.3
 */

/**
 * Compress and resize an image file
 * 
 * @param {File} file - The image file to compress
 * @param {Object} options - Compression options
 * @param {number} options.maxWidth - Maximum width in pixels (default: 1024)
 * @param {number} options.maxHeight - Maximum height in pixels (default: 1024)
 * @param {number} options.quality - JPEG quality 0-1 (default: 0.8)
 * @param {Function} options.onProgress - Progress callback (0-100)
 * @returns {Promise<File>} - Compressed image file
 */
export const compressImage = async (file, options = {}) => {
  const {
    maxWidth = 1024,
    maxHeight = 1024,
    quality = 0.8,
    onProgress = null,
  } = options;

  return new Promise((resolve, reject) => {
    // Report initial progress
    if (onProgress) onProgress(0);

    // Create file reader
    const reader = new FileReader();

    reader.onerror = () => {
      reject(new Error('Failed to read image file'));
    };

    reader.onload = (e) => {
      if (onProgress) onProgress(20);

      // Create image element
      const img = new Image();

      img.onerror = () => {
        reject(new Error('Failed to load image'));
      };

      img.onload = () => {
        try {
          if (onProgress) onProgress(40);

          // Calculate new dimensions while maintaining aspect ratio
          let { width, height } = img;
          
          if (width > maxWidth || height > maxHeight) {
            const aspectRatio = width / height;

            if (width > height) {
              width = maxWidth;
              height = Math.round(width / aspectRatio);
            } else {
              height = maxHeight;
              width = Math.round(height * aspectRatio);
            }
          }

          if (onProgress) onProgress(60);

          // Create canvas for compression
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext('2d');
          
          // Use better image smoothing
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';

          // Draw image on canvas
          ctx.drawImage(img, 0, 0, width, height);

          if (onProgress) onProgress(80);

          // Convert canvas to blob
          canvas.toBlob(
            (blob) => {
              if (!blob) {
                reject(new Error('Failed to compress image'));
                return;
              }

              if (onProgress) onProgress(90);

              // Create new file from blob
              const compressedFile = new File(
                [blob],
                file.name,
                {
                  type: file.type === 'image/png' ? 'image/png' : 'image/jpeg',
                  lastModified: Date.now(),
                }
              );

              if (onProgress) onProgress(100);

              resolve(compressedFile);
            },
            file.type === 'image/png' ? 'image/png' : 'image/jpeg',
            quality
          );
        } catch (error) {
          reject(new Error(`Image compression failed: ${error.message}`));
        }
      };

      // Set image source
      img.src = e.target.result;
    };

    // Read file as data URL
    reader.readAsDataURL(file);
  });
};

/**
 * Check if image needs compression
 * 
 * @param {File} file - The image file to check
 * @param {number} maxSize - Maximum file size in bytes (default: 1MB)
 * @returns {boolean} - True if compression is needed
 */
export const needsCompression = (file, maxSize = 1024 * 1024) => {
  return file.size > maxSize;
};

/**
 * Get image dimensions
 * 
 * @param {File} file - The image file
 * @returns {Promise<{width: number, height: number}>} - Image dimensions
 */
export const getImageDimensions = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onerror = () => {
      reject(new Error('Failed to read image file'));
    };

    reader.onload = (e) => {
      const img = new Image();

      img.onerror = () => {
        reject(new Error('Failed to load image'));
      };

      img.onload = () => {
        resolve({
          width: img.width,
          height: img.height,
        });
      };

      img.src = e.target.result;
    };

    reader.readAsDataURL(file);
  });
};

/**
 * Format file size for display
 * 
 * @param {number} bytes - File size in bytes
 * @returns {string} - Formatted file size
 */
export const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return `${Math.round((bytes / Math.pow(k, i)) * 100) / 100} ${sizes[i]}`;
};

export default {
  compressImage,
  needsCompression,
  getImageDimensions,
  formatFileSize,
};
