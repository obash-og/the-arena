import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import MobileSubmitButton from '../MobileSubmitButton';

describe('MobileSubmitButton', () => {
  it('renders with incomplete predictions', () => {
    render(
      <MobileSubmitButton
        completed={10}
        total={15}
        onSubmit={vi.fn()}
      />
    );

    expect(screen.getByText(/Complete 5 more predictions to submit/i)).toBeInTheDocument();
    expect(screen.getByRole('button')).toBeDisabled();
  });

  it('renders with all predictions complete', () => {
    render(
      <MobileSubmitButton
        completed={15}
        total={15}
        onSubmit={vi.fn()}
      />
    );

    expect(screen.getByText(/All predictions complete! Ready to submit/i)).toBeInTheDocument();
    expect(screen.getByRole('button')).not.toBeDisabled();
  });

  it('calls onSubmit when button is clicked and all predictions are complete', () => {
    const handleSubmit = vi.fn();
    render(
      <MobileSubmitButton
        completed={15}
        total={15}
        onSubmit={handleSubmit}
      />
    );

    const button = screen.getByRole('button', { name: /Submit all predictions/i });
    fireEvent.click(button);

    expect(handleSubmit).toHaveBeenCalledTimes(1);
  });

  it('does not call onSubmit when button is clicked and predictions are incomplete', () => {
    const handleSubmit = vi.fn();
    render(
      <MobileSubmitButton
        completed={10}
        total={15}
        onSubmit={handleSubmit}
      />
    );

    const button = screen.getByRole('button');
    fireEvent.click(button);

    expect(handleSubmit).not.toHaveBeenCalled();
  });

  it('shows submitting state', () => {
    render(
      <MobileSubmitButton
        completed={15}
        total={15}
        onSubmit={vi.fn()}
        isSubmitting={true}
      />
    );

    expect(screen.getByText(/Submitting.../i)).toBeInTheDocument();
    expect(screen.getByRole('button')).toBeDisabled();
  });

  it('respects disabled prop', () => {
    render(
      <MobileSubmitButton
        completed={15}
        total={15}
        onSubmit={vi.fn()}
        disabled={true}
      />
    );

    expect(screen.getByRole('button')).toBeDisabled();
  });

  it('displays correct progress bar percentage', () => {
    render(
      <MobileSubmitButton
        completed={10}
        total={15}
        onSubmit={vi.fn()}
      />
    );

    const progressBar = screen.getByRole('progressbar');
    expect(progressBar).toHaveAttribute('aria-valuenow', '66.66666666666666');
  });

  it('displays 100% progress when all predictions are complete', () => {
    render(
      <MobileSubmitButton
        completed={15}
        total={15}
        onSubmit={vi.fn()}
      />
    );

    const progressBar = screen.getByRole('progressbar');
    expect(progressBar).toHaveAttribute('aria-valuenow', '100');
  });

  it('shows singular "prediction" when 1 remaining', () => {
    render(
      <MobileSubmitButton
        completed={14}
        total={15}
        onSubmit={vi.fn()}
      />
    );

    expect(screen.getByText(/Complete 1 more prediction to submit/i)).toBeInTheDocument();
  });

  it('shows plural "predictions" when multiple remaining', () => {
    render(
      <MobileSubmitButton
        completed={10}
        total={15}
        onSubmit={vi.fn()}
      />
    );

    expect(screen.getByText(/Complete 5 more predictions to submit/i)).toBeInTheDocument();
  });

  it('has proper accessibility attributes when enabled', () => {
    render(
      <MobileSubmitButton
        completed={15}
        total={15}
        onSubmit={vi.fn()}
      />
    );

    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('aria-label', 'Submit all predictions');
    expect(button).toHaveAttribute('aria-disabled', 'false');
  });

  it('has proper accessibility attributes when disabled', () => {
    render(
      <MobileSubmitButton
        completed={10}
        total={15}
        onSubmit={vi.fn()}
      />
    );

    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('aria-label', 'Complete 5 more predictions to submit');
    expect(button).toHaveAttribute('aria-disabled', 'true');
  });

  it('applies custom className', () => {
    const { container } = render(
      <MobileSubmitButton
        completed={15}
        total={15}
        onSubmit={vi.fn()}
        className="custom-class"
      />
    );

    expect(container.firstChild).toHaveClass('custom-class');
  });
});
