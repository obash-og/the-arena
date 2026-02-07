import { useState, useEffect, useMemo, useCallback } from 'react';
import Modal from '../shared/Modal';
import Button from '../shared/Button';
import TextPostTab from './TextPostTab';
import ImagePostTab from './ImagePostTab';
import VideoPostTab from './VideoPostTab';
import usePostCreation from '../../hooks/usePostCreation';
import { useFeed } from '../../contexts/FeedContext';

const EditPostModal = ({ isOpen, onClose, post }) => {
  const [activeTab, setActiveTab] = useState('text');
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  
  const { updatePost, loading } = usePostCreation();
  const { updatePost: updateFeedPost } = useFeed();

  // Text post state
  const [textContent, setTextContent] = useState('');

  // Image post state
  const [imageCaption, setImageCaption] = useState('');
  const [image, setImage] = useState(null);

  // Video post state
  const [videoUrl, setVideoUrl] = useState('');
  const [videoCaption, setVideoCaption] = useState('');

  // Common state
  const [selectedLeagues, setSelectedLeagues] = useState([]);

  // Pre-fill form with existing post data
  useEffect(() => {
    if (post && isOpen) {
      setActiveTab(post.post_type);
      
      if (post.post_type === 'text') {
        setTextContent(post.content || '');
      } else if (post.post_type === 'image') {
        setImageCaption(post.content || '');
        // Note: We can't pre-fill the image file, but we can show the existing image URL
      } else if (post.post_type === 'video') {
        setVideoUrl(post.video_url || '');
        setVideoCaption(post.content || '');
      }

      // Set league tags
      if (post.league_tags && Array.isArray(post.league_tags)) {
        setSelectedLeagues(post.league_tags.map(tag => tag.code || tag));
      }
    }
  }, [post, isOpen]);

  const tabs = [
    { id: 'text', label: 'Text', icon: '📝' },
    { id: 'image', label: 'Image', icon: '🖼️' },
    { id: 'video', label: 'Video', icon: '🎥' },
  ];

  const handleClose = () => {
    if (!loading) {
      resetForm();
      onClose();
    }
  };

  const resetForm = () => {
    setTextContent('');
    setImageCaption('');
    setImage(null);
    setVideoUrl('');
    setVideoCaption('');
    setSelectedLeagues([]);
    setSuccessMessage('');
    setErrorMessage('');
  };

  const isPostValid = useMemo(() => {
    if (activeTab === 'text') {
      return textContent.trim().length > 0;
    } else if (activeTab === 'image') {
      // For editing, image is optional if one already exists
      return true;
    } else if (activeTab === 'video') {
      return videoUrl.trim().length > 0;
    }
    return false;
  }, [activeTab, textContent, videoUrl]);

  const handleSubmit = async () => {
    if (!isPostValid) {
      setErrorMessage('Please complete all required fields');
      return;
    }

    setErrorMessage('');
    setSuccessMessage('');

    try {
      // Prepare post data
      const postData = {
        post_type: activeTab,
        league_tags: selectedLeagues,
      };

      if (activeTab === 'text') {
        postData.content = textContent;
      } else if (activeTab === 'image') {
        postData.content = imageCaption;
        if (image) {
          postData.image = image;
        }
      } else if (activeTab === 'video') {
        postData.content = videoCaption;
        postData.video_url = videoUrl;
      }

      // Update post via API
      const result = await updatePost(post.id, postData);

      if (result.success) {
        // Update post in feed
        updateFeedPost(post.id, result.data);
        
        // Show success message
        setSuccessMessage('Post updated successfully!');

        // Reset and close after short delay
        setTimeout(() => {
          resetForm();
          setSuccessMessage('');
          onClose();
        }, 1000);
      } else {
        setErrorMessage(result.error || 'Failed to update post');
      }
    } catch (error) {
      console.error('Failed to update post:', error);
      setErrorMessage('An unexpected error occurred');
    }
  };

  const isSubmitDisabled = !isPostValid || loading;

  if (!post) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Edit Post"
      size="lg"
    >
      <div className="space-y-4">
        {/* Tabs - disabled for editing, show current type only */}
        <div className="flex border-b border-border-light dark:border-border-dark">
          {tabs.map(tab => (
            <button
              key={tab.id}
              disabled={tab.id !== activeTab}
              className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${
                activeTab === tab.id
                  ? 'text-primary-600 dark:text-primary-400 border-b-2 border-primary-600 dark:border-primary-400'
                  : 'text-gray-400 dark:text-gray-600 cursor-not-allowed'
              }`}
            >
              <span className="mr-2">{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="min-h-[300px]">
          {activeTab === 'text' && (
            <TextPostTab
              key="text-tab"
              content={textContent}
              setContent={setTextContent}
              selectedLeagues={selectedLeagues}
              setSelectedLeagues={setSelectedLeagues}
            />
          )}

          {activeTab === 'image' && (
            <div className="space-y-4">
              {/* Show existing image if no new image selected */}
              {!image && post.image && (
                <div className="mb-4">
                  <label className="block text-sm font-medium mb-2 text-text-light dark:text-text-dark">
                    Current Image
                  </label>
                  <img 
                    src={post.image} 
                    alt="Current post" 
                    className="w-full rounded-lg max-h-96 object-contain bg-gray-100 dark:bg-gray-800"
                  />
                  <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                    Upload a new image below to replace this one
                  </p>
                </div>
              )}
              
              <ImagePostTab
                caption={imageCaption}
                setCaption={setImageCaption}
                image={image}
                setImage={setImage}
                selectedLeagues={selectedLeagues}
                setSelectedLeagues={setSelectedLeagues}
              />
            </div>
          )}

          {activeTab === 'video' && (
            <VideoPostTab
              videoUrl={videoUrl}
              setVideoUrl={setVideoUrl}
              caption={videoCaption}
              setCaption={setVideoCaption}
              selectedLeagues={selectedLeagues}
              setSelectedLeagues={setSelectedLeagues}
            />
          )}
        </div>

        {/* Success/Error Messages */}
        {successMessage && (
          <div className="p-3 rounded-lg bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200 text-sm">
            {successMessage}
          </div>
        )}
        
        {errorMessage && (
          <div className="p-3 rounded-lg bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-200 text-sm">
            {errorMessage}
          </div>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t border-border-light dark:border-border-dark">
          <Button
            variant="secondary"
            onClick={handleClose}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleSubmit}
            disabled={isSubmitDisabled}
          >
            {loading ? 'Updating...' : 'Update Post'}
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default EditPostModal;
