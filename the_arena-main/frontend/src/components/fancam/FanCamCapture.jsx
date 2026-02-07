import { useState, useRef, useEffect } from 'react';
import Button from '../shared/Button';
import Modal from '../shared/Modal';
import useFanCam from '../../hooks/useFanCam';
import { checkGameAvailability, isWindowActive } from '../../services/fancamAvailability';
import { toast } from '../../utils/toast';

const FanCamCapture = ({ game, gameId, onUploadSuccess }) => {
  const { uploadContent } = useFanCam();
  const [isOpen, setIsOpen] = useState(false);
  const [captureMode, setCaptureMode] = useState('photo'); // 'photo' or 'video'
  const [selectedFile, setSelectedFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [caption, setCaption] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  const [recordingTime, setRecordingTime] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [mediaStream, setMediaStream] = useState(null);
  
  // Check game availability
  const availability = game ? checkGameAvailability(game) : null;
  const isAvailable = game ? isWindowActive(game) : false;
  
  const fileInputRef = useRef(null);
  const videoRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const recordingIntervalRef = useRef(null);

  const MAX_PHOTO_SIZE = 5 * 1024 * 1024; // 5MB
  const MAX_VIDEO_SIZE = 20 * 1024 * 1024; // 20MB
  const MAX_VIDEO_DURATION = 15; // 15 seconds

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setError(null);

    // Validate file type
    if (captureMode === 'photo') {
      if (!file.type.startsWith('image/')) {
        setError('Please select an image file (JPEG, PNG, GIF)');
        return;
      }
      if (file.size > MAX_PHOTO_SIZE) {
        setError('Photo size must be less than 5MB');
        return;
      }
    } else if (captureMode === 'video') {
      if (!file.type.startsWith('video/')) {
        setError('Please select a video file');
        return;
      }
      if (file.size > MAX_VIDEO_SIZE) {
        setError('Video size must be less than 20MB');
        return;
      }
    }

    setSelectedFile(file);
    
    // Create preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setPreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const startVideoRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: true, 
        audio: true 
      });
      
      // Set stream and recording state first, which will render the video element
      setMediaStream(stream);
      setIsRecording(true);
      setRecordingTime(0);
      setError(null);

    } catch (err) {
      setError('Unable to access camera. Please check permissions.');
      console.error('Error accessing media devices:', err);
    }
  };

  // Effect to set up MediaRecorder once video element is ready
  useEffect(() => {
    if (isRecording && mediaStream && videoRef.current) {
      // Set up video element
      videoRef.current.srcObject = mediaStream;
      videoRef.current.play();

      // Set up MediaRecorder
      const mediaRecorder = new MediaRecorder(mediaStream);
      mediaRecorderRef.current = mediaRecorder;
      
      const chunks = [];
      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunks.push(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        const file = new File([blob], 'recording.webm', { type: 'video/webm' });
        
        if (file.size > MAX_VIDEO_SIZE) {
          setError('Video size exceeds 20MB. Please record a shorter video.');
          return;
        }
        
        setSelectedFile(file);
        setPreview(URL.createObjectURL(blob));
        
        // Stop all tracks
        mediaStream.getTracks().forEach(track => track.stop());
        setMediaStream(null);
      };

      mediaRecorder.start();

      // Start timer
      recordingIntervalRef.current = setInterval(() => {
        setRecordingTime((prev) => {
          if (prev >= MAX_VIDEO_DURATION) {
            stopVideoRecording();
            return prev;
          }
          return prev + 1;
        });
      }, 1000);
    }
  }, [isRecording, mediaStream]);

  const stopVideoRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
      }
      
      if (mediaStream) {
        mediaStream.getTracks().forEach(track => track.stop());
      }
      
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      setError('Please select or capture content first');
      return;
    }

    // Check availability before upload
    if (!isAvailable) {
      const message = availability?.message || 'Fan-Cam is not available for this match';
      
      // Show clear guidance on when feature will be available
      let detailedMessage = message;
      if (availability?.window_start && availability.status === 'upcoming') {
        const windowDate = new Date(availability.window_start);
        detailedMessage = `${message}\n\nWindow opens: ${windowDate.toLocaleString()}`;
      } else if (availability?.status === 'closed') {
        detailedMessage = `${message}\n\nThe availability window has closed for this match.`;
      }
      
      setError(detailedMessage);
      return;
    }

    setUploading(true);
    setError(null);

    try {
      await uploadContent(gameId, selectedFile, caption, captureMode);

      // Reset form
      setSelectedFile(null);
      setPreview(null);
      setCaption('');
      setIsOpen(false);
      
      if (onUploadSuccess) {
        onUploadSuccess();
      }
    } catch (err) {
      // Error handling is now done in useFanCam hook with toast notifications
      // Display inline error message with availability details
      let errorMessage = err.message || 'Failed to upload content';
      
      if (err.availability) {
        // Display window open/close times in user's local timezone
        if (err.availability.window_start && err.availability.status === 'upcoming') {
          const windowDate = new Date(err.availability.window_start);
          errorMessage += `\n\nWindow opens: ${windowDate.toLocaleString()}`;
        } else if (err.availability.window_end && err.availability.status === 'closed') {
          const windowDate = new Date(err.availability.window_end);
          errorMessage += `\n\nWindow closed: ${windowDate.toLocaleString()}`;
        }
      }
      
      setError(errorMessage);
    } finally {
      setUploading(false);
    }
  };

  const handleClose = () => {
    if (isRecording) {
      stopVideoRecording();
    }
    if (mediaStream) {
      mediaStream.getTracks().forEach(track => track.stop());
      setMediaStream(null);
    }
    setIsOpen(false);
    setSelectedFile(null);
    setPreview(null);
    setCaption('');
    setError(null);
  };

  const handleOpenModal = () => {
    if (!isAvailable) {
      // Provide fallback messages for missing availability data
      let message = 'Fan-Cam is not available for this match';
      let toastOptions = {};
      
      if (availability) {
        message = availability.message || message;
        
        // Display window open/close times in user's local timezone
        if (availability.window_start && availability.status === 'upcoming') {
          const windowDate = new Date(availability.window_start);
          toastOptions.info = `Opens ${windowDate.toLocaleString()}`;
        } else if (availability.status === 'closed') {
          toastOptions.info = 'The availability window has closed';
        }
      } else {
        toastOptions.info = 'Availability information is not available';
      }
      
      toast.error(message, 4000, toastOptions);
      return;
    }
    setIsOpen(true);
  };

  return (
    <>
      <Button 
        onClick={handleOpenModal} 
        variant="primary"
        disabled={!isAvailable}
        title={!isAvailable ? (availability?.message || 'Fan-Cam is not available') : 'Share your Fan-Cam'}
      >
        📸 Share Fan-Cam
      </Button>
      
      {!isAvailable && (
        <div className="mt-2 text-sm">
          {availability ? (
            <>
              <p className="text-gray-600 dark:text-gray-400">
                {availability.message || 'Fan-Cam is not available for this match'}
              </p>
              {/* Display window open/close times in user's local timezone */}
              {availability.window_start && availability.status === 'upcoming' && (
                <p className="text-gray-500 dark:text-gray-500 mt-1">
                  Opens: {new Date(availability.window_start).toLocaleString()}
                </p>
              )}
              {availability.window_end && availability.status === 'closed' && (
                <p className="text-gray-500 dark:text-gray-500 mt-1">
                  Closed: {new Date(availability.window_end).toLocaleString()}
                </p>
              )}
            </>
          ) : (
            <p className="text-gray-500 dark:text-gray-400">
              Availability information is not available
            </p>
          )}
        </div>
      )}

      <Modal isOpen={isOpen} onClose={handleClose} title="Share Your Fan-Cam">
        <div className="space-y-4">
          {/* Mode selector */}
          <div className="flex space-x-2">
            <button
              onClick={() => {
                setCaptureMode('photo');
                setSelectedFile(null);
                setPreview(null);
              }}
              className={`flex-1 py-2 px-4 rounded-lg font-medium transition-colors ${
                captureMode === 'photo'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
              }`}
            >
              📷 Photo
            </button>
            <button
              onClick={() => {
                setCaptureMode('video');
                setSelectedFile(null);
                setPreview(null);
              }}
              className={`flex-1 py-2 px-4 rounded-lg font-medium transition-colors ${
                captureMode === 'video'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
              }`}
            >
              🎥 Video
            </button>
          </div>

          {/* Error message */}
          {error && (
            <div className="bg-red-100 dark:bg-red-900 border border-red-400 dark:border-red-700 text-red-700 dark:text-red-200 px-4 py-3 rounded">
              <div className="whitespace-pre-line">{error}</div>
            </div>
          )}

          {/* Preview or capture area */}
          <div className="bg-gray-100 dark:bg-gray-800 rounded-lg p-4 min-h-[300px] flex items-center justify-center">
            {preview ? (
              <div className="w-full">
                {captureMode === 'photo' ? (
                  <img
                    src={preview}
                    alt="Preview"
                    className="w-full h-auto rounded-lg"
                  />
                ) : (
                  <video
                    src={preview}
                    controls
                    className="w-full h-auto rounded-lg"
                  />
                )}
              </div>
            ) : isRecording ? (
              <div className="w-full space-y-4">
                <video
                  ref={videoRef}
                  className="w-full h-auto rounded-lg"
                  muted
                />
                <div className="text-center">
                  <div className="text-2xl font-bold text-red-600 dark:text-red-400">
                    {recordingTime}s / {MAX_VIDEO_DURATION}s
                  </div>
                  <Button
                    onClick={stopVideoRecording}
                    variant="danger"
                    className="mt-2"
                  >
                    ⏹ Stop Recording
                  </Button>
                </div>
              </div>
            ) : (
              <div className="text-center space-y-4">
                <p className="text-gray-600 dark:text-gray-400">
                  {captureMode === 'photo'
                    ? 'Select a photo to upload (max 5MB)'
                    : 'Record or select a video (max 15s, 20MB)'}
                </p>
                <div className="space-y-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={captureMode === 'photo' ? 'image/*' : 'video/*'}
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                  <Button
                    onClick={() => fileInputRef.current?.click()}
                    variant="secondary"
                  >
                    📁 Choose File
                  </Button>
                  
                  {captureMode === 'video' && (
                    <Button
                      onClick={startVideoRecording}
                      variant="primary"
                    >
                      🎥 Start Recording
                    </Button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Caption input */}
          {selectedFile && !isRecording && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Caption (optional)
              </label>
              <textarea
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Add a caption to your fan-cam..."
                maxLength={500}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
              />
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                {caption.length}/500 characters
              </p>
            </div>
          )}

          {/* Action buttons */}
          {selectedFile && !isRecording && (
            <div className="flex space-x-2">
              <Button
                onClick={() => {
                  setSelectedFile(null);
                  setPreview(null);
                  setCaption('');
                }}
                variant="secondary"
                className="flex-1"
              >
                Clear
              </Button>
              <Button
                onClick={handleUpload}
                variant="primary"
                disabled={uploading}
                className="flex-1"
              >
                {uploading ? 'Uploading...' : 'Upload'}
              </Button>
            </div>
          )}
        </div>
      </Modal>
    </>
  );
};

export default FanCamCapture;
