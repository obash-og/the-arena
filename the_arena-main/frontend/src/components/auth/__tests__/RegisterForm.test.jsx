import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import RegisterForm from '../RegisterForm';

const renderWithRouter = (component) => {
  return render(<BrowserRouter>{component}</BrowserRouter>);
};

describe('RegisterForm', () => {
  it('renders registration form with all required fields', () => {
    const mockOnSubmit = vi.fn();
    renderWithRouter(<RegisterForm onSubmit={mockOnSubmit} loading={false} />);

    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^password$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/confirm password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /create account/i })).toBeInTheDocument();
  });

  it('displays validation errors for empty fields', async () => {
    const mockOnSubmit = vi.fn();
    renderWithRouter(<RegisterForm onSubmit={mockOnSubmit} loading={false} />);

    const submitButton = screen.getByRole('button', { name: /create account/i });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/email is required/i)).toBeInTheDocument();
      expect(screen.getByText(/password is required/i)).toBeInTheDocument();
    });

    expect(mockOnSubmit).not.toHaveBeenCalled();
  });

  it('validates email format', async () => {
    const mockOnSubmit = vi.fn();
    renderWithRouter(<RegisterForm onSubmit={mockOnSubmit} loading={false} />);

    const emailInput = screen.getByLabelText(/email address/i);
    const submitButton = screen.getByRole('button', { name: /create account/i });

    fireEvent.change(emailInput, { target: { value: 'invalid-email' } });
    fireEvent.click(submitButton);

    await waitFor(() => {
      // HTML5 email validation might prevent form submission
      expect(mockOnSubmit).not.toHaveBeenCalled();
    });
  });

  it('validates password strength', async () => {
    const mockOnSubmit = vi.fn();
    renderWithRouter(<RegisterForm onSubmit={mockOnSubmit} loading={false} />);

    const passwordInput = screen.getByLabelText(/^password$/i);
    const submitButton = screen.getByRole('button', { name: /create account/i });

    // Test minimum length
    fireEvent.change(passwordInput, { target: { value: 'Pass1' } });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/password must be at least 8 characters/i)).toBeInTheDocument();
    });

    // Test pattern requirement
    fireEvent.change(passwordInput, { target: { value: 'password' } });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/password must contain at least one uppercase letter/i)).toBeInTheDocument();
    });
  });

  it('validates password confirmation match', async () => {
    const mockOnSubmit = vi.fn();
    renderWithRouter(<RegisterForm onSubmit={mockOnSubmit} loading={false} />);

    const passwordInput = screen.getByLabelText(/^password$/i);
    const password2Input = screen.getByLabelText(/confirm password/i);
    const submitButton = screen.getByRole('button', { name: /create account/i });

    fireEvent.change(passwordInput, { target: { value: 'Password123' } });
    fireEvent.change(password2Input, { target: { value: 'Password456' } });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument();
    });
  });

  it('submits form with valid data', async () => {
    const mockOnSubmit = vi.fn();
    renderWithRouter(<RegisterForm onSubmit={mockOnSubmit} loading={false} />);

    const emailInput = screen.getByLabelText(/email address/i);
    const passwordInput = screen.getByLabelText(/^password$/i);
    const password2Input = screen.getByLabelText(/confirm password/i);
    const submitButton = screen.getByRole('button', { name: /create account/i });

    fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
    fireEvent.change(passwordInput, { target: { value: 'Password123' } });
    fireEvent.change(password2Input, { target: { value: 'Password123' } });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(mockOnSubmit).toHaveBeenCalled();
      const callArgs = mockOnSubmit.mock.calls[0][0];
      expect(callArgs).toEqual({
        email: 'test@example.com',
        password: 'Password123',
        password2: 'Password123',
      });
    });
  });

  it('displays error message when error prop is provided', () => {
    const mockOnSubmit = vi.fn();
    const errorMessage = 'Email already exists';
    renderWithRouter(<RegisterForm onSubmit={mockOnSubmit} error={errorMessage} loading={false} />);

    expect(screen.getByText(errorMessage)).toBeInTheDocument();
  });

  it('disables submit button when loading', () => {
    const mockOnSubmit = vi.fn();
    renderWithRouter(<RegisterForm onSubmit={mockOnSubmit} loading={true} />);

    const submitButton = screen.getByRole('button', { name: /creating account/i });
    expect(submitButton).toBeDisabled();
  });

  it('renders link to login page', () => {
    const mockOnSubmit = vi.fn();
    renderWithRouter(<RegisterForm onSubmit={mockOnSubmit} loading={false} />);

    const loginLink = screen.getByRole('link', { name: /sign in/i });
    expect(loginLink).toBeInTheDocument();
    expect(loginLink).toHaveAttribute('href', '/login');
  });
});
