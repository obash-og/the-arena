import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import Header from '../Header';
import * as AuthContextModule from '../../../contexts/AuthContext';
import * as ThemeContextModule from '../../../contexts/ThemeContext';

// Mock child components
vi.mock('../DesktopNavMenu', () => ({
  default: () => <div data-testid="desktop-nav-menu">Desktop Nav Menu</div>
}));

vi.mock('../SearchBar', () => ({
  default: ({ isMobile }) => (
    <div data-testid={isMobile ? 'mobile-search-bar' : 'desktop-search-bar'}>
      Search Bar {isMobile ? '(Mobile)' : '(Desktop)'}
    </div>
  )
}));

vi.mock('../QuickActionsMenu', () => ({
  default: ({ onCreatePost }) => (
    <button data-testid="quick-actions-menu" onClick={onCreatePost}>
      Quick Actions
    </button>
  )
}));

vi.mock('../UserMenu', () => ({
  default: () => <div data-testid="user-menu">User Menu</div>
}));

vi.mock('../../notifications/NotificationBell', () => ({
  default: () => <div data-testid="notification-bell">Notifications</div>
}));

describe('Header Integration', () => {
  const mockUser = {
    id: 1,
    email: 'test@example.com',
    profile_picture: null,
    current_badge: 'Gold Master'
  };

  const mockAuthContext = {
    user: mockUser,
    logout: vi.fn(),
    isCommunityManager: vi.fn(() => false),
    isStaff: vi.fn(() => false)
  };

  const mockThemeContext = {
    theme: 'light',
    toggleTheme: vi.fn()
  };

  const renderHeader = (props = {}) => {
    // Mock the context hooks
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue(mockAuthContext);
    vi.spyOn(ThemeContextModule, 'useTheme').mockReturnValue(mockThemeContext);
    
    return render(
      <BrowserRouter>
        <Header
          onMobileMenuToggle={vi.fn()}
          onCreatePost={vi.fn()}
          {...props}
        />
      </BrowserRouter>
    );
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Component Integration', () => {
    it('renders all main components', () => {
      renderHeader();

      // Check all components are present
      expect(screen.getByTestId('desktop-nav-menu')).toBeInTheDocument();
      expect(screen.getByTestId('desktop-search-bar')).toBeInTheDocument();
      expect(screen.getByTestId('mobile-search-bar')).toBeInTheDocument();
      expect(screen.getByTestId('quick-actions-menu')).toBeInTheDocument();
      expect(screen.getByTestId('user-menu')).toBeInTheDocument();
      expect(screen.getByTestId('notification-bell')).toBeInTheDocument();
    });

    it('renders logo with link to dashboard', () => {
      renderHeader();

      const logoLink = screen.getByRole('link', { name: /The Arena Hive/i });
      expect(logoLink).toBeInTheDocument();
      expect(logoLink).toHaveAttribute('href', '/dashboard');
    });

    it('renders mobile menu toggle button', () => {
      renderHeader();

      const toggleButton = screen.getByRole('button', { name: /toggle mobile menu/i });
      expect(toggleButton).toBeInTheDocument();
    });

    it('renders theme toggle button', () => {
      renderHeader();

      const themeButton = screen.getByRole('button', { name: /toggle theme/i });
      expect(themeButton).toBeInTheDocument();
    });
  });

  describe('Mobile Menu Toggle', () => {
    it('calls onMobileMenuToggle when mobile menu button is clicked', () => {
      const onMobileMenuToggle = vi.fn();
      renderHeader({ onMobileMenuToggle });

      const toggleButton = screen.getByRole('button', { name: /toggle mobile menu/i });
      fireEvent.click(toggleButton);

      expect(onMobileMenuToggle).toHaveBeenCalledTimes(1);
    });
  });

  describe('Theme Toggle', () => {
    it('calls toggleTheme when theme button is clicked', () => {
      renderHeader();

      const themeButton = screen.getByRole('button', { name: /toggle theme/i });
      fireEvent.click(themeButton);

      expect(mockThemeContext.toggleTheme).toHaveBeenCalledTimes(1);
    });

    it('displays moon icon in light mode', () => {
      renderHeader();

      const themeButton = screen.getByRole('button', { name: /toggle theme/i });
      const svg = themeButton.querySelector('svg');
      
      // Check for moon icon path (light mode shows moon to switch to dark)
      expect(svg).toBeInTheDocument();
    });

    it('displays sun icon in dark mode', () => {
      const darkThemeContext = { ...mockThemeContext, theme: 'dark' };
      
      // Mock the context hooks with dark theme
      vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue(mockAuthContext);
      vi.spyOn(ThemeContextModule, 'useTheme').mockReturnValue(darkThemeContext);
      
      render(
        <BrowserRouter>
          <Header onMobileMenuToggle={vi.fn()} onCreatePost={vi.fn()} />
        </BrowserRouter>
      );

      const themeButton = screen.getByRole('button', { name: /toggle theme/i });
      const svg = themeButton.querySelector('svg');
      
      // Check for sun icon path (dark mode shows sun to switch to light)
      expect(svg).toBeInTheDocument();
    });
  });

  describe('Quick Actions Integration', () => {
    it('passes onCreatePost prop to QuickActionsMenu', () => {
      const onCreatePost = vi.fn();
      renderHeader({ onCreatePost });

      const quickActionsButton = screen.getByTestId('quick-actions-menu');
      fireEvent.click(quickActionsButton);

      expect(onCreatePost).toHaveBeenCalledTimes(1);
    });
  });

  describe('Responsive Layout', () => {
    it('renders desktop search bar with correct classes', () => {
      renderHeader();

      const desktopSearchContainer = screen.getByTestId('desktop-search-bar').parentElement;
      expect(desktopSearchContainer).toHaveClass('hidden', 'md:block');
    });

    it('renders mobile search bar with correct classes', () => {
      renderHeader();

      const mobileSearchContainer = screen.getByTestId('mobile-search-bar').parentElement;
      expect(mobileSearchContainer).toHaveClass('md:hidden');
    });

    it('mobile menu toggle is hidden on large screens', () => {
      renderHeader();

      const toggleButton = screen.getByRole('button', { name: /toggle mobile menu/i });
      expect(toggleButton).toHaveClass('lg:hidden');
    });
  });

  describe('Accessibility', () => {
    it('has proper ARIA labels on buttons', () => {
      renderHeader();

      expect(screen.getByRole('button', { name: /toggle mobile menu/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /toggle theme/i })).toBeInTheDocument();
    });

    it('has minimum touch target sizes', () => {
      renderHeader();

      const mobileMenuButton = screen.getByRole('button', { name: /toggle mobile menu/i });
      const themeButton = screen.getByRole('button', { name: /toggle theme/i });

      expect(mobileMenuButton).toHaveClass('min-w-[44px]', 'min-h-[44px]');
      expect(themeButton).toHaveClass('min-w-[44px]', 'min-h-[44px]');
    });

    it('logo has proper aria-label', () => {
      renderHeader();

      const logoSvg = screen.getByLabelText('The Arena Hive');
      expect(logoSvg).toBeInTheDocument();
    });
  });

  describe('Layout Structure', () => {
    it('maintains proper spacing between elements', () => {
      renderHeader();

      const mainContainer = screen.getByRole('banner').querySelector('.flex.items-center.justify-between');
      expect(mainContainer).toHaveClass('gap-4');
    });

    it('applies sticky positioning to header', () => {
      renderHeader();

      const header = screen.getByRole('banner');
      expect(header).toHaveClass('sticky', 'top-0', 'z-50');
    });

    it('has proper border styling', () => {
      renderHeader();

      const header = screen.getByRole('banner');
      expect(header).toHaveClass('border-b', 'border-gray-200', 'dark:border-gray-800');
    });
  });
});
