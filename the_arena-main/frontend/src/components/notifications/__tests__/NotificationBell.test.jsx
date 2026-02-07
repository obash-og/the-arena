import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import NotificationBell from '../NotificationBell';
import * as apiHelpers from '../../../services/apiHelpers';

// Mock the API helpers
vi.mock('../../../services/apiHelpers', () => ({
  getUnreadNotificationCount: vi.fn(),
  getNotifications: vi.fn(),
  markNotificationAsRead: vi.fn(),
  markAllNotificationsAsRead: vi.fn(),
  deleteNotification: vi.fn(),
}));

const renderWithRouter = (component) => {
  return render(<BrowserRouter>{component}</BrowserRouter>);
};

describe('NotificationBell Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiHelpers.getUnreadNotificationCount.mockResolvedValue(0);
    apiHelpers.getNotifications.mockResolvedValue({ results: [] });
  });

  it('renders notification bell button', () => {
    renderWithRouter(<NotificationBell />);
    
    const button = screen.getByRole('button', { name: /notifications/i });
    expect(button).toBeInTheDocument();
  });

  it('fetches unread count on mount', async () => {
    apiHelpers.getUnreadNotificationCount.mockResolvedValue(3);
    
    renderWithRouter(<NotificationBell />);
    
    await waitFor(() => {
      expect(apiHelpers.getUnreadNotificationCount).toHaveBeenCalled();
    });
  });

  it('displays unread count badge when there are unread notifications', async () => {
    apiHelpers.getUnreadNotificationCount.mockResolvedValue(5);
    
    renderWithRouter(<NotificationBell />);
    
    await waitFor(() => {
      expect(screen.getByText('5')).toBeInTheDocument();
    });
  });

  it('displays 9+ when unread count exceeds 9', async () => {
    apiHelpers.getUnreadNotificationCount.mockResolvedValue(15);
    
    renderWithRouter(<NotificationBell />);
    
    await waitFor(() => {
      expect(screen.getByText('9+')).toBeInTheDocument();
    });
  });

  it('does not display badge when unread count is 0', async () => {
    apiHelpers.getUnreadNotificationCount.mockResolvedValue(0);
    
    renderWithRouter(<NotificationBell />);
    
    await waitFor(() => {
      expect(apiHelpers.getUnreadNotificationCount).toHaveBeenCalled();
    });
    
    expect(screen.queryByText('0')).not.toBeInTheDocument();
  });

  it('opens dropdown when bell is clicked', async () => {
    const user = userEvent.setup();
    apiHelpers.getNotifications.mockResolvedValue({
      results: [
        {
          id: 1,
          notification_type: 'badge',
          title: 'Test Notification',
          message: 'Test message',
          is_read: false,
          link: '/test',
          created_at: new Date().toISOString(),
        },
      ],
    });
    
    renderWithRouter(<NotificationBell />);
    
    const button = screen.getByRole('button', { name: /notifications/i });
    await user.click(button);
    
    await waitFor(() => {
      expect(screen.getByText(/test notification/i)).toBeInTheDocument();
    });
  });

  it('toggles dropdown when bell is clicked', async () => {
    const user = userEvent.setup();
    apiHelpers.getNotifications.mockResolvedValue({ results: [] });
    
    renderWithRouter(<NotificationBell />);
    
    const button = screen.getByRole('button', { name: /notifications/i });
    
    // Initially closed
    expect(button).toHaveAttribute('aria-expanded', 'false');
    
    // Open dropdown
    await user.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
  });

  it('refreshes unread count when dropdown closes', async () => {
    const user = userEvent.setup();
    apiHelpers.getNotifications.mockResolvedValue({ results: [] });
    apiHelpers.getUnreadNotificationCount.mockResolvedValue(2);
    
    renderWithRouter(<NotificationBell />);
    
    const button = screen.getByRole('button', { name: /notifications/i });
    
    // Open and close dropdown
    await user.click(button);
    await user.click(button);
    
    await waitFor(() => {
      expect(apiHelpers.getUnreadNotificationCount).toHaveBeenCalledTimes(2);
    });
  });

  it('fetches notifications when dropdown is opened', async () => {
    const user = userEvent.setup();
    apiHelpers.getNotifications.mockResolvedValue({ results: [] });
    
    renderWithRouter(<NotificationBell />);
    
    const button = screen.getByRole('button', { name: /notifications/i });
    await user.click(button);
    
    await waitFor(() => {
      expect(apiHelpers.getNotifications).toHaveBeenCalled();
    });
  });
});
