import { useState } from 'react';
import Header from './Header';
import MobileNav from './MobileNav';
import Footer from './Footer';
import CreatePostModal from '../posts/CreatePostModal';
import AuthPromptModal from '../auth/AuthPromptModal';
import { useNavigate } from 'react-router-dom';
import useAuthPrompt from '../../hooks/useAuthPrompt';

/**
 * BasicLayout - A simplified layout without FeedContext dependency
 * Used for pages that don't need feed management (Search, PostDetail, etc.)
 */
const BasicLayout = ({ children }) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isCreatePostModalOpen, setIsCreatePostModalOpen] = useState(false);
  const navigate = useNavigate();
  const { isOpen, pendingAction, clearPendingAction } = useAuthPrompt();

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  const handleCreatePost = () => {
    setIsCreatePostModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsCreatePostModalOpen(false);
  };

  const handlePostCreated = (newPost) => {
    // Navigate to the new post or dashboard after creation
    setIsCreatePostModalOpen(false);
    if (newPost?.id) {
      navigate(`/posts/${newPost.id}`);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex flex-col">
      {/* Header */}
      <Header 
        onMobileMenuToggle={toggleMobileMenu}
        onCreatePost={handleCreatePost}
      />

      {/* Mobile Navigation */}
      <MobileNav isOpen={isMobileMenuOpen} onClose={() => setIsMobileMenuOpen(false)} />

      {/* Create Post Modal */}
      <CreatePostModal
        isOpen={isCreatePostModalOpen}
        onClose={handleCloseModal}
        onPostCreated={handlePostCreated}
      />

      {/* Auth Prompt Modal */}
      <AuthPromptModal
        isOpen={isOpen}
        onClose={clearPendingAction}
        pendingAction={pendingAction}
      />

      {/* Main Content Area */}
      <div className="flex-grow max-w-7xl mx-auto px-3 sm:px-4 md:px-6 lg:px-8 py-4 sm:py-6 w-full">
        {children}
      </div>

      {/* Footer */}
      <Footer />
    </div>
  );
};

export default BasicLayout;
