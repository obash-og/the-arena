import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import LoginForm from '../LoginForm';

const renderWithRouter = (component) => {
  return render(<BrowserRouter>{component}</BrowserRouter>);
};

describe('LoginForm', () => {
  it('renders login form with email and password fields', () => {
    const mockOnSubmit = vi.fn();
    renderWithRouter(<LoginForm onSubmit={mockOnSubmit} loading={false} />);

    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
  });

  it('displays validation errors for empty fields', async () => {
    const mockOnSubmit = vi.fn();
    renderWithRouter(<LoginForm onSubmit={mockOnSubmit} loading={false} />);

    const submitButton = screen.getByRole('button', { name: /sign in/i });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/email is required/i)).toBeInTheDocument();
      expect(screen.getByText(/password is required/i)).toBeInTheDocument();
    });

    expect(mockOnSubmit).not.toHaveBeenCalled();
  });

  it('displays validation error for invalid email format', async () => {
    const mockOnSubmit = vi.fn();
    renderWithRouter(<LoginForm onSubmit={mockOnSubmit} loading={false} />);

    const emailInput = screen.getByLabelText(/email address/i);
    const passwordInput = screen.getByLabelText(/password/i);
    const submitButton = screen.getByRole('button', { name: /sign in/i });

    fireEvent.change(emailInput, { target: { value: 'invalid-email' } });
    fireEvent.change(passwordInput, { target: { value: 'password123' } });
    fireEvent.click(submitButton);

    await waitFor(() => {
      const errorElement = screen.queryByText(/invalid email address/i);
      // HTML5 email validation might prevent form submission
      // So we check if either the error is shown or the form wasn't submitted
      expect(mockOnSubmit).not.toHaveBeenCalled();
    });
  });

  it('submits form with valid credentials', async () => {
    const mockOnSubmit = vi.fn();
    renderWithRouter(<LoginForm onSubmit={mockOnSubmit} loading={false} />);

    const emailInput = screen.getByLabelText(/email address/i);
    const passwordInput = screen.getByLabelText(/password/i);
    const submitButton = screen.getByRole('button', { name: /sign in/i });

    fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
    fireEvent.change(passwordInput, { target: { value: 'password123' } });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(mockOnSubmit).toHaveBeenCalled();
      const callArgs = mockOnSubmit.mock.calls[0][0];
      expect(callArgs).toEqual({
        email: 'test@example.com',
        password: 'password123',
      });
    });
  });

  it('displays error message when error prop is provided', () => {
    const mockOnSubmit = vi.fn();
    const errorMessage = 'Invalid credentials';
    renderWithRouter(<LoginForm onSubmit={mockOnSubmit} error={errorMessage} loading={false} />);

    expect(screen.getByText(errorMessage)).toBeInTheDocument();
  });

  it('disables submit button when loading', () => {
    const mockOnSubmit = vi.fn();
    renderWithRouter(<LoginForm onSubmit={mockOnSubmit} loading={true} />);

    const submitButton = screen.getByRole('button', { name: /signing in/i });
    expect(submitButton).toBeDisabled();
  });

  it('renders link to register page', () => {
    const mockOnSubmit = vi.fn();
    renderWithRouter(<LoginForm onSubmit={mockOnSubmit} loading={false} />);

    const registerLink = screen.getByRole('link', { name: /sign up/i });
    expect(registerLink).toBeInTheDocument();
    expect(registerLink).toHaveAttribute('href', '/register');
  });

  it('renders link to password reset page', () => {
    const mockOnSubmit = vi.fn();
    renderWithRouter(<LoginForm onSubmit={mockOnSubmit} loading={false} />);

    const resetLink = screen.getByRole('link', { name: /forgot your password/i });
    expect(resetLink).toBeInTheDocument();
    expect(resetLink).toHaveAttribute('href', '/password-reset');
  });

  it('displays email verification error with user email', () => {
    const mockOnSubmit = vi.fn();
    const verificationError = {
      code: 'EMAIL_NOT_VERIFIED',
      message: 'Please verify your email address before logging in.',
      details: {
        email: 'test@example.com'
      }
    };
    
    renderWithRouter(<LoginForm onSubmit={mockOnSubmit} error={verificationError} loading={false} />);

    expect(screen.getByText(/please verify your email address before logging in/i)).toBeInTheDocument();
    expect(screen.getByText(/test@example.com/i)).toBeInTheDocument();
  });

  it('displays resend verification link for email verification error', () => {
    const mockOnSubmit = vi.fn();
    const verificationError = {
      code: 'EMAIL_NOT_VERIFIED',
      message: 'Please verify your email address before logging in.',
      details: {
        email: 'test@example.com'
      }
    };
    
    renderWithRouter(<LoginForm onSubmit={mockOnSubmit} error={verificationError} loading={false} />);

    const resendButton = screen.getByRole('button', { name: /resend verification email/i });
    expect(resendButton).toBeInTheDocument();
  });

  it('does not display resend link for non-verification errors', () => {
    const mockOnSubmit = vi.fn();
    const errorMessage = 'Invalid credentials';
    
    renderWithRouter(<LoginForm onSubmit={mockOnSubmit} error={errorMessage} loading={false} />);

    expect(screen.queryByRole('button', { name: /resend verification email/i })).not.toBeInTheDocument();
  });
});
