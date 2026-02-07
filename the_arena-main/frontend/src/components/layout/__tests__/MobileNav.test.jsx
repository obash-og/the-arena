import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import MobileNav from '../MobileNav';
import { AuthProvider } from '../../../contexts/AuthContext';

// Mock AuthContext
vi.mock('../../../contexts/AuthContext', () => ({
  AuthProvider: ({ children }) => children,
  useAuth: vi.fn(() => ({
    isAuthenticated: false,
    isCommunityManager: vi.fn(() => false),
    isStaff: vi.fn(() => false),
  })),
}));

const renderMobileNav = (props = {}) => {
  const defaultProps = {
    isOpen: true,
    onClose: vi.fn(),
    ...props,
  };

  return render(
    <BrowserRouter>
      <AuthProvider>
        <MobileNav {...defaultProps} />
      </AuthProvider>
    </BrowserRouter>
  );
};

describe('MobileNav', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Rendering', () => {
    it('should render when isOpen is true', () => {
      renderMobileNav({ isOpen: true });
      expect(screen.getByRole('navigation', { name: /mobile navigation/i })).toBeInTheDocument();
    });

    it('should render public navigation items for unauthenticated users', () => {
      renderMobileNav();
      
      expect(screen.getByText('Feed')).toBeInTheDocument();
      expect(screen.getByText('Communities')).toBeInTheDocument();
      expect(screen.getByText('Leaderboard')).toBeInTheDocument();
      expect(screen.getByText('Search')).toBeInTheDocument();
      
      // Should not show authenticated-only items
      expect(screen.queryByText('Home')).not.toBeInTheDocument();
      expect(screen.queryByText('Predictions')).not.toBeInTheDocument();
      expect(screen.queryByText('Fan-Cam')).not.toBeInTheDocument();
      expect(screen.queryByText('My Stats')).not.toBeInTheDocument();
      expect(screen.queryByText('Profile')).not.toBeInTheDocument();
      expect(screen.queryByText('Feedback')).not.toBeInTheDocument();
    });

    it('should render sign-in buttons for unauthenticated users', () => {
      renderMobileNav();
      
      expect(screen.getByText('Sign In')).toBeInTheDocument();
      expect(screen.getByText('Create Account')).toBeInTheDocument();
    });

    it('should render close button', () => {
      renderMobileNav();
      expect(screen.getByRole('button', { name: /close menu/i })).toBeInTheDocument();
    });

    it('should render footer', () => {
      renderMobileNav();
      expect(screen.getByText(/© 2024 The Arena Hive/i)).toBeInTheDocument();
    });
  });

  describe('Public Links', () => {
    it('should include Feed link in public navigation', () => {
      renderMobileNav();
      const feedLink = screen.getByText('Feed');
      expect(feedLink).toBeInTheDocument();
      expect(feedLink.closest('a')).toHaveAttribute('href', '/');
    });

    it('should include Search link in public navigation', () => {
      renderMobileNav();
      const searchLink = screen.getByText('Search');
      expect(searchLink).toBeInTheDocument();
      expect(searchLink.closest('a')).toHaveAttribute('href', '/search');
    });
  });

  describe('Touch Targets', () => {
    it('should have minimum 44x44px touch targets for close button', () => {
      renderMobileNav();
      const closeButton = screen.getByRole('button', { name: /close menu/i });
      const styles = window.getComputedStyle(closeButton);
      
      // Check for min-w-[44px] and min-h-[44px] classes
      expect(closeButton.className).toMatch(/min-w-\[44px\]/);
      expect(closeButton.className).toMatch(/min-h-\[44px\]/);
    });

    it('should have minimum 48px height for navigation items', () => {
      renderMobileNav();
      const feedLink = screen.getByText('Feed').closest('a');
      
      // Check for min-h-[48px] class
      expect(feedLink.className).toMatch(/min-h-\[48px\]/);
    });
  });

  describe('Interactions', () => {
    it('should call onClose when close button is clicked', () => {
      const onClose = vi.fn();
      renderMobileNav({ onClose });
      
      const closeButton = screen.getByRole('button', { name: /close menu/i });
      fireEvent.click(closeButton);
      
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('should call onClose when backdrop is clicked', () => {
      const onClose = vi.fn();
      renderMobileNav({ onClose });
      
      const backdrop = document.querySelector('.fixed.inset-0.bg-black');
      fireEvent.click(backdrop);
      
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('should call onClose when a navigation item is clicked', () => {
      const onClose = vi.fn();
      renderMobileNav({ onClose });
      
      const feedLink = screen.getByText('Feed');
      fireEvent.click(feedLink);
      
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('should call onClose when sign-in button is clicked', () => {
      const onClose = vi.fn();
      renderMobileNav({ onClose });
      
      const signInButton = screen.getByText('Sign In');
      fireEvent.click(signInButton);
      
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  describe('Animations', () => {
    it('should apply transition classes for smooth animations', () => {
      renderMobileNav({ isOpen: true });
      const panel = screen.getByRole('navigation', { name: /mobile navigation/i });
      
      expect(panel.className).toMatch(/transition-transform/);
      expect(panel.className).toMatch(/duration-300/);
      expect(panel.className).toMatch(/ease-in-out/);
    });

    it('should show panel when isOpen is true', () => {
      renderMobileNav({ isOpen: true });
      const panel = screen.getByRole('navigation', { name: /mobile navigation/i });
      
      expect(panel.className).toMatch(/translate-x-0/);
    });

    it('should hide panel when isOpen is false', () => {
      renderMobileNav({ isOpen: false });
      const panels = document.querySelectorAll('[role="navigation"]');
      const mobilePanel = Array.from(panels).find(panel => panel.getAttribute('aria-label') === 'Mobile navigation');
      
      expect(mobilePanel.className).toMatch(/-translate-x-full/);
    });

    it('should apply backdrop transition', () => {
      renderMobileNav({ isOpen: true });
      const backdrop = document.querySelector('.fixed.inset-0.bg-black');
      
      expect(backdrop.className).toMatch(/transition-opacity/);
      expect(backdrop.className).toMatch(/duration-300/);
    });
  });

  describe('Active State', () => {
    it('should highlight active navigation item', () => {
      // Mock location to be /communities
      window.history.pushState({}, '', '/communities');
      renderMobileNav();
      
      const communitiesLink = screen.getByText('Communities').closest('a');
      expect(communitiesLink.className).toMatch(/bg-blue-50/);
      expect(communitiesLink.className).toMatch(/text-blue-600/);
    });

    it('should apply aria-current to active page', () => {
      window.history.pushState({}, '', '/communities');
      renderMobileNav();
      
      const communitiesLink = screen.getByText('Communities').closest('a');
      expect(communitiesLink).toHaveAttribute('aria-current', 'page');
    });
  });

  describe('Visual Hierarchy', () => {
    it('should apply proper spacing between items', () => {
      renderMobileNav();
      const navList = screen.getByText('Feed').closest('ul');
      
      expect(navList.className).toMatch(/space-y-1/);
    });

    it('should apply proper padding to navigation items', () => {
      renderMobileNav();
      const feedLink = screen.getByText('Feed').closest('a');
      
      expect(feedLink.className).toMatch(/px-4/);
      expect(feedLink.className).toMatch(/py-3/);
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA labels', () => {
      renderMobileNav();
      
      expect(screen.getByRole('navigation', { name: /mobile navigation/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /close menu/i })).toBeInTheDocument();
    });

    it('should mark backdrop as aria-hidden', () => {
      renderMobileNav();
      const backdrop = document.querySelector('.fixed.inset-0.bg-black');
      
      expect(backdrop).toHaveAttribute('aria-hidden', 'true');
    });
  });

  describe('Dark Mode Support', () => {
    it('should include dark mode classes', () => {
      renderMobileNav();
      const panel = screen.getByRole('navigation', { name: /mobile navigation/i });
      
      expect(panel.className).toMatch(/dark:bg-gray-900/);
    });

    it('should apply dark mode to navigation items', () => {
      // Navigate to a non-active page to test non-active styles
      window.history.pushState({}, '', '/leaderboard');
      renderMobileNav();
      const feedLink = screen.getByText('Feed').closest('a');
      
      expect(feedLink.className).toMatch(/dark:text-gray-300/);
      expect(feedLink.className).toMatch(/dark:hover:bg-gray-800/);
    });
  });
});

describe('Management Section', () => {
  it('should not show management section for regular users', () => {
    // Default mock already returns false for both
    renderMobileNav();
    
    expect(screen.queryByText('Management')).not.toBeInTheDocument();
    expect(screen.queryByText('Manage Communities')).not.toBeInTheDocument();
    expect(screen.queryByText('Manage Predictions')).not.toBeInTheDocument();
  });
});
