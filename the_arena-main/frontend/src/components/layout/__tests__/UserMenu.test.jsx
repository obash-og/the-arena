import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BrowserRouter } from 'react-router-dom';
import UserMenu from '../UserMenu';
import { AuthProvider } from '../../../contexts/AuthContext';

// Mock useNavigate
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

// Mock AuthContext
const mockLogout = vi.fn();
const mockIsCommunityManager = vi.fn();
const mockIsStaff = vi.fn();

vi.mock('../../../contexts/AuthContext', async () => {
  const actual = await vi.importActual('../../../contexts/AuthContext');
  return {
    ...actual,
    useAuth: () => ({
      user: {
        email: 'test@example.com',
        profile_picture: null,
        current_badge: 'Gold Master',
      },
      logout: mockLogout,
      isCommunityManager: mockIsCommunityManager,
      isStaff: mockIsStaff,
    }),
  };
});

const renderUserMenu = () => {
  return render(
    <BrowserRouter>
      <UserMenu />
    </BrowserRouter>
  );
};

describe('UserMenu', () => {
  beforeEach(() => {
    mockNavigate.mockClear();
    mockLogout.mockClear();
    mockIsCommunityManager.mockReturnValue(false);
    mockIsStaff.mockReturnValue(false);
  });

  it('should render the user menu trigger button', () => {
    renderUserMenu();
    
    const button = screen.getByRole('button', { name: /user menu/i });
    expect(button).toBeInTheDocument();
  });

  it('should display user email in the trigger button', () => {
    renderUserMenu();
    
    expect(screen.getByText('test@example.com')).toBeInTheDocument();
  });

  it('should open menu when trigger button is clicked', async () => {
    renderUserMenu();
    
    const button = screen.getByRole('button', { name: /user menu/i });
    fireEvent.click(button);
    
    await waitFor(() => {
      expect(screen.getByText('My Profile')).toBeInTheDocument();
      expect(screen.getByText('My Stats')).toBeInTheDocument();
      expect(screen.getByText('Settings')).toBeInTheDocument();
      expect(screen.getByText('Logout')).toBeInTheDocument();
    });
  });

  it('should display user info header when menu is open', async () => {
    renderUserMenu();
    
    const button = screen.getByRole('button', { name: /user menu/i });
    fireEvent.click(button);
    
    await waitFor(() => {
      // Email should appear twice: once in trigger, once in header
      const emails = screen.getAllByText('test@example.com');
      expect(emails.length).toBeGreaterThan(1);
    });
  });

  it('should display Profile & Settings section', async () => {
    renderUserMenu();
    
    const button = screen.getByRole('button', { name: /user menu/i });
    fireEvent.click(button);
    
    await waitFor(() => {
      expect(screen.getByText('Profile & Settings')).toBeInTheDocument();
    });
  });

  it('should navigate to profile when My Profile is clicked', async () => {
    renderUserMenu();
    
    const button = screen.getByRole('button', { name: /user menu/i });
    fireEvent.click(button);
    
    await waitFor(() => {
      const profileButton = screen.getByText('My Profile');
      fireEvent.click(profileButton);
    });
    
    expect(mockNavigate).toHaveBeenCalledWith('/profile');
  });

  it('should navigate to stats when My Stats is clicked', async () => {
    renderUserMenu();
    
    const button = screen.getByRole('button', { name: /user menu/i });
    fireEvent.click(button);
    
    await waitFor(() => {
      const statsButton = screen.getByText('My Stats');
      fireEvent.click(statsButton);
    });
    
    expect(mockNavigate).toHaveBeenCalledWith('/stats');
  });

  it('should navigate to settings when Settings is clicked', async () => {
    renderUserMenu();
    
    const button = screen.getByRole('button', { name: /user menu/i });
    fireEvent.click(button);
    
    await waitFor(() => {
      const settingsButton = screen.getByText('Settings');
      fireEvent.click(settingsButton);
    });
    
    expect(mockNavigate).toHaveBeenCalledWith('/settings');
  });

  it('should call logout and navigate to login when Logout is clicked', async () => {
    renderUserMenu();
    
    const button = screen.getByRole('button', { name: /user menu/i });
    fireEvent.click(button);
    
    await waitFor(() => {
      const logoutButton = screen.getByText('Logout');
      fireEvent.click(logoutButton);
    });
    
    expect(mockLogout).toHaveBeenCalled();
    expect(mockNavigate).toHaveBeenCalledWith('/login');
  });

  it('should show Management section for community managers', async () => {
    mockIsCommunityManager.mockReturnValue(true);
    
    renderUserMenu();
    
    const button = screen.getByRole('button', { name: /user menu/i });
    fireEvent.click(button);
    
    await waitFor(() => {
      expect(screen.getByText('Management')).toBeInTheDocument();
      expect(screen.getByText('Manage Communities')).toBeInTheDocument();
    });
  });

  it('should show Management section for staff', async () => {
    mockIsStaff.mockReturnValue(true);
    
    renderUserMenu();
    
    const button = screen.getByRole('button', { name: /user menu/i });
    fireEvent.click(button);
    
    await waitFor(() => {
      expect(screen.getByText('Management')).toBeInTheDocument();
      expect(screen.getByText('Manage Predictions')).toBeInTheDocument();
    });
  });

  it('should show both management options for staff community managers', async () => {
    mockIsCommunityManager.mockReturnValue(true);
    mockIsStaff.mockReturnValue(true);
    
    renderUserMenu();
    
    const button = screen.getByRole('button', { name: /user menu/i });
    fireEvent.click(button);
    
    await waitFor(() => {
      expect(screen.getByText('Management')).toBeInTheDocument();
      expect(screen.getByText('Manage Communities')).toBeInTheDocument();
      expect(screen.getByText('Manage Predictions')).toBeInTheDocument();
    });
  });

  it('should not show Management section for regular users', async () => {
    renderUserMenu();
    
    const button = screen.getByRole('button', { name: /user menu/i });
    fireEvent.click(button);
    
    await waitFor(() => {
      expect(screen.queryByText('Management')).not.toBeInTheDocument();
      expect(screen.queryByText('Manage Communities')).not.toBeInTheDocument();
      expect(screen.queryByText('Manage Predictions')).not.toBeInTheDocument();
    });
  });

  it('should close menu when clicking outside', async () => {
    renderUserMenu();
    
    const button = screen.getByRole('button', { name: /user menu/i });
    fireEvent.click(button);
    
    await waitFor(() => {
      expect(screen.getByText('My Profile')).toBeInTheDocument();
    });
    
    // Click outside
    fireEvent.mouseDown(document.body);
    
    await waitFor(() => {
      expect(screen.queryByText('My Profile')).not.toBeInTheDocument();
    });
  });

  it('should close menu when pressing Escape key', async () => {
    renderUserMenu();
    
    const button = screen.getByRole('button', { name: /user menu/i });
    fireEvent.click(button);
    
    await waitFor(() => {
      expect(screen.getByText('My Profile')).toBeInTheDocument();
    });
    
    // Press Escape
    fireEvent.keyDown(document, { key: 'Escape' });
    
    await waitFor(() => {
      expect(screen.queryByText('My Profile')).not.toBeInTheDocument();
    });
  });

  it('should have proper ARIA attributes', () => {
    renderUserMenu();
    
    const button = screen.getByRole('button', { name: /user menu/i });
    expect(button).toHaveAttribute('aria-haspopup', 'true');
    expect(button).toHaveAttribute('aria-expanded', 'false');
  });

  it('should update aria-expanded when menu is opened', async () => {
    renderUserMenu();
    
    const button = screen.getByRole('button', { name: /user menu/i });
    fireEvent.click(button);
    
    await waitFor(() => {
      expect(button).toHaveAttribute('aria-expanded', 'true');
    });
  });

  it('should close menu after navigation', async () => {
    renderUserMenu();
    
    const button = screen.getByRole('button', { name: /user menu/i });
    fireEvent.click(button);
    
    await waitFor(() => {
      const profileButton = screen.getByText('My Profile');
      fireEvent.click(profileButton);
    });
    
    await waitFor(() => {
      expect(screen.queryByText('Settings')).not.toBeInTheDocument();
    });
  });

  it('should support keyboard navigation with Enter key', async () => {
    renderUserMenu();
    
    const button = screen.getByRole('button', { name: /user menu/i });
    fireEvent.keyDown(button, { key: 'Enter' });
    
    await waitFor(() => {
      expect(screen.getByText('My Profile')).toBeInTheDocument();
    });
  });

  it('should support keyboard navigation with Space key', async () => {
    renderUserMenu();
    
    const button = screen.getByRole('button', { name: /user menu/i });
    fireEvent.keyDown(button, { key: ' ' });
    
    await waitFor(() => {
      expect(screen.getByText('My Profile')).toBeInTheDocument();
    });
  });
});
