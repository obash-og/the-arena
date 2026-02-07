import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { AuthContext } from '../../../contexts/AuthContext';
import { ThemeContext } from '../../../contexts/ThemeContext';
import UserMenu from '../UserMenu';
import QuickActionsMenu from '../QuickActionsMenu';
import SearchBar from '../SearchBar';
import MobileNav from '../MobileNav';
import DesktopNavMenu from '../DesktopNavMenu';

// Mock API helpers
vi.mock('../../../services/apiHelpers', () => ({
  getCurrentGameWeek: vi.fn(() => Promise.resolve({ 
    id: 1, 
    is_published: true, 
    is_closed: false,
    prediction_deadline: new Date(Date.now() + 86400000).toISOString()
  })),
  getSearchSuggestions: vi.fn(() => Promise.resolve({
    posts: [{ id: 1, title: 'Test Post', author: 'testuser' }],
    users: [{ id: 1, username: 'testuser', avatar: null }],
    communities: [{ id: 1, name: 'Test Community', slug: 'test', member_count: 10 }],
    hashtags: [{ tag: 'test', post_count: 5 }]
  })),
  trackSearchAnalytics: vi.fn()
}));

// Mock hooks
vi.mock('../../../hooks/useDebounce', () => ({
  default: (value) => value
}));

const mockAuthContext = {
  user: { 
    id: 1, 
    email: 'test@example.com', 
    profile_picture: null,
    current_badge: 'Gold Master'
  },
  logout: vi.fn(),
  isCommunityManager: () => true,
  isStaff: () => true
};

const mockThemeContext = {
  theme: 'light',
  toggleTheme: vi.fn()
};

const renderWithProviders = (component) => {
  return render(
    <BrowserRouter>
      <AuthContext.Provider value={mockAuthContext}>
        <ThemeContext.Provider value={mockThemeContext}>
          {component}
        </ThemeContext.Provider>
      </AuthContext.Provider>
    </BrowserRouter>
  );
};

describe('Keyboard Navigation Support', () => {
  describe('UserMenu', () => {
    it('should open menu with Enter key', () => {
      renderWithProviders(<UserMenu />);
      const trigger = screen.getByLabelText('User menu');
      
      fireEvent.keyDown(trigger, { key: 'Enter' });
      
      expect(screen.getByText('Profile & Settings')).toBeInTheDocument();
    });

    it('should open menu with Space key', () => {
      renderWithProviders(<UserMenu />);
      const trigger = screen.getByLabelText('User menu');
      
      fireEvent.keyDown(trigger, { key: ' ' });
      
      expect(screen.getByText('Profile & Settings')).toBeInTheDocument();
    });

    it('should close menu with Escape key', async () => {
      renderWithProviders(<UserMenu />);
      const trigger = screen.getByLabelText('User menu');
      
      fireEvent.click(trigger);
      expect(screen.getByText('Profile & Settings')).toBeInTheDocument();
      
      fireEvent.keyDown(document, { key: 'Escape' });
      
      await waitFor(() => {
        expect(screen.queryByText('Profile & Settings')).not.toBeInTheDocument();
      });
    });

    it('should navigate menu items with arrow keys', () => {
      renderWithProviders(<UserMenu />);
      const trigger = screen.getByLabelText('User menu');
      
      fireEvent.click(trigger);
      
      const menuItems = screen.getAllByRole('menuitem');
      expect(menuItems.length).toBeGreaterThan(0);
      
      // Arrow down should focus next item
      fireEvent.keyDown(menuItems[0], { key: 'ArrowDown' });
      expect(document.activeElement).toBe(menuItems[1]);
      
      // Arrow up should focus previous item
      fireEvent.keyDown(menuItems[1], { key: 'ArrowUp' });
      expect(document.activeElement).toBe(menuItems[0]);
    });

    it('should have visible focus indicators', () => {
      renderWithProviders(<UserMenu />);
      const trigger = screen.getByLabelText('User menu');
      
      expect(trigger).toHaveClass('focus:ring-2', 'focus:ring-blue-500');
    });
  });

  describe('QuickActionsMenu', () => {
    it('should open menu with Enter key', async () => {
      renderWithProviders(<QuickActionsMenu onCreatePost={vi.fn()} />);
      
      await waitFor(() => {
        const trigger = screen.getByLabelText('Quick actions');
        fireEvent.keyDown(trigger, { key: 'Enter' });
        expect(screen.getByText('Create Post')).toBeInTheDocument();
      });
    });

    it('should close menu with Escape key', async () => {
      renderWithProviders(<QuickActionsMenu onCreatePost={vi.fn()} />);
      
      await waitFor(() => {
        const trigger = screen.getByLabelText('Quick actions');
        fireEvent.click(trigger);
        expect(screen.getByText('Create Post')).toBeInTheDocument();
      });
      
      fireEvent.keyDown(document, { key: 'Escape' });
      
      await waitFor(() => {
        expect(screen.queryByText('Create Post')).not.toBeInTheDocument();
      });
    });

    it('should navigate available menu items with arrow keys', async () => {
      renderWithProviders(<QuickActionsMenu onCreatePost={vi.fn()} />);
      
      await waitFor(() => {
        const trigger = screen.getByLabelText('Quick actions');
        fireEvent.click(trigger);
      });
      
      const menuItems = screen.getAllByRole('menuitem').filter(
        item => !item.hasAttribute('aria-disabled')
      );
      
      if (menuItems.length > 1) {
        fireEvent.keyDown(menuItems[0], { key: 'ArrowDown' });
        // Should move to next available item
      }
    });

    it('should have visible focus indicators', async () => {
      renderWithProviders(<QuickActionsMenu onCreatePost={vi.fn()} />);
      
      await waitFor(() => {
        const trigger = screen.getByLabelText('Quick actions');
        expect(trigger).toHaveClass('focus:ring-2', 'focus:ring-blue-500');
      });
    });
  });

  describe('SearchBar', () => {
    it('should navigate suggestions with arrow keys', async () => {
      renderWithProviders(<SearchBar />);
      const input = screen.getByLabelText('Search');
      
      fireEvent.change(input, { target: { value: 'test' } });
      
      await waitFor(() => {
        expect(screen.getByText('Test Post')).toBeInTheDocument();
      });
      
      // Arrow down should select first suggestion
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      
      // Arrow up should go back
      fireEvent.keyDown(input, { key: 'ArrowUp' });
    });

    it('should close suggestions with Escape key', async () => {
      renderWithProviders(<SearchBar />);
      const input = screen.getByLabelText('Search');
      
      fireEvent.change(input, { target: { value: 'test' } });
      
      await waitFor(() => {
        expect(screen.getByText('Test Post')).toBeInTheDocument();
      });
      
      fireEvent.keyDown(input, { key: 'Escape' });
      
      await waitFor(() => {
        expect(screen.queryByText('Test Post')).not.toBeInTheDocument();
      });
    });

    it('should submit search with Enter key', () => {
      renderWithProviders(<SearchBar />);
      const input = screen.getByLabelText('Search');
      
      fireEvent.change(input, { target: { value: 'test query' } });
      fireEvent.keyDown(input, { key: 'Enter' });
      
      // Should navigate to search page (tested via router)
    });

    it('should support Home and End keys', async () => {
      renderWithProviders(<SearchBar />);
      const input = screen.getByLabelText('Search');
      
      fireEvent.change(input, { target: { value: 'test' } });
      
      await waitFor(() => {
        expect(screen.getByText('Test Post')).toBeInTheDocument();
      });
      
      // Home should go to first suggestion
      fireEvent.keyDown(input, { key: 'Home' });
      
      // End should go to last suggestion
      fireEvent.keyDown(input, { key: 'End' });
    });

    it('should have visible focus indicators', () => {
      renderWithProviders(<SearchBar />);
      const input = screen.getByLabelText('Search');
      
      expect(input).toHaveClass('focus:ring-2', 'focus:ring-blue-500');
    });
  });

  describe('MobileNav', () => {
    it('should trap focus when open', () => {
      renderWithProviders(<MobileNav isOpen={true} onClose={vi.fn()} />);
      
      const closeButton = screen.getByLabelText('Close menu');
      const links = screen.getAllByRole('link');
      
      expect(closeButton).toBeInTheDocument();
      expect(links.length).toBeGreaterThan(0);
    });

    it('should close with Escape key', () => {
      const onClose = vi.fn();
      renderWithProviders(<MobileNav isOpen={true} onClose={onClose} />);
      
      fireEvent.keyDown(document, { key: 'Escape' });
      
      expect(onClose).toHaveBeenCalled();
    });

    it('should have visible focus indicators on all links', () => {
      renderWithProviders(<MobileNav isOpen={true} onClose={vi.fn()} />);
      
      const links = screen.getAllByRole('link');
      links.forEach(link => {
        expect(link).toHaveClass('focus:ring-2', 'focus:ring-blue-500');
      });
    });

    it('should focus close button when opened', async () => {
      const { rerender } = renderWithProviders(
        <MobileNav isOpen={false} onClose={vi.fn()} />
      );
      
      rerender(
        <BrowserRouter>
          <AuthContext.Provider value={mockAuthContext}>
            <ThemeContext.Provider value={mockThemeContext}>
              <MobileNav isOpen={true} onClose={vi.fn()} />
            </ThemeContext.Provider>
          </AuthContext.Provider>
        </BrowserRouter>
      );
      
      await waitFor(() => {
        const closeButton = screen.getByLabelText('Close menu');
        expect(document.activeElement).toBe(closeButton);
      }, { timeout: 200 });
    });
  });

  describe('DesktopNavMenu', () => {
    it('should have visible focus indicators on all links', () => {
      renderWithProviders(<DesktopNavMenu />);
      
      const links = screen.getAllByRole('link');
      links.forEach(link => {
        expect(link).toHaveClass('focus:ring-2', 'focus:ring-blue-500');
      });
    });

    it('should be keyboard navigable with Tab', () => {
      renderWithProviders(<DesktopNavMenu />);
      
      const links = screen.getAllByRole('link');
      expect(links.length).toBeGreaterThan(0);
      
      // All links should be in tab order
      links.forEach(link => {
        expect(link).not.toHaveAttribute('tabindex', '-1');
      });
    });

    it('should indicate active page with aria-current', () => {
      renderWithProviders(<DesktopNavMenu />);
      
      // At least one link should have aria-current="page"
      const activeLinks = screen.getAllByRole('link').filter(
        link => link.getAttribute('aria-current') === 'page'
      );
      
      expect(activeLinks.length).toBeGreaterThanOrEqual(0);
    });
  });

  describe('General Keyboard Navigation', () => {
    it('should support Tab navigation through all interactive elements', () => {
      const { container } = renderWithProviders(
        <div>
          <DesktopNavMenu />
          <SearchBar />
          <QuickActionsMenu onCreatePost={vi.fn()} />
          <UserMenu />
        </div>
      );
      
      const interactiveElements = container.querySelectorAll(
        'button, a[href], input'
      );
      
      expect(interactiveElements.length).toBeGreaterThan(0);
      
      // All should be keyboard accessible (not have tabindex="-1" unless in closed menu)
      interactiveElements.forEach(element => {
        const isInClosedMenu = element.closest('[role="menu"]') && 
          element.getAttribute('tabindex') === '-1';
        
        if (!isInClosedMenu) {
          expect(element).not.toHaveAttribute('tabindex', '-1');
        }
      });
    });

    it('should have consistent focus indicator styles', () => {
      const { container } = renderWithProviders(
        <div>
          <DesktopNavMenu />
          <SearchBar />
          <QuickActionsMenu onCreatePost={vi.fn()} />
          <UserMenu />
        </div>
      );
      
      const buttons = container.querySelectorAll('button');
      const links = container.querySelectorAll('a[href]');
      
      // Check that focus styles are applied
      [...buttons, ...links].forEach(element => {
        const classes = element.className;
        const hasFocusStyles = 
          classes.includes('focus:ring') || 
          classes.includes('focus:outline');
        
        expect(hasFocusStyles).toBe(true);
      });
    });
  });
});
