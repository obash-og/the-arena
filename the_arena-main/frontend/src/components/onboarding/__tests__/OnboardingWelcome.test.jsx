import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import OnboardingWelcome from '../OnboardingWelcome';

describe('OnboardingWelcome', () => {
  it('renders welcome heading', () => {
    const mockOnContinue = vi.fn();
    render(<OnboardingWelcome onContinue={mockOnContinue} />);

    expect(screen.getByText(/Welcome to The Arena Hive!/i)).toBeInTheDocument();
  });

  it('renders setup message', () => {
    const mockOnContinue = vi.fn();
    render(<OnboardingWelcome onContinue={mockOnContinue} />);

    expect(screen.getByText(/Let's set up your profile in just a few steps/i)).toBeInTheDocument();
  });

  it('renders benefits section with heading', () => {
    const mockOnContinue = vi.fn();
    render(<OnboardingWelcome onContinue={mockOnContinue} />);

    expect(screen.getByText(/What you'll do:/i)).toBeInTheDocument();
  });

  it('renders all three benefits', () => {
    const mockOnContinue = vi.fn();
    render(<OnboardingWelcome onContinue={mockOnContinue} />);

    expect(screen.getByText('Create your profile')).toBeInTheDocument();
    expect(screen.getByText(/Choose a username and personalize your account/i)).toBeInTheDocument();

    expect(screen.getByText('Pick your favorites')).toBeInTheDocument();
    expect(screen.getByText(/Select your favorite leagues and teams/i)).toBeInTheDocument();

    expect(screen.getByText('Start competing')).toBeInTheDocument();
    expect(screen.getByText(/Make predictions and climb the leaderboard/i)).toBeInTheDocument();
  });

  it('renders time estimate', () => {
    const mockOnContinue = vi.fn();
    render(<OnboardingWelcome onContinue={mockOnContinue} />);

    expect(screen.getByText(/Takes less than 2 minutes/i)).toBeInTheDocument();
  });

  it('renders Get Started button', () => {
    const mockOnContinue = vi.fn();
    render(<OnboardingWelcome onContinue={mockOnContinue} />);

    const button = screen.getByLabelText('Get started with onboarding');
    expect(button).toBeInTheDocument();
    expect(button).toHaveTextContent('Get Started');
  });

  it('calls onContinue when Get Started button is clicked', () => {
    const mockOnContinue = vi.fn();
    render(<OnboardingWelcome onContinue={mockOnContinue} />);

    const button = screen.getByLabelText('Get started with onboarding');
    fireEvent.click(button);

    expect(mockOnContinue).toHaveBeenCalledTimes(1);
  });

  it('renders stadium icon', () => {
    const mockOnContinue = vi.fn();
    const { container } = render(<OnboardingWelcome onContinue={mockOnContinue} />);

    // Check for SVG stadium icon
    const svgs = container.querySelectorAll('svg');
    expect(svgs.length).toBeGreaterThan(0);
  });
});
