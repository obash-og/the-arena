import { useState, cloneElement } from 'react';
import Header from './Header';
import MobileNav from './MobileNav';
import Footer from './Footer';
import CreatePostModal from '../posts/CreatePostModal';
import { useFeed } from '../../contexts/FeedContext';

const DashboardLayout = ({ children, leftSidebar, rightSidebar }) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isCreatePostModalOpen, setIsCreatePostModalOpen] = useState(false);
  const { addPost } = useFeed();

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
    addPost(newPost);
    setIsCreatePostModalOpen(false);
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

      {/* Main Content Area */}
      <div className="flex-grow max-w-7xl mx-auto px-3 sm:px-4 md:px-6 lg:px-8 py-4 sm:py-6 w-full">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-5 lg:gap-6 lg:h-[calc(100vh-5rem)]">
          {/* Left Sidebar - Hidden on mobile, collapsible on tablet, visible on desktop */}
          {leftSidebar && (
            <aside className="hidden md:block md:col-span-12 lg:col-span-3 lg:overflow-y-auto lg:h-full scrollbar-hide">
              <div className="space-y-4">
                {cloneElement(leftSidebar, { onCreatePost: handleCreatePost })}
              </div>
            </aside>
          )}

          {/* Center Content - Full width on mobile, adjusted for tablet/desktop */}
          <main className={`w-full lg:overflow-y-auto lg:h-full scrollbar-hide ${
            leftSidebar && rightSidebar 
              ? 'md:col-span-12 lg:col-span-6' 
              : leftSidebar || rightSidebar 
              ? 'md:col-span-12 lg:col-span-9' 
              : 'md:col-span-12'
          }`}>
            {children}
          </main>

          {/* Right Sidebar - Hidden on mobile, collapsible on tablet, visible on desktop */}
          {rightSidebar && (
            <aside className="hidden md:block md:col-span-12 lg:col-span-3 lg:overflow-y-auto lg:h-full scrollbar-hide">
              <div className="space-y-4">
                {rightSidebar}
              </div>
            </aside>
          )}
        </div>
      </div>

      {/* Footer */}
      <Footer />
    </div>
  );
};

export default DashboardLayout;
