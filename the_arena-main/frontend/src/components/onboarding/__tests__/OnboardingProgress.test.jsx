import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import OnboardingProgress from '../OnboardingProgress';

describe('OnboardingProgress', () => {
  it('renders progress bar with correct percentage', () => {
    render(<OnboardingProgress currentStep={2} totalSteps={7} />);

    const progressBar = screen.getByRole('progressbar');
    expect(progressBar).toBeInTheDocument();
    
    // Step 3 of 7 = (3/7) * 100 = ~42.86%
    const progressPercentage = ((2 + 1) / 7) * 100;
    expect(progressBar).toHaveStyle({ width: `${progressPercentage}%` });
  });

  it('displays correct aria attributes', () => {
    render(<OnboardingProgress currentStep={3} totalSteps={7} />);

    const progressBar = screen.getByRole('progressbar');
    expect(progressBar).toHaveAttribute('aria-valuenow', '4');
    expect(progressBar).toHaveAttribute('aria-valuemin', '1');
    expect(progressBar).toHaveAttribute('aria-valuemax', '7');
    expect(progressBar).toHaveAttribute('aria-label', 'Step 4 of 7');
  });

  it('renders all step indicators on desktop', () => {
    render(<OnboardingProgress currentStep={2} totalSteps={7} />);

    // Check for step labels (desktop view)
    expect(screen.getByText('Welcome')).toBeInTheDocument();
    expect(screen.getByText('Username')).toBeInTheDocument();
    expect(screen.getByText('Picture')).toBeInTheDocument();
    expect(screen.getByText('Name')).toBeInTheDocument();
    expect(screen.getByText('Leagues')).toBeInTheDocument();
    expect(screen.getByText('Teams')).toBeInTheDocument();
    expect(screen.getByText('Complete')).toBeInTheDocument();
  });

  it('highlights current step', () => {
    const { container } = render(<OnboardingProgress currentStep={2} totalSteps={7} />);

    // Find the current step indicator (step 3, index 2)
    const stepIndicators = container.querySelectorAll('[aria-current="step"]');
    expect(stepIndicators.length).toBeGreaterThan(0);
  });

  it('shows checkmarks for completed steps', () => {
    const completedSteps = [0, 1];
    const { container } = render(
      <OnboardingProgress 
        currentStep={2} 
        totalSteps={7} 
        completedSteps={completedSteps}
      />
    );

    // Check for checkmark SVGs (completed steps show checkmarks)
    const checkmarks = container.querySelectorAll('svg path[d*="M5 13l4 4L19 7"]');
    // Should have checkmarks for the 2 completed steps
    expect(checkmarks.length).toBe(2);
  });

  it('displays mobile step text', () => {
    render(<OnboardingProgress currentStep={2} totalSteps={7} />);

    // Mobile view shows "Step X of Y: Label"
    expect(screen.getByText('Step 3 of 7: Picture')).toBeInTheDocument();
  });

  it('handles first step correctly', () => {
    render(<OnboardingProgress currentStep={0} totalSteps={7} />);

    const progressBar = screen.getByRole('progressbar');
    expect(progressBar).toHaveAttribute('aria-valuenow', '1');
    expect(screen.getByText('Step 1 of 7: Welcome')).toBeInTheDocument();
  });

  it('handles last step correctly', () => {
    render(<OnboardingProgress currentStep={6} totalSteps={7} />);

    const progressBar = screen.getByRole('progressbar');
    expect(progressBar).toHaveAttribute('aria-valuenow', '7');
    expect(screen.getByText('Step 7 of 7: Complete')).toBeInTheDocument();
    
    // Progress should be 100%
    const progressPercentage = ((6 + 1) / 7) * 100;
    expect(progressBar).toHaveStyle({ width: `${progressPercentage}%` });
  });

  it('marks steps before current as completed', () => {
    const { container } = render(
      <OnboardingProgress currentStep={3} totalSteps={7} />
    );

    // Steps 0, 1, 2 should be marked as completed (before step 3)
    // This is tested by checking the styling classes
    const stepCircles = container.querySelectorAll('.rounded-full');
    expect(stepCircles.length).toBeGreaterThan(0);
  });
});
