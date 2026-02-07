import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import OnboardingLayout from '../OnboardingLayout';

const renderWithRouter = (component) => {
  return render(<BrowserRouter>{component}</BrowserRouter>);
};

describe('OnboardingLayout', () => {
  const defaultProps = {
    currentStep: 0,
    totalSteps: 7,
    onBack: vi.fn(),
    onSkip: vi.fn(),
    showSkip: false,
    completedSteps: [],
  };

  it('renders children content', () => {
    renderWithRouter(
      <OnboardingLayout {...defaultProps}>
        <div>Test Content</div>
      </OnboardingLayout>
    );

    expect(screen.getByText('Test Content')).toBeInTheDocument();
  });

  it('renders The Arena Hive logo and title', () => {
    renderWithRouter(
      <OnboardingLayout {...defaultProps}>
        <div>Content</div>
      </OnboardingLayout>
    );

    expect(screen.getByText('The Arena Hive')).toBeInTheDocument();
  });

  it('renders OnboardingProgress component', () => {
    renderWithRouter(
      <OnboardingLayout {...defaultProps}>
        <div>Content</div>
      </OnboardingLayout>
    );

    // Check for progress bar
    const progressBar = screen.getByRole('progressbar');
    expect(progressBar).toBeInTheDocument();
    expect(progressBar).toHaveAttribute('aria-valuenow', '1');
    expect(progressBar).toHaveAttribute('aria-valuemax', '7');
  });

  it('hides back button on first step', () => {
    renderWithRouter(
      <OnboardingLayout {...defaultProps} currentStep={0}>
        <div>Content</div>
      </OnboardingLayout>
    );

    expect(screen.queryByLabelText('Go back to previous step')).not.toBeInTheDocument();
  });

  it('shows back button on steps after first', () => {
    renderWithRouter(
      <OnboardingLayout {...defaultProps} currentStep={1}>
        <div>Content</div>
      </OnboardingLayout>
    );

    expect(screen.getByLabelText('Go back to previous step')).toBeInTheDocument();
  });

  it('calls onBack when back button is clicked', () => {
    const mockOnBack = vi.fn();
    renderWithRouter(
      <OnboardingLayout {...defaultProps} currentStep={1} onBack={mockOnBack}>
        <div>Content</div>
      </OnboardingLayout>
    );

    const backButton = screen.getByLabelText('Go back to previous step');
    fireEvent.click(backButton);

    expect(mockOnBack).toHaveBeenCalledTimes(1);
  });

  it('hides skip button when showSkip is false', () => {
    renderWithRouter(
      <OnboardingLayout {...defaultProps} showSkip={false}>
        <div>Content</div>
      </OnboardingLayout>
    );

    expect(screen.queryByLabelText('Skip this step')).not.toBeInTheDocument();
  });

  it('shows skip button when showSkip is true', () => {
    renderWithRouter(
      <OnboardingLayout {...defaultProps} showSkip={true}>
        <div>Content</div>
      </OnboardingLayout>
    );

    expect(screen.getByLabelText('Skip this step')).toBeInTheDocument();
  });

  it('calls onSkip when skip button is clicked', () => {
    const mockOnSkip = vi.fn();
    renderWithRouter(
      <OnboardingLayout {...defaultProps} showSkip={true} onSkip={mockOnSkip}>
        <div>Content</div>
      </OnboardingLayout>
    );

    const skipButton = screen.getByLabelText('Skip this step');
    fireEvent.click(skipButton);

    expect(mockOnSkip).toHaveBeenCalledTimes(1);
  });

  it('renders footer text', () => {
    renderWithRouter(
      <OnboardingLayout {...defaultProps}>
        <div>Content</div>
      </OnboardingLayout>
    );

    expect(screen.getByText('Join thousands of football fans making predictions')).toBeInTheDocument();
  });

  it('passes correct props to OnboardingProgress', () => {
    const completedSteps = [0, 1];
    renderWithRouter(
      <OnboardingLayout 
        {...defaultProps} 
        currentStep={2} 
        totalSteps={7}
        completedSteps={completedSteps}
      >
        <div>Content</div>
      </OnboardingLayout>
    );

    const progressBar = screen.getByRole('progressbar');
    expect(progressBar).toHaveAttribute('aria-valuenow', '3');
    expect(progressBar).toHaveAttribute('aria-valuemax', '7');
  });
});
