import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter, MemoryRouter } from 'react-router-dom';
import EmailVerificationPage from '../EmailVerificationPage';
import * as api from '../../services/api';

// Mock the API
vi.mock('../../services/api', () => ({
  default: {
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

describe('EmailVerificationPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders the email verification page with email from location state', () => {
    const email = 'test@example.com';
    
    render(
      <MemoryRouter initialEntries={[{ pathname: '/email-verification', state: { email } }]}>
        <EmailVerificationPage />
      </MemoryRouter>
    );

    expect(screen.getByText('Check your email')).toBeInTheDocument();
    expect(screen.getByText(email)).toBeInTheDocument();
    expect(screen.getByText(/We sent a verification email to:/i)).toBeInTheDocument();
  });

  it('displays resend button', () => {
    const email = 'test@example.com';
    
    render(
      <MemoryRouter initialEntries={[{ pathname: '/email-verification', state: { email } }]}>
        <EmailVerificationPage />
      </MemoryRouter>
    );

    const resendButton = screen.getByRole('button', { name: /Resend verification email/i });
    expect(resendButton).toBeInTheDocument();
    expect(resendButton).not.toBeDisabled();
  });

  it('handles resend email successfully', async () => {
    const email = 'test@example.com';
    api.default.post.mockResolvedValueOnce({ data: { success: true } });
    
    render(
      <MemoryRouter initialEntries={[{ pathname: '/email-verification', state: { email } }]}>
        <EmailVerificationPage />
      </MemoryRouter>
    );

    const resendButton = screen.getByRole('button', { name: /Resend verification email/i });
    fireEvent.click(resendButton);

    await waitFor(() => {
      expect(api.default.post).toHaveBeenCalledWith('/auth/resend-verification/', { email });
    });

    // Button should show countdown after successful resend
    await waitFor(() => {
      expect(screen.getByText(/Resend in \d+s/i)).toBeInTheDocument();
    });
  });

  it('displays countdown timer after resending', async () => {
    const email = 'test@example.com';
    api.default.post.mockResolvedValueOnce({ data: { success: true } });
    
    render(
      <MemoryRouter initialEntries={[{ pathname: '/email-verification', state: { email } }]}>
        <EmailVerificationPage />
      </MemoryRouter>
    );

    const resendButton = screen.getByRole('button', { name: /Resend verification email/i });
    fireEvent.click(resendButton);

    await waitFor(() => {
      expect(screen.getByText(/Resend in 60s/i)).toBeInTheDocument();
    });

    // Button should be disabled during countdown
    expect(resendButton).toBeDisabled();
  });

  it('handles rate limit error (429)', async () => {
    const email = 'test@example.com';
    const rateLimitError = {
      status: 429,
      message: 'Too many requests',
    };
    api.default.post.mockRejectedValueOnce(rateLimitError);
    
    render(
      <MemoryRouter initialEntries={[{ pathname: '/email-verification', state: { email } }]}>
        <EmailVerificationPage />
      </MemoryRouter>
    );

    const resendButton = screen.getByRole('button', { name: /Resend verification email/i });
    fireEvent.click(resendButton);

    await waitFor(() => {
      expect(screen.getByText(/Too many requests/i)).toBeInTheDocument();
    });
  });

  it('handles generic error during resend', async () => {
    const email = 'test@example.com';
    const error = {
      status: 500,
      message: 'Server error',
    };
    api.default.post.mockRejectedValueOnce(error);
    
    render(
      <MemoryRouter initialEntries={[{ pathname: '/email-verification', state: { email } }]}>
        <EmailVerificationPage />
      </MemoryRouter>
    );

    const resendButton = screen.getByRole('button', { name: /Resend verification email/i });
    fireEvent.click(resendButton);

    await waitFor(() => {
      expect(screen.getByText(/Server error/i)).toBeInTheDocument();
    });
  });

  it('displays instructions for what to do next', () => {
    const email = 'test@example.com';
    
    render(
      <MemoryRouter initialEntries={[{ pathname: '/email-verification', state: { email } }]}>
        <EmailVerificationPage />
      </MemoryRouter>
    );

    expect(screen.getByText(/What to do next:/i)).toBeInTheDocument();
    expect(screen.getByText(/Check your inbox for an email from The Arena Hive/i)).toBeInTheDocument();
    expect(screen.getByText(/Click the verification link in the email/i)).toBeInTheDocument();
  });

  it('displays help text for troubleshooting', () => {
    const email = 'test@example.com';
    
    render(
      <MemoryRouter initialEntries={[{ pathname: '/email-verification', state: { email } }]}>
        <EmailVerificationPage />
      </MemoryRouter>
    );

    expect(screen.getByText(/Didn't receive the email\?/i)).toBeInTheDocument();
    expect(screen.getByText(/Check your spam or junk folder/i)).toBeInTheDocument();
  });

  it('has a link back to login', () => {
    const email = 'test@example.com';
    
    render(
      <MemoryRouter initialEntries={[{ pathname: '/email-verification', state: { email } }]}>
        <EmailVerificationPage />
      </MemoryRouter>
    );

    const loginLink = screen.getByRole('link', { name: /Back to login/i });
    expect(loginLink).toBeInTheDocument();
    expect(loginLink).toHaveAttribute('href', '/login');
  });

  it('shows loading state while resending', async () => {
    const email = 'test@example.com';
    api.default.post.mockImplementation(() => new Promise(() => {})); // Never resolves
    
    render(
      <MemoryRouter initialEntries={[{ pathname: '/email-verification', state: { email } }]}>
        <EmailVerificationPage />
      </MemoryRouter>
    );

    const resendButton = screen.getByRole('button', { name: /Resend verification email/i });
    fireEvent.click(resendButton);

    await waitFor(() => {
      expect(screen.getByText(/Sending.../i)).toBeInTheDocument();
    });
  });
});
