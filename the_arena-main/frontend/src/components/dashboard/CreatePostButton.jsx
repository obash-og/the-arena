import { useState, lazy, Suspense } from 'react';
import Button from '../shared/Button';

// Lazy load the modal to reduce initial bundle size
const CreatePostModal = lazy(() => import('../posts/CreatePostModal'));

const CreatePostButton = ({ defaultCommunity, onPostCreated }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleOpenModal = () => {
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  const handlePostCreated = (post) => {
    // Post is already added to feed via FeedContext in the modal
    console.log('Post created:', post);

    // Call parent callback if provided
    if (onPostCreated) {
      onPostCreated(post);
    }
  };

  return (
    <>
      <Button
        onClick={handleOpenModal}
        variant="primary"
        className="w-full justify-center gap-2"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
        </svg>
        Create Post
      </Button>

      {isModalOpen && (
        <Suspense fallback={null}>
          <CreatePostModal
            isOpen={isModalOpen}
            onClose={handleCloseModal}
            onPostCreated={handlePostCreated}
            defaultCommunity={defaultCommunity}
          />
        </Suspense>
      )}
    </>
  );
};

export default CreatePostButton;
