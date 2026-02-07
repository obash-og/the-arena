import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import ErrorDisplay from '../ErrorDisplay';
import { ErrorType } from '../../../utils/errorHandler';

describe('ErrorDisplay', () => {
  it('should not render when error is null', () => {
    const { container } = render(<ErrorDisplay error={null} />);
    expect(container.firstChild).toBeNull();
  });

  it('should render authentication error with sign in button', () => {
    const error = {
      status: 401,
      type: ErrorType.AUTHENTICATION,
      message: 'Please sign in to perform this action.',
      isRetryable: false,
    };

    const onAuthPrompt = vi.fn();
    render(<ErrorDisplay error={error} onAuthPrompt={onAuthPrompt} />);

    expect(screen.getByText('Please sign in to perform this action.')).toBeInTheDocument();
    
    const signInButton = screen.getByRole('button', { name: /sign in/i });
    expect(signInButton).toBeInTheDocument();
    
    fireEvent.click(signInButton);
    expect(onAuthPrompt).toHaveBeenCalledTimes(1);
  });

  it('should render network error with retry button', () => {
    const error = {
      status: 0,
      type: ErrorType.NETWORK,
      message: 'Unable to connect to the server.',
      isRetryable: true,
    };

    const onRetry = vi.fn();
    render(<ErrorDisplay error={error} onRetry={onRetry} />);

    expect(screen.getByText(/unable to connect/i)).toBeInTheDocument();
    
    const retryButton = screen.getByRole('button', { name: /retry/i });
    expect(retryButton).toBeInTheDocument();
    
    fireEvent.click(retryButton);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('should render authorization error without action button', () => {
    const error = {
      status: 403,
      type: ErrorType.AUTHORIZATION,
      message: "You don't have permission to access this content.",
      isRetryable: false,
    };

    render(<ErrorDisplay error={error} />);

    expect(screen.getByText(/don't have permission/i)).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('should render server error with retry button', () => {
    const error = {
      status: 500,
      type: ErrorType.SERVER,
      message: 'A server error occurred. Please try again later.',
      isRetryable: true,
    };

    const onRetry = vi.fn();
    render(<ErrorDisplay error={error} onRetry={onRetry} />);

    expect(screen.getByText(/server error/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument();
  });

  it('should apply custom className', () => {
    const error = {
      status: 404,
      type: ErrorType.NOT_FOUND,
      message: 'Not found',
      isRetryable: false,
    };

    const { container } = render(<ErrorDisplay error={error} className="custom-class" />);
    expect(container.firstChild).toHaveClass('custom-class');
  });

  it('should have proper accessibility attributes', () => {
    const error = {
      status: 500,
      type: ErrorType.SERVER,
      message: 'Server error',
      isRetryable: true,
    };

    render(<ErrorDisplay error={error} onRetry={vi.fn()} />);

    const alert = screen.getByRole('alert');
    expect(alert).toHaveAttribute('aria-live', 'polite');
  });
});
