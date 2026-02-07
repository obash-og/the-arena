import { useState, useRef } from 'react';
import Button from '../shared/Button';
import LeagueTagSelector from './LeagueTagSelector';

const ImagePostTab = ({ 
  caption, 
  setCaption, 
  image, 
  setImage, 
  selectedLeagues, 
  setSelectedLeagues 
}) => {
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
  const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/gif'];

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setError('');

    // Validate file type
    if (!ALLOWED_TYPES.includes(file.type)) {
      setError('Please upload a JPEG, PNG, or GIF image');
      return;
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      setError('Image size must be less than 10MB');
      return;
    }

    // Set image and create preview
    setImage(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setPreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveImage = () => {
    setImage(null);
    setPreview(null);
    setError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleCaptionChange = (e) => {
    const newCaption = e.target.value;
    if (newCaption.length <= 5000) {
      setCaption(newCaption);
    }
  };

  return (
    <div className="space-y-4">
      {/* Image Upload Area */}
      <div>
        <label className="block text-sm font-medium mb-2 text-text-light dark:text-text-dark">
          Upload Image
        </label>
        
        {!preview ? (
          <div 
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-border-light dark:border-border-dark rounded-lg p-8 text-center cursor-pointer hover:border-primary-500 dark:hover:border-primary-400 transition-colors"
          >
            <svg 
              className="mx-auto h-12 w-12 text-gray-400 dark:text-gray-500" 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                strokeWidth={2} 
                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" 
              />
            </svg>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
              Click to upload or drag and drop
            </p>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-500">
              JPEG, PNG, or GIF (max 10MB)
            </p>
          </div>
        ) : (
          <div className="relative">
            <img 
              src={preview} 
              alt="Preview" 
              className="w-full rounded-lg max-h-96 object-contain bg-gray-100 dark:bg-gray-800"
            />
            <button
              type="button"
              onClick={handleRemoveImage}
              className="absolute top-2 right-2 p-2 bg-red-600 text-white rounded-full hover:bg-red-700 transition-colors"
              aria-label="Remove image"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/gif"
          onChange={handleFileSelect}
          className="hidden"
        />

        {error && (
          <p className="mt-2 text-sm text-error-light dark:text-error-dark">
            {error}
          </p>
        )}
      </div>

      {/* Caption */}
      <div>
        <label 
          htmlFor="image-caption" 
          className="block text-sm font-medium mb-2 text-text-light dark:text-text-dark"
        >
          Caption (Optional)
        </label>
        <textarea
          id="image-caption"
          value={caption}
          onChange={handleCaptionChange}
          placeholder="Add a caption to your image... Use #hashtags!"
          className="w-full px-4 py-3 rounded-lg border border-border-light dark:border-border-dark bg-white dark:bg-background-dark-secondary text-text-light dark:text-text-dark focus:outline-none focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 resize-none"
          rows={4}
        />
        <p className="mt-1 text-xs text-right text-gray-500 dark:text-gray-400">
          {caption.length} / 5000
        </p>
      </div>

      <LeagueTagSelector 
        selectedLeagues={selectedLeagues}
        onChange={setSelectedLeagues}
      />
    </div>
  );
};

export default ImagePostTab;
