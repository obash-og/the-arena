import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import MobileDeadlineTimer from '../MobileDeadlineTimer';

describe('MobileDeadlineTimer', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders countdown timer with normal urgency (>24 hours)', () => {
    const futureDate = new Date(Date.now() + 48 * 60 * 60 * 1000); // 48 hours from now
    render(<MobileDeadlineTimer deadline={futureDate.toISOString()} />);
    
    expect(screen.getByText(/Time remaining to submit/i)).toBeInTheDocument();
    expect(screen.getByText(/2d/)).toBeInTheDocument();
  });

  it('renders countdown timer with warning urgency (<24 hours)', () => {
    const futureDate = new Date(Date.now() + 12 * 60 * 60 * 1000); // 12 hours from now
    render(<MobileDeadlineTimer deadline={futureDate.toISOString()} />);
    
    expect(screen.getByText(/Submit your predictions soon/i)).toBeInTheDocument();
    expect(screen.getByText(/12h/)).toBeInTheDocument();
  });

  it('renders countdown timer with urgent urgency (<2 hours)', () => {
    const futureDate = new Date(Date.now() + 1 * 60 * 60 * 1000); // 1 hour from now
    render(<MobileDeadlineTimer deadline={futureDate.toISOString()} />);
    
    expect(screen.getByText(/Hurry! Deadline approaching/i)).toBeInTheDocument();
    expect(screen.getByText(/1h/)).toBeInTheDocument();
  });

  it('shows expired state when deadline has passed', () => {
    const pastDate = new Date(Date.now() - 1000); // 1 second ago
    render(<MobileDeadlineTimer deadline={pastDate.toISOString()} />);
    
    expect(screen.getByText(/Deadline Passed/i)).toBeInTheDocument();
    expect(screen.getByText(/Predictions are closed/i)).toBeInTheDocument();
  });

  it('updates countdown every second', async () => {
    const futureDate = new Date(Date.now() + 65 * 1000); // 65 seconds from now
    render(<MobileDeadlineTimer deadline={futureDate.toISOString()} />);
    
    // Initial state
    expect(screen.getByText(/1m 5s/)).toBeInTheDocument();
    
    // Advance time by 1 second
    vi.advanceTimersByTime(1000);
    
    await waitFor(() => {
      expect(screen.getByText(/1m 4s/)).toBeInTheDocument();
    });
  });

  it('renders nothing when no deadline is provided', () => {
    const { container } = render(<MobileDeadlineTimer deadline={null} />);
    expect(container.firstChild).toBeNull();
  });

  it('applies custom className', () => {
    const futureDate = new Date(Date.now() + 48 * 60 * 60 * 1000);
    const { container } = render(
      <MobileDeadlineTimer deadline={futureDate.toISOString()} className="custom-class" />
    );
    
    expect(container.firstChild).toHaveClass('custom-class');
  });

  it('shows progress bar for deadlines within 24 hours', () => {
    const futureDate = new Date(Date.now() + 12 * 60 * 60 * 1000); // 12 hours from now
    const { container } = render(<MobileDeadlineTimer deadline={futureDate.toISOString()} />);
    
    // Check for progress bar element
    const progressBar = container.querySelector('[style*="width"]');
    expect(progressBar).toBeInTheDocument();
  });

  it('does not show progress bar for deadlines beyond 24 hours', () => {
    const futureDate = new Date(Date.now() + 48 * 60 * 60 * 1000); // 48 hours from now
    const { container } = render(<MobileDeadlineTimer deadline={futureDate.toISOString()} />);
    
    // Check for progress bar element
    const progressBar = container.querySelector('[style*="width"]');
    expect(progressBar).not.toBeInTheDocument();
  });
});
