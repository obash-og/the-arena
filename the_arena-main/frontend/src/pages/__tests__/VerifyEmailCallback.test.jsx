import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import VerifyEmailCallback from '../VerifyEmailCallback';
import * as api from '../../services/api';

// Mock the API
vi.mock('../../services/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

// Mock usePageTitle hook
vi.mock('../../hooks/usePageTitle', () => ({
  default: vi.fn(),
}));

// Mock toast
vi.mock('../../utils/toast', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

// Mock AuthContext
const mockUpdateUser = vi.fn();
vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({
    updateUser: mockUpdateUser,
  }),
}));

// Mock AuthLayout
vi.mock('../../components/auth/AuthLayout', () => ({
  default: ({ children, title, subtitle }) => (
    <div data-testid="auth-layout">
      <h1>{title}</h1>
      <p>{subtitle}</p>
      {children}
    </div>
  ),
}));

describe('VerifyEmailCallback', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Clear localStorage
    localStorage.clear();
  });

  it('shows loading state initially when token is present', () => {
    render(
      <MemoryRouter initialEntries={['/verify-email?token=test-token']}>
        <VerifyEmailCallback />
      </MemoryRouter>
    );

    expect(screen.getByText('Verifying your email')).toBeInTheDocument();
    expect(screen.getByText('Verifying your email address...')).toBeInTheDocument();
  });

  it('shows error when no token is provided', async () => {
    render(
      <MemoryRouter initialEntries={['/verify-email']}>
        <VerifyEmailCallback />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Verification Failed')).toBeInTheDocument();
      expect(screen.getByText('No verification token provided')).toBeInTheDocument();
    });
  });

  it('successfully verifies email and stores tokens', async () => {
    const mockResponse = {
      data: {
        success: true,
        tokens: {
          access: 'test-access-token',
          refresh: 'test-refresh-token',
        },
        user: {
          id: 1,
          email: 'test@example.com',
          username: 'testuser',
          is_email_verified: true,
        },
        redirect_url: '/onboarding',
      },
    };

    api.default.get.mockResolvedValueOnce(mockResponse);

    render(
      <MemoryRouter initialEntries={['/verify-email?token=valid-token']}>
        <VerifyEmailCallback />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(api.default.get).toHaveBeenCalledWith('/auth/verify-email/valid-token/');
    });

    // Check that tokens were stored
    await waitFor(() => {
      expect(localStorage.getItem('authToken')).toBe('test-access-token');
      expect(localStorage.getItem('refreshToken')).toBe('test-refresh-token');
      expect(mockUpdateUser).toHaveBeenCalledWith(mockResponse.data.user);
    });
  });

  it('displays error for expired token', async () => {
    const mockError = {
      data: {
        error: {
          code: 'TOKEN_EXPIRED',
          message: 'This verification link has expired.',
          next_steps: 'Request a new verification email from the login page.',
        },
      },
    };

    api.default.get.mockRejectedValueOnce(mockError);

    render(
      <MemoryRouter initialEntries={['/verify-email?token=expired-token']}>
        <VerifyEmailCallback />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('This verification link has expired.')).toBeInTheDocument();
      expect(screen.getByText('Request a new verification email from the login page.')).toBeInTheDocument();
      expect(screen.getByText('Link Expired')).toBeInTheDocument();
    });
  });

  it('displays error for invalid token', async () => {
    const mockError = {
      data: {
        error: {
          code: 'TOKEN_INVALID',
          message: 'This verification link is invalid or has been tampered with.',
          next_steps: 'Request a new verification email from the login page.',
        },
      },
    };

    api.default.get.mockRejectedValueOnce(mockError);

    render(
      <MemoryRouter initialEntries={['/verify-email?token=invalid-token']}>
        <VerifyEmailCallback />
      </MemoryRouter>
    );

    await waitFor(() => {
      // Message appears twice (in heading and error box), so use getAllByText
      const messages = screen.getAllByText('This verification link is invalid or has been tampered with.');
      expect(messages.length).toBeGreaterThan(0);
      expect(screen.getByText('Invalid Link')).toBeInTheDocument();
    });
  });

  it('displays error for already used token', async () => {
    const mockError = {
      data: {
        error: {
          code: 'TOKEN_USED',
          message: 'This verification link has already been used. Your account is already verified.',
          next_steps: 'You can proceed to login.',
        },
      },
    };

    api.default.get.mockRejectedValueOnce(mockError);

    render(
      <MemoryRouter initialEntries={['/verify-email?token=used-token']}>
        <VerifyEmailCallback />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('This verification link has already been used. Your account is already verified.')).toBeInTheDocument();
      expect(screen.getByText('Already Verified')).toBeInTheDocument();
    });
  });

  it('has a back to login link', async () => {
    const mockError = {
      data: {
        error: {
          code: 'TOKEN_INVALID',
          message: 'Invalid token',
          next_steps: 'Try again',
        },
      },
    };

    api.default.get.mockRejectedValueOnce(mockError);

    render(
      <MemoryRouter initialEntries={['/verify-email?token=test-token']}>
        <VerifyEmailCallback />
      </MemoryRouter>
    );

    await waitFor(() => {
      const loginLink = screen.getByRole('link', { name: /Back to login/i });
      expect(loginLink).toBeInTheDocument();
      expect(loginLink).toHaveAttribute('href', '/login');
    });
  });

  it('handles generic errors gracefully', async () => {
    const mockError = {
      message: 'Network error',
    };

    api.default.get.mockRejectedValueOnce(mockError);

    render(
      <MemoryRouter initialEntries={['/verify-email?token=test-token']}>
        <VerifyEmailCallback />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Network error')).toBeInTheDocument();
    });
  });
});
