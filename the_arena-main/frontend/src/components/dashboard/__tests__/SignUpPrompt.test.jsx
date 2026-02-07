import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import SignUpPrompt from '../SignUpPrompt';

const Wrapper = ({ children }) => (
  <BrowserRouter>
    {children}
  </BrowserRouter>
);

describe('SignUpPrompt', () => {
  const storageKey = 'testSignUpPromptDismissed';

  beforeEach(() => {
    // Clear sessionStorage before each test
    sessionStorage.clear();
  });

  afterEach(() => {
    // Clean up after each test
    sessionStorage.clear();
  });

  it('renders prompt with sign-up messaging', () => {
    render(
      <Wrapper>
        <SignUpPrompt storageKey={storageKey} index={0} />
      </Wrapper>
    );

    expect(screen.getByText('Enjoying The Arena Hive?')).toBeInTheDocument();
    expect(screen.getByText(/Join now to make predictions/i)).toBeInTheDocument();
  });

  it('displays call-to-action buttons', () => {
    render(
      <Wrapper>
        <SignUpPrompt storageKey={storageKey} index={0} />
      </Wrapper>
    );

    expect(screen.getByText('Create Free Account')).toBeInTheDocument();
    expect(screen.getByText('Sign In')).toBeInTheDocument();
  });

  it('displays benefits list', () => {
    render(
      <Wrapper>
        <SignUpPrompt storageKey={storageKey} index={0} />
      </Wrapper>
    );

    expect(screen.getByText('Free Forever')).toBeInTheDocument();
    expect(screen.getByText('No Credit Card')).toBeInTheDocument();
    expect(screen.getByText('Join in Seconds')).toBeInTheDocument();
  });

  it('has dismiss button', () => {
    render(
      <Wrapper>
        <SignUpPrompt storageKey={storageKey} index={0} />
      </Wrapper>
    );

    const dismissButton = screen.getByLabelText('Dismiss sign-up prompt');
    expect(dismissButton).toBeInTheDocument();
  });

  it('dismisses prompt when dismiss button is clicked', () => {
    const { container } = render(
      <Wrapper>
        <SignUpPrompt storageKey={storageKey} index={0} />
      </Wrapper>
    );

    const dismissButton = screen.getByLabelText('Dismiss sign-up prompt');
    fireEvent.click(dismissButton);

    // Prompt should be removed from DOM
    expect(container.firstChild).toBeNull();
  });

  it('stores dismissal in sessionStorage with index', () => {
    render(
      <Wrapper>
        <SignUpPrompt storageKey={storageKey} index={0} />
      </Wrapper>
    );

    const dismissButton = screen.getByLabelText('Dismiss sign-up prompt');
    fireEvent.click(dismissButton);

    const stored = sessionStorage.getItem(storageKey);
    expect(stored).toBeTruthy();
    const dismissed = JSON.parse(stored);
    expect(dismissed).toContain(0);
  });

  it('does not render if previously dismissed', () => {
    // Set dismissal in sessionStorage before rendering
    sessionStorage.setItem(storageKey, JSON.stringify([0]));

    const { container } = render(
      <Wrapper>
        <SignUpPrompt storageKey={storageKey} index={0} />
      </Wrapper>
    );

    // Prompt should not be rendered
    expect(container.firstChild).toBeNull();
  });

  it('renders different prompts with different indices', () => {
    // Dismiss prompt at index 0
    sessionStorage.setItem(storageKey, JSON.stringify([0]));

    // Prompt at index 1 should still render
    const { container } = render(
      <Wrapper>
        <SignUpPrompt storageKey={storageKey} index={1} />
      </Wrapper>
    );

    expect(container.firstChild).not.toBeNull();
    expect(screen.getByText('Enjoying The Arena Hive?')).toBeInTheDocument();
  });

  it('links to register page', () => {
    render(
      <Wrapper>
        <SignUpPrompt storageKey={storageKey} index={0} />
      </Wrapper>
    );

    const registerButton = screen.getByText('Create Free Account').closest('a');
    expect(registerButton).toHaveAttribute('href', '/register');
  });

  it('links to login page', () => {
    render(
      <Wrapper>
        <SignUpPrompt storageKey={storageKey} index={0} />
      </Wrapper>
    );

    const loginButton = screen.getByText('Sign In').closest('a');
    expect(loginButton).toHaveAttribute('href', '/login');
  });

  it('handles multiple dismissals correctly', () => {
    // Render and dismiss first prompt
    const { unmount: unmount1 } = render(
      <Wrapper>
        <SignUpPrompt storageKey={storageKey} index={0} />
      </Wrapper>
    );

    fireEvent.click(screen.getByLabelText('Dismiss sign-up prompt'));

    // Check first dismissal is stored
    let stored = sessionStorage.getItem(storageKey);
    let dismissed = JSON.parse(stored);
    expect(dismissed).toContain(0);

    // Unmount first prompt
    unmount1();

    // Render second prompt with different index
    render(
      <Wrapper>
        <SignUpPrompt storageKey={storageKey} index={1} />
      </Wrapper>
    );

    // Second prompt should render
    expect(screen.getByText('Enjoying The Arena Hive?')).toBeInTheDocument();

    // Dismiss second prompt
    fireEvent.click(screen.getByLabelText('Dismiss sign-up prompt'));

    // Check sessionStorage contains both indices
    stored = sessionStorage.getItem(storageKey);
    dismissed = JSON.parse(stored);
    expect(dismissed).toContain(0);
    expect(dismissed).toContain(1);
  });
});
