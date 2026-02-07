import { useState, useRef, useCallback } from 'react';
import api from '../../services/api';
import { 
  compressImage, 
  formatFileSize, 
  getImageDimensions 
} from '../../utils/imageCompression';

/**
 * ImageUploader Component
 * 
 * Enhanced image uploader with validation, drag-and-drop, preview,
 * progress tracking, and compression preview.
 * 
 * Requirements: 10.1, 10.2, 10.3, 10.4, 10.5
 */
const ImageUploader = ({ 
  onUpload, 
  onError,
  maxSize = 10, // MB
  imageType = 'post',
  className = '',
  showCompressionPreview = true,
  autoCompress = false,
  compressionOptions = {
    maxWidth: 1920,
    maxHeight: 1920,
    quality: 0.85
  }
}) => {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  
  // Compression preview state
  const [originalSize, setOriginalSize] = useState(0);
  const [estimatedSize, setEstimatedSize] = useState(0);
  const [compressionRatio, setCompressionRatio] = useState(0);
  const [dimensions, setDimensions] = useState(null);
  
  const fileInputRef = useRef(null);
  const dropZoneRef = useRef(null);

  const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/gif'];
  const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.gif'];

  /**
   * Validate file type and size
   * Requirements: 10.2
   */
  const validateFile = useCallback((file) => {
    // Check file type
    if (!ALLOWED_TYPES.includes(file.type)) {
      const error = 'Only JPEG, PNG, and GIF images are allowed';
      setError(error);
      if (onError) onError(error);
      return false;
    }

    // Check file size
    const maxBytes = maxSize * 1024 * 1024;
    if (file.size > maxBytes) {
      const error = `File size must be less than ${maxSize}MB`;
      setError(error);
      if (onError) onError(error);
      return false;
    }

    return true;
  }, [maxSize, onError]);

  /**
   * Estimate compressed file size
   * Requirements: 10.3
   */
  const estimateCompressedSize = useCallback(async (file) => {
    try {
      // Get image dimensions
      const dims = await getImageDimensions(file);
      setDimensions(dims);

      // Estimate compressed size based on dimensions and quality
      // This is an approximation - actual size will vary
      const pixelCount = dims.width * dims.height;
      const quality = compressionOptions.quality;
      
      // JPEG compression typically achieves 10-20 bytes per pixel at quality 0.85
      const bytesPerPixel = 15 * quality;
      const estimated = Math.round(pixelCount * bytesPerPixel);
      
      setOriginalSize(file.size);
      setEstimatedSize(estimated);
      
      // Calculate compression ratio
      const ratio = Math.round((1 - estimated / file.size) * 100);
      setCompressionRatio(ratio > 0 ? ratio : 0);
    } catch (err) {
      console.error('Failed to estimate compression:', err);
    }
  }, [compressionOptions.quality]);

  /**
   * Handle file selection
   * Requirements: 10.1, 10.2, 10.3
   */
  const handleFileSelect = useCallback(async (selectedFile) => {
    if (!selectedFile) return;

    setError('');
    setProgress(0);
    
    if (!validateFile(selectedFile)) {
      return;
    }

    setFile(selectedFile);

    // Generate preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setPreview(reader.result);
    };
    reader.readAsDataURL(selectedFile);

    // Estimate compression if enabled
    if (showCompressionPreview) {
      await estimateCompressedSize(selectedFile);
    }
  }, [validateFile, showCompressionPreview, estimateCompressedSize]);

  /**
   * Handle file input change
   */
  const handleInputChange = (e) => {
    const selectedFile = e.target.files[0];
    handleFileSelect(selectedFile);
  };

  /**
   * Handle drag events
   * Requirements: 10.1
   */
  const handleDragEnter = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) {
      handleFileSelect(droppedFile);
    }
  };

  /**
   * Upload image to server
   * Requirements: 10.1, 10.4
   */
  const handleUpload = async () => {
    if (!file) return;

    setUploading(true);
    setProgress(0);
    setError('');

    try {
      let fileToUpload = file;

      // Auto-compress if enabled
      if (autoCompress) {
        setProgress(10);
        fileToUpload = await compressImage(file, {
          ...compressionOptions,
          onProgress: (compressProgress) => {
            // Map compression progress to 10-40% of total progress
            setProgress(10 + (compressProgress * 0.3));
          }
        });
      }

      // Prepare form data
      const formData = new FormData();
      formData.append('image', fileToUpload);
      formData.append('image_type', imageType);

      setProgress(40);

      // Upload to server
      const response = await api.post('/images/upload/', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress: (progressEvent) => {
          // Map upload progress to 40-100% of total progress
          const uploadProgress = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          );
          setProgress(40 + (uploadProgress * 0.6));
        }
      });

      setProgress(100);

      // Call success callback
      if (onUpload) {
        onUpload(response.data);
      }

      // Reset state
      setTimeout(() => {
        resetUploader();
      }, 500);

    } catch (err) {
      const errorMessage = err.message || 'Upload failed. Please try again.';
      setError(errorMessage);
      if (onError) onError(errorMessage);
      setProgress(0);
    } finally {
      setUploading(false);
    }
  };

  /**
   * Reset uploader state
   */
  const resetUploader = () => {
    setFile(null);
    setPreview(null);
    setProgress(0);
    setError('');
    setOriginalSize(0);
    setEstimatedSize(0);
    setCompressionRatio(0);
    setDimensions(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  /**
   * Trigger file input click
   */
  const handleBrowseClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className={`image-uploader ${className}`}>
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept={ALLOWED_EXTENSIONS.join(',')}
        onChange={handleInputChange}
        disabled={uploading}
        className="hidden"
        aria-label="Upload image"
      />

      {/* Drag and drop zone */}
      {!preview && (
        <div
          ref={dropZoneRef}
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          onClick={handleBrowseClick}
          className={`
            border-2 border-dashed rounded-lg p-8 text-center cursor-pointer
            transition-colors duration-200
            ${isDragging 
              ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' 
              : 'border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500'
            }
            ${uploading ? 'opacity-50 cursor-not-allowed' : ''}
          `}
        >
          <div className="flex flex-col items-center space-y-3">
            <svg
              className="w-12 h-12 text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
              />
            </svg>
            <div>
              <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                {isDragging ? 'Drop image here' : 'Drag and drop an image, or click to browse'}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                JPEG, PNG, or GIF up to {maxSize}MB
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Preview and upload controls */}
      {preview && (
        <div className="space-y-4">
          {/* Image preview */}
          <div className="relative rounded-lg overflow-hidden bg-gray-100 dark:bg-gray-800">
            <img
              src={preview}
              alt="Preview"
              className="w-full h-auto max-h-96 object-contain"
            />
            
            {/* Remove button */}
            {!uploading && (
              <button
                onClick={resetUploader}
                className="absolute top-2 right-2 p-2 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
                aria-label="Remove image"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>

          {/* Image info and compression preview */}
          {showCompressionPreview && dimensions && (
            <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4 space-y-2">
              <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Image Information
              </h4>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="text-gray-500 dark:text-gray-400">Dimensions:</span>
                  <span className="ml-2 text-gray-900 dark:text-gray-100">
                    {dimensions.width} × {dimensions.height}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500 dark:text-gray-400">Original size:</span>
                  <span className="ml-2 text-gray-900 dark:text-gray-100">
                    {formatFileSize(originalSize)}
                  </span>
                </div>
                {estimatedSize > 0 && estimatedSize < originalSize && (
                  <>
                    <div>
                      <span className="text-gray-500 dark:text-gray-400">Estimated size:</span>
                      <span className="ml-2 text-green-600 dark:text-green-400 font-medium">
                        {formatFileSize(estimatedSize)}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-500 dark:text-gray-400">Compression:</span>
                      <span className="ml-2 text-green-600 dark:text-green-400 font-medium">
                        ~{compressionRatio}% smaller
                      </span>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Upload progress bar */}
          {uploading && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400">
                  {progress < 40 ? 'Optimizing...' : 'Uploading...'}
                </span>
                <span className="text-gray-900 dark:text-gray-100 font-medium">
                  {progress}%
                </span>
              </div>
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-blue-500 h-full transition-all duration-300 ease-out"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {/* Error message */}
          {error && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3">
              <div className="flex items-start">
                <svg
                  className="w-5 h-5 text-red-500 mt-0.5 mr-2 flex-shrink-0"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                    clipRule="evenodd"
                  />
                </svg>
                <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
              </div>
            </div>
          )}

          {/* Upload button */}
          <button
            onClick={handleUpload}
            disabled={!file || uploading}
            className={`
              w-full py-3 px-4 rounded-lg font-medium transition-colors
              ${!file || uploading
                ? 'bg-gray-300 dark:bg-gray-700 text-gray-500 dark:text-gray-400 cursor-not-allowed'
                : 'bg-blue-500 hover:bg-blue-600 text-white'
              }
            `}
          >
            {uploading ? 'Uploading...' : 'Upload Image'}
          </button>
        </div>
      )}
    </div>
  );
};

export default ImageUploader;
