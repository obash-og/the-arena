import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import OnboardingUsername from '../OnboardingUsername';
import useOnboarding from '../../../hooks/useOnboarding';

// Mock the useOnboarding hook
vi.mock('../../../hooks/useOnboarding');

describe('OnboardingUsername', () => {
  const mockOnContinue = vi.fn();
  const mockOnBack = vi.fn();
  const mockSetUsername = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    
    // Default mock implementation
    useOnboarding.mockReturnValue({
      setUsername: mockSetUsername,
      loading: false,
    });
  });

  it('renders heading and description', () => {
    render(
      <OnboardingUsername 
        onContinue={mockOnContinue} 
        onBack={mockOnBack} 
      />
    );

    expect(screen.getByText('Choose Your Username')).toBeInTheDocument();
    expect(screen.getByText(/This is how other fans will see you in The Arena Hive/i)).toBeInTheDocument();
  });

  it('renders username input field', () => {
    render(
      <OnboardingUsername 
        onContinue={mockOnContinue} 
        onBack={mockOnBack} 
      />
    );

    const input = screen.getByLabelText('Username');
    expect(input).toBeInTheDocument();
    expect(input).toHaveAttribute('type', 'text');
    expect(input).toHaveAttribute('placeholder', 'Enter your username');
  });

  it('displays character counter', () => {
    render(
      <OnboardingUsername 
        onContinue={mockOnContinue} 
        onBack={mockOnBack} 
      />
    );

    expect(screen.getByText(/0 \/ 30 characters/i)).toBeInTheDocument();
  });

  it('updates character counter when typing', () => {
    render(
      <OnboardingUsername 
        onContinue={mockOnContinue} 
        onBack={mockOnBack} 
      />
    );

    const input = screen.getByLabelText('Username');
    fireEvent.change(input, { target: { value: 'test' } });

    expect(screen.getByText(/4 \/ 30 characters/i)).toBeInTheDocument();
  });

  it('displays validation rules', () => {
    render(
      <OnboardingUsername 
        onContinue={mockOnContinue} 
        onBack={mockOnBack} 
      />
    );

    expect(screen.getByText('Username Requirements:')).toBeInTheDocument();
    expect(screen.getByText(/Between 3 and 30 characters/i)).toBeInTheDocument();
    expect(screen.getByText(/Must be unique/i)).toBeInTheDocument();
  });

  it('shows error for username too short', () => {
    render(
      <OnboardingUsername 
        onContinue={mockOnContinue} 
        onBack={mockOnBack} 
      />
    );

    const input = screen.getByLabelText('Username');
    fireEvent.change(input, { target: { value: 'ab' } });

    expect(screen.getByText(/Username must be at least 3 characters/i)).toBeInTheDocument();
  });

  it('shows error for username too long', () => {
    render(
      <OnboardingUsername 
        onContinue={mockOnContinue} 
        onBack={mockOnBack} 
      />
    );

    const input = screen.getByLabelText('Username');
    const longUsername = 'a'.repeat(31);
    fireEvent.change(input, { target: { value: longUsername } });

    expect(screen.getByText(/Username must be no more than 30 characters/i)).toBeInTheDocument();
  });

  it('calls API to validate username after debounce', async () => {
    mockSetUsername.mockResolvedValue({ success: true });

    render(
      <OnboardingUsername 
        onContinue={mockOnContinue} 
        onBack={mockOnBack} 
      />
    );

    const input = screen.getByLabelText('Username');
    fireEvent.change(input, { target: { value: 'validuser' } });

    // Wait for debounce (500ms) and API call
    await waitFor(() => {
      expect(mockSetUsername).toHaveBeenCalledWith('validuser');
    }, { timeout: 1000 });
  });

  it('shows success indicator when username is valid', async () => {
    mockSetUsername.mockResolvedValue({ success: true });

    render(
      <OnboardingUsername 
        onContinue={mockOnContinue} 
        onBack={mockOnBack} 
      />
    );

    const input = screen.getByLabelText('Username');
    fireEvent.change(input, { target: { value: 'validuser' } });

    await waitFor(() => {
      expect(screen.getByLabelText('Username is valid')).toBeInTheDocument();
    }, { timeout: 1000 });
  });

  it('shows error when username is taken', async () => {
    mockSetUsername.mockResolvedValue({ 
      success: false, 
      error: 'Username is already taken' 
    });

    render(
      <OnboardingUsername 
        onContinue={mockOnContinue} 
        onBack={mockOnBack} 
      />
    );

    const input = screen.getByLabelText('Username');
    fireEvent.change(input, { target: { value: 'takenuser' } });

    await waitFor(() => {
      expect(screen.getByText(/Username is already taken/i)).toBeInTheDocument();
    }, { timeout: 1000 });
  });

  it('renders back button', () => {
    render(
      <OnboardingUsername 
        onContinue={mockOnContinue} 
        onBack={mockOnBack} 
      />
    );

    const backButton = screen.getByLabelText('Go back to previous step');
    expect(backButton).toBeInTheDocument();
    expect(backButton).toHaveTextContent('Back');
  });

  it('calls onBack when back button is clicked', () => {
    render(
      <OnboardingUsername 
        onContinue={mockOnContinue} 
        onBack={mockOnBack} 
      />
    );

    const backButton = screen.getByLabelText('Go back to previous step');
    fireEvent.click(backButton);

    expect(mockOnBack).toHaveBeenCalledTimes(1);
  });

  it('renders continue button', () => {
    render(
      <OnboardingUsername 
        onContinue={mockOnContinue} 
        onBack={mockOnBack} 
      />
    );

    const continueButton = screen.getByLabelText('Continue to next step');
    expect(continueButton).toBeInTheDocument();
    expect(continueButton).toHaveTextContent('Continue');
  });

  it('continue button is disabled initially', () => {
    render(
      <OnboardingUsername 
        onContinue={mockOnContinue} 
        onBack={mockOnBack} 
      />
    );

    const continueButton = screen.getByLabelText('Continue to next step');
    expect(continueButton).toBeDisabled();
  });

  it('continue button is enabled when username is valid', async () => {
    mockSetUsername.mockResolvedValue({ success: true });

    render(
      <OnboardingUsername 
        onContinue={mockOnContinue} 
        onBack={mockOnBack} 
      />
    );

    const input = screen.getByLabelText('Username');
    fireEvent.change(input, { target: { value: 'validuser' } });

    await waitFor(() => {
      const continueButton = screen.getByLabelText('Continue to next step');
      expect(continueButton).not.toBeDisabled();
    }, { timeout: 1000 });
  });

  it('calls onContinue when continue button is clicked with valid username', async () => {
    mockSetUsername.mockResolvedValue({ success: true });

    render(
      <OnboardingUsername 
        onContinue={mockOnContinue} 
        onBack={mockOnBack} 
      />
    );

    const input = screen.getByLabelText('Username');
    fireEvent.change(input, { target: { value: 'validuser' } });

    await waitFor(() => {
      const continueButton = screen.getByLabelText('Continue to next step');
      expect(continueButton).not.toBeDisabled();
    }, { timeout: 1000 });

    const continueButton = screen.getByLabelText('Continue to next step');
    fireEvent.click(continueButton);

    expect(mockOnContinue).toHaveBeenCalledWith('validuser');
  });

  it('uses initial value if provided', () => {
    render(
      <OnboardingUsername 
        initialValue="existinguser"
        onContinue={mockOnContinue} 
        onBack={mockOnBack} 
      />
    );

    const input = screen.getByLabelText('Username');
    expect(input).toHaveValue('existinguser');
  });

  it('shows loading state when saving', () => {
    useOnboarding.mockReturnValue({
      setUsername: mockSetUsername,
      loading: true,
    });

    render(
      <OnboardingUsername 
        onContinue={mockOnContinue} 
        onBack={mockOnBack} 
      />
    );

    expect(screen.getByText('Saving...')).toBeInTheDocument();
  });
});
