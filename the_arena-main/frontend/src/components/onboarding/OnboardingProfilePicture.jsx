import { memo, useState, useRef, useCallback } from "react";
import Button from "../shared/Button";
import ErrorDisplay from "../shared/ErrorDisplay";
import useOnboarding from "../../hooks/useOnboarding";
import {
  compressImage,
  needsCompression,
  formatFileSize,
} from "../../utils/imageCompression";

/**
 * OnboardingProfilePicture Component
 * Allows users to upload a profile picture during onboarding
 * Includes drag-and-drop, file validation, preview, and upload progress
 * This step is optional and can be skipped
 *
 * Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 8.1, 9.1
 *
 * @param {string} initialValue - Initial profile picture URL
 * @param {Function} onContinue - Callback when user continues with uploaded picture
 * @param {Function} onBack - Callback when user goes back
 * @param {Function} onSkip - Callback when user skips this step
 */
const OnboardingProfilePicture = memo(
  ({ initialValue = null, onContinue, onBack, onSkip }) => {
    // Local state
    const [selectedFile, setSelectedFile] = useState(null);
    const [previewUrl, setPreviewUrl] = useState(initialValue);
    const [isDragging, setIsDragging] = useState(false);
    const [validationError, setValidationError] = useState("");
    const [uploadProgress, setUploadProgress] = useState(0);
    const [isUploading, setIsUploading] = useState(false);
    const [isCompressing, setIsCompressing] = useState(false);
    const [compressionProgress, setCompressionProgress] = useState(0);
    const [originalFileSize, setOriginalFileSize] = useState(0);
    const [compressedFileSize, setCompressedFileSize] = useState(0);

    // File input ref
    const fileInputRef = useRef(null);

    // Get onboarding hook for API calls
    const { uploadProfilePicture, loading } = useOnboarding();

    // Allowed file types (Requirement 3.2)
    const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/gif", "image/png"];
    const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB (Requirement 3.3)

    /**
     * Validate file type and size (Subtask 11.2)
     * Requirements: 3.2, 3.3
     */
    const validateFile = useCallback((file) => {
      // Check file type
      if (!ALLOWED_TYPES.includes(file.type)) {
        return {
          valid: false,
          error: "Only JPEG, PNG, and GIF images are allowed",
        };
      }

      // Check file size
      if (file.size > MAX_FILE_SIZE) {
        return {
          valid: false,
          error: "Image must be under 5MB",
        };
      }

      return { valid: true, error: "" };
    }, []);

    /**
     * Handle file selection with compression (Subtask 11.1, 11.3, Task 22)
     * Requirements: 3.1, 3.2, 3.3
     */
    const handleFileSelect = useCallback(
      async (file) => {
        if (!file) return;

        // Validate file
        const validation = validateFile(file);
        if (!validation.valid) {
          setValidationError(validation.error);
          setSelectedFile(null);
          setPreviewUrl(initialValue);
          return;
        }

        // Clear any previous errors
        setValidationError("");
        setOriginalFileSize(file.size);

        try {
          let processedFile = file;

          // Check if compression is needed (files over 1MB)
          if (needsCompression(file, 1024 * 1024)) {
            setIsCompressing(true);
            setCompressionProgress(0);

            // Compress image with progress tracking
            processedFile = await compressImage(file, {
              maxWidth: 1024,
              maxHeight: 1024,
              quality: 0.85,
              onProgress: (progress) => {
                setCompressionProgress(progress);
              },
            });

            setCompressedFileSize(processedFile.size);
            setIsCompressing(false);
          } else {
            setCompressedFileSize(file.size);
          }

          // Set selected file (compressed or original)
          setSelectedFile(processedFile);

          // Create preview URL (Requirement 3.4)
          const reader = new FileReader();
          reader.onloadend = () => {
            setPreviewUrl(reader.result);
          };
          reader.readAsDataURL(processedFile);
        } catch (error) {
          setIsCompressing(false);
          setValidationError(`Failed to process image: ${error.message}`);
          setSelectedFile(null);
          setPreviewUrl(initialValue);
        }
      },
      [validateFile, initialValue]
    );

    /**
     * Handle file input change (Subtask 11.1)
     */
    const handleFileInputChange = (e) => {
      const file = e.target.files?.[0];
      if (file) {
        handleFileSelect(file);
      }
    };

    /**
     * Handle click to upload (Subtask 11.1)
     */
    const handleClickToUpload = () => {
      fileInputRef.current?.click();
    };

    /**
     * Handle drag events (Subtask 11.1)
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

      const file = e.dataTransfer.files?.[0];
      if (file) {
        handleFileSelect(file);
      }
    };

    /**
     * Handle remove image
     */
    const handleRemoveImage = () => {
      setSelectedFile(null);
      setPreviewUrl(initialValue);
      setValidationError("");
      setUploadProgress(0);
      setCompressionProgress(0);
      setOriginalFileSize(0);
      setCompressedFileSize(0);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    };

    /**
     * Handle continue button click (Subtask 11.3, 11.4)
     * Requirements: 3.4, 3.5
     * Task 25: Handle errors gracefully with retry option
     */
    const handleContinue = async () => {
      if (!selectedFile) {
        // If no file selected, just continue (this step is optional)
        if (onContinue) {
          onContinue(initialValue || null);
        }
        return;
      }

      setIsUploading(true);
      setValidationError("");

      try {
        // Upload profile picture with progress tracking
        const result = await uploadProfilePicture(selectedFile, (progress) => {
          setUploadProgress(progress);
        });

        if (result.success) {
          // Call onContinue callback with the uploaded image URL and user data
          if (onContinue) {
            onContinue(result.data.profile_picture, result.data.user);
          }
        } else {
          setValidationError(
            result.error || "Failed to upload image. Please try again."
          );
        }
      } catch (error) {
        setValidationError(
          error.message || "Failed to upload image. Please try again."
        );
      } finally {
        setIsUploading(false);
        setUploadProgress(0);
      }
    };

    /**
     * Handle skip button click (Subtask 11.4)
     * Requirement: 8.1
     */
    const handleSkip = () => {
      if (onSkip) {
        onSkip();
      }
    };

    return (
      <div className="space-y-6">
        {/* Header - Task 26: Add entrance animations */}
        <header className="text-center space-y-2 animate-fade-in-down">
          <h2
            className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white"
            id="profile-picture-heading"
          >
            Add a Profile Picture
          </h2>
          <p
            className="text-base sm:text-lg text-gray-600 dark:text-gray-300"
            id="profile-picture-description"
          >
            Help others recognize you (optional)
          </p>
        </header>

        {/* Upload Interface (Subtask 11.1) - Task 26: Add entrance animations */}
        <div
          className="space-y-4 animate-fade-in-up animation-delay-200"
          role="region"
          aria-labelledby="profile-picture-heading"
        >
          {/* Preview or Dropzone */}
          {previewUrl ? (
            /* Image Preview (Subtask 11.3) */
            <div className="space-y-4">
              <div className="flex justify-center">
                <div className="relative group">
                  <img
                    src={previewUrl}
                    alt="Your profile picture preview"
                    className="w-48 h-48 sm:w-56 sm:h-56 rounded-full object-cover border-4 border-blue-500 dark:border-blue-400 shadow-lg"
                  />

                  {/* Remove button overlay - Touch-friendly on mobile */}
                  <button
                    onClick={handleRemoveImage}
                    className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-full opacity-0 group-hover:opacity-100 sm:opacity-0 active:opacity-100 transition-opacity duration-200 min-h-[44px] min-w-[44px] focus:opacity-100 focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-blue-500"
                    aria-label="Remove profile picture"
                    type="button"
                  >
                    <svg
                      className="w-10 h-10 sm:w-12 sm:h-12 text-white"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                      />
                    </svg>
                  </button>
                </div>
              </div>

              {/* File info */}
              {selectedFile && (
                <div className="text-center text-sm text-gray-600 dark:text-gray-400 space-y-1">
                  <p className="font-medium">{selectedFile.name}</p>
                  <p>{formatFileSize(selectedFile.size)}</p>
                  {originalFileSize > 0 &&
                    compressedFileSize > 0 &&
                    originalFileSize !== compressedFileSize && (
                      <p className="text-xs text-green-600 dark:text-green-400">
                        Compressed from {formatFileSize(originalFileSize)}(
                        {Math.round(
                          (1 - compressedFileSize / originalFileSize) * 100
                        )}
                        % smaller)
                      </p>
                    )}
                </div>
              )}

              {/* Change image button */}
              <div className="flex justify-center">
                <Button
                  variant="outline"
                  onClick={handleClickToUpload}
                  disabled={isUploading || isCompressing}
                  className="w-full sm:w-auto focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                  aria-label="Change profile picture"
                >
                  <span className="flex items-center justify-center gap-2">
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                      />
                    </svg>
                    Change Image
                  </span>
                </Button>
              </div>
            </div>
          ) : (
            /* Dropzone (Subtask 11.1) - Responsive and touch-friendly */
            <div
              onDragEnter={handleDragEnter}
              onDragLeave={handleDragLeave}
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              onClick={handleClickToUpload}
              className={`
              relative border-3 border-dashed rounded-2xl p-6 sm:p-8 lg:p-12
              transition-all duration-200 cursor-pointer
              min-h-[280px] sm:min-h-[320px]
              flex items-center justify-center
              active:scale-95 sm:active:scale-100
              focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
              ${
                isDragging
                  ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20 scale-105"
                  : "border-gray-300 dark:border-gray-600 hover:border-blue-400 dark:hover:border-blue-500 hover:bg-gray-50 dark:hover:bg-gray-800/50"
              }
            `}
              role="button"
              tabIndex={0}
              aria-label="Click or drag and drop to upload profile picture"
              aria-describedby="profile-picture-description upload-requirements"
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handleClickToUpload();
                }
              }}
            >
              <div className="flex flex-col items-center justify-center space-y-4 text-center">
                {/* Upload icon */}
                <div
                  className={`
                w-20 h-20 sm:w-24 sm:h-24 rounded-full flex items-center justify-center
                ${
                  isDragging
                    ? "bg-blue-100 dark:bg-blue-800"
                    : "bg-gray-100 dark:bg-gray-700"
                }
                transition-colors duration-200
              `}
                >
                  <svg
                    className={`
                    w-10 h-10 sm:w-12 sm:h-12
                    ${
                      isDragging
                        ? "text-blue-600 dark:text-blue-400"
                        : "text-gray-400 dark:text-gray-500"
                    }
                  `}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                    />
                  </svg>
                </div>

                {/* Upload instructions */}
                <div className="space-y-2">
                  <p className="text-lg sm:text-xl font-semibold text-gray-900 dark:text-white">
                    {isDragging
                      ? "Drop your image here"
                      : "Drag & drop your image"}
                  </p>
                  <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400">
                    or click to browse
                  </p>
                </div>

                {/* File requirements */}
                <div
                  id="upload-requirements"
                  className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 space-y-1"
                >
                  <p>Supported formats: JPEG, PNG, GIF</p>
                  <p>Maximum size: 5MB</p>
                </div>
              </div>
            </div>
          )}

          {/* Hidden file input */}
          <input
            ref={fileInputRef}
            type="file"
            accept={ALLOWED_TYPES.join(",")}
            onChange={handleFileInputChange}
            className="hidden"
            aria-label="File input for profile picture"
          />

          {/* Compression Progress (Task 22) */}
          {isCompressing && compressionProgress > 0 && (
            <div className="space-y-2 animate-slide-down">
              <div className="flex justify-between text-sm text-gray-600 dark:text-gray-400">
                <span>Compressing image...</span>
                <span>{compressionProgress}%</span>
              </div>
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-green-600 dark:bg-green-500 h-full transition-all duration-300 ease-out"
                  style={{ width: `${compressionProgress}%` }}
                  role="progressbar"
                  aria-valuenow={compressionProgress}
                  aria-valuemin="0"
                  aria-valuemax="100"
                />
              </div>
            </div>
          )}

          {/* Upload Progress (Subtask 11.3) */}
          {isUploading && uploadProgress > 0 && (
            <div className="space-y-2 animate-slide-down">
              <div className="flex justify-between text-sm text-gray-600 dark:text-gray-400">
                <span>Uploading...</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-blue-600 dark:bg-blue-500 h-full transition-all duration-300 ease-out"
                  style={{ width: `${uploadProgress}%` }}
                  role="progressbar"
                  aria-valuenow={uploadProgress}
                  aria-valuemin="0"
                  aria-valuemax="100"
                />
              </div>
            </div>
          )}

          {/* Validation Error (Subtask 11.2) - Task 25: Enhanced error display with retry */}
          {validationError && (
            <ErrorDisplay
              error={validationError}
              onRetry={
                validationError.includes("upload") ||
                validationError.includes("network")
                  ? handleContinue
                  : null
              }
              isRetryable={
                validationError.includes("upload") ||
                validationError.includes("network") ||
                validationError.includes("Failed")
              }
              variant="inline"
            />
          )}

          {/* Info box */}
          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <svg
                className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <div className="text-sm text-blue-800 dark:text-blue-300">
                <p className="font-semibold mb-1">
                  Tips for a great profile picture:
                </p>
                <ul className="space-y-1 list-disc list-inside">
                  <li>Use a clear, well-lit photo</li>
                  <li>Make sure your face is visible</li>
                  <li>Square images work best</li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Buttons (Subtask 11.4) */}
        <div className="flex flex-col gap-3 pt-4">
          {/* Continue Button */}
          <Button
            variant="primary"
            onClick={handleContinue}
            disabled={isUploading || isCompressing || loading}
            className="w-full"
            aria-label="Continue to next step"
          >
            <span className="flex items-center justify-center gap-2">
              {isCompressing ? (
                <>
                  <svg
                    className="w-5 h-5 animate-spin"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  Compressing...
                </>
              ) : isUploading || loading ? (
                <>
                  <svg
                    className="w-5 h-5 animate-spin"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  {isUploading ? "Uploading..." : "Saving..."}
                </>
              ) : (
                <>
                  Continue
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 5l7 7-7 7"
                    />
                  </svg>
                </>
              )}
            </span>
          </Button>
        </div>

        {/* CSS for animations - Task 26: Enhanced animations */}
        <style>{`
        @keyframes slide-down {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes fade-in-down {
          from {
            opacity: 0;
            transform: translateY(-20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes fade-in-up {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .animate-slide-down {
          animation: slide-down 0.3s ease-out forwards;
        }

        .animate-fade-in-down {
          animation: fade-in-down 0.5s ease-out forwards;
        }

        .animate-fade-in-up {
          animation: fade-in-up 0.5s ease-out forwards;
        }

        .animation-delay-200 {
          animation-delay: 0.2s;
          opacity: 0;
        }
      `}</style>
      </div>
    );
  }
);

OnboardingProfilePicture.displayName = "OnboardingProfilePicture";

export default OnboardingProfilePicture;
