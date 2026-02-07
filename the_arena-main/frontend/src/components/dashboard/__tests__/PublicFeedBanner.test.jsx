import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import PublicFeedBanner from '../PublicFeedBanner';

const Wrapper = ({ children }) => (
  <BrowserRouter>
    {children}
  </BrowserRouter>
);

describe('PublicFeedBanner', () => {
  const storageKey = 'testBannerDismissed';

  beforeEach(() => {
    // Clear localStorage before each test
    localStorage.clear();
  });

  afterEach(() => {
    // Clean up after each test
    localStorage.clear();
  });

  it('renders banner with platform value proposition', () => {
    render(
      <Wrapper>
        <PublicFeedBanner storageKey={storageKey} />
      </Wrapper>
    );

    expect(screen.getByText('Welcome to The Arena Hive')).toBeInTheDocument();
    expect(screen.getByText(/Join thousands of fans making predictions/i)).toBeInTheDocument();
  });

  it('displays call-to-action buttons', () => {
    render(
      <Wrapper>
        <PublicFeedBanner storageKey={storageKey} />
      </Wrapper>
    );

    expect(screen.getByText('Create Free Account')).toBeInTheDocument();
    expect(screen.getByText('Sign In')).toBeInTheDocument();
  });

  it('displays benefits list', () => {
    render(
      <Wrapper>
        <PublicFeedBanner storageKey={storageKey} />
      </Wrapper>
    );

    expect(screen.getByText('Make Predictions')).toBeInTheDocument();
    expect(screen.getByText('Join Communities')).toBeInTheDocument();
    expect(screen.getByText('Earn Achievements')).toBeInTheDocument();
  });

  it('has dismiss button', () => {
    render(
      <Wrapper>
        <PublicFeedBanner storageKey={storageKey} />
      </Wrapper>
    );

    const dismissButton = screen.getByLabelText('Dismiss banner');
    expect(dismissButton).toBeInTheDocument();
  });

  it('dismisses banner when dismiss button is clicked', () => {
    const { container } = render(
      <Wrapper>
        <PublicFeedBanner storageKey={storageKey} />
      </Wrapper>
    );

    const dismissButton = screen.getByLabelText('Dismiss banner');
    fireEvent.click(dismissButton);

    // Banner should be removed from DOM
    expect(container.firstChild).toBeNull();
  });

  it('stores dismissal in localStorage', () => {
    render(
      <Wrapper>
        <PublicFeedBanner storageKey={storageKey} />
      </Wrapper>
    );

    const dismissButton = screen.getByLabelText('Dismiss banner');
    fireEvent.click(dismissButton);

    expect(localStorage.getItem(storageKey)).toBe('true');
  });

  it('does not render if previously dismissed', () => {
    // Set dismissal in localStorage before rendering
    localStorage.setItem(storageKey, 'true');

    const { container } = render(
      <Wrapper>
        <PublicFeedBanner storageKey={storageKey} />
      </Wrapper>
    );

    // Banner should not be rendered
    expect(container.firstChild).toBeNull();
  });

  it('links to register page', () => {
    render(
      <Wrapper>
        <PublicFeedBanner storageKey={storageKey} />
      </Wrapper>
    );

    const registerButton = screen.getByText('Create Free Account').closest('a');
    expect(registerButton).toHaveAttribute('href', '/register');
  });

  it('links to login page', () => {
    render(
      <Wrapper>
        <PublicFeedBanner storageKey={storageKey} />
      </Wrapper>
    );

    const loginButton = screen.getByText('Sign In').closest('a');
    expect(loginButton).toHaveAttribute('href', '/login');
  });
});
