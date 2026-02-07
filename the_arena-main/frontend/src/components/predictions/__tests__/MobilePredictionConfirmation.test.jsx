import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import MobilePredictionConfirmation from '../MobilePredictionConfirmation';

describe('MobilePredictionConfirmation', () => {
  const mockGameWeek = {
    id: 1,
    week_number: 5,
    prediction_deadline: '2025-11-15T18:00:00Z',
  };

  const mockPredictions = [
    { id: 1, game_id: 1, predicted_result: '1' },
    { id: 2, game_id: 2, predicted_result: '1' },
    { id: 3, game_id: 3, predicted_result: 'X' },
    { id: 4, game_id: 4, predicted_result: 'X' },
    { id: 5, game_id: 5, predicted_result: 'X' },
    { id: 6, game_id: 6, predicted_result: '2' },
    { id: 7, game_id: 7, predicted_result: '2' },
    { id: 8, game_id: 8, predicted_result: '2' },
    { id: 9, game_id: 9, predicted_result: '2' },
    { id: 10, game_id: 10, predicted_result: '2' },
    { id: 11, game_id: 11, predicted_result: '1' },
    { id: 12, game_id: 12, predicted_result: '1' },
    { id: 13, game_id: 13, predicted_result: '1' },
    { id: 14, game_id: 14, predicted_result: 'X' },
    { id: 15, game_id: 15, predicted_result: '2' },
  ];

  const mockGames = [];
  const mockOnReviewPredictions = vi.fn();
  const mockOnClose = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders success message with game week number', () => {
    render(
      <MobilePredictionConfirmation
        gameWeek={mockGameWeek}
        predictions={mockPredictions}
        games={mockGames}
        onReviewPredictions={mockOnReviewPredictions}
        onClose={mockOnClose}
      />
    );

    expect(screen.getByText(/Predictions Submitted!/i)).toBeInTheDocument();
    expect(screen.getByText(/Game Week 5/i)).toBeInTheDocument();
  });

  it('displays correct prediction breakdown', () => {
    render(
      <MobilePredictionConfirmation
        gameWeek={mockGameWeek}
        predictions={mockPredictions}
        games={mockGames}
        onReviewPredictions={mockOnReviewPredictions}
        onClose={mockOnClose}
      />
    );

    // 5 home wins (1), 4 draws (X), 6 away wins (2)
    expect(screen.getByText('5')).toBeInTheDocument(); // Home wins
    expect(screen.getByText('4')).toBeInTheDocument(); // Draws
    expect(screen.getByText('6')).toBeInTheDocument(); // Away wins
  });

  it('displays total predictions count', () => {
    render(
      <MobilePredictionConfirmation
        gameWeek={mockGameWeek}
        predictions={mockPredictions}
        games={mockGames}
        onReviewPredictions={mockOnReviewPredictions}
        onClose={mockOnClose}
      />
    );

    expect(screen.getByText(/Your 15 predictions/i)).toBeInTheDocument();
  });

  it('calls onReviewPredictions when review button is clicked', () => {
    render(
      <MobilePredictionConfirmation
        gameWeek={mockGameWeek}
        predictions={mockPredictions}
        games={mockGames}
        onReviewPredictions={mockOnReviewPredictions}
        onClose={mockOnClose}
      />
    );

    const reviewButton = screen.getByText(/Review My Predictions/i);
    fireEvent.click(reviewButton);

    expect(mockOnReviewPredictions).toHaveBeenCalledTimes(1);
  });

  it('calls onClose when done button is clicked', () => {
    render(
      <MobilePredictionConfirmation
        gameWeek={mockGameWeek}
        predictions={mockPredictions}
        games={mockGames}
        onReviewPredictions={mockOnReviewPredictions}
        onClose={mockOnClose}
      />
    );

    const doneButton = screen.getByText('Done');
    fireEvent.click(doneButton);

    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it('opens share options modal when share button is clicked and Web Share API is not available', async () => {
    // Mock navigator.share as undefined
    const originalShare = navigator.share;
    delete navigator.share;

    render(
      <MobilePredictionConfirmation
        gameWeek={mockGameWeek}
        predictions={mockPredictions}
        games={mockGames}
        onReviewPredictions={mockOnReviewPredictions}
        onClose={mockOnClose}
      />
    );

    const shareButton = screen.getByText(/Share with Friends/i);
    fireEvent.click(shareButton);

    await waitFor(() => {
      expect(screen.getByText(/Share Your Predictions/i)).toBeInTheDocument();
    });

    // Restore
    navigator.share = originalShare;
  });

  it('displays deadline information', () => {
    render(
      <MobilePredictionConfirmation
        gameWeek={mockGameWeek}
        predictions={mockPredictions}
        games={mockGames}
        onReviewPredictions={mockOnReviewPredictions}
        onClose={mockOnClose}
      />
    );

    expect(screen.getByText(/Deadline/i)).toBeInTheDocument();
  });

  it('shows motivational message', () => {
    render(
      <MobilePredictionConfirmation
        gameWeek={mockGameWeek}
        predictions={mockPredictions}
        games={mockGames}
        onReviewPredictions={mockOnReviewPredictions}
        onClose={mockOnClose}
      />
    );

    expect(screen.getByText(/Good luck!/i)).toBeInTheDocument();
  });

  it('handles empty predictions array', () => {
    render(
      <MobilePredictionConfirmation
        gameWeek={mockGameWeek}
        predictions={[]}
        games={mockGames}
        onReviewPredictions={mockOnReviewPredictions}
        onClose={mockOnClose}
      />
    );

    expect(screen.getByText(/Your 0 predictions/i)).toBeInTheDocument();
    expect(screen.getByText('0')).toBeInTheDocument(); // All counts should be 0
  });

  it('closes share modal when clicking outside', async () => {
    delete navigator.share;

    render(
      <MobilePredictionConfirmation
        gameWeek={mockGameWeek}
        predictions={mockPredictions}
        games={mockGames}
        onReviewPredictions={mockOnReviewPredictions}
        onClose={mockOnClose}
      />
    );

    // Open share modal
    const shareButton = screen.getByText(/Share with Friends/i);
    fireEvent.click(shareButton);

    await waitFor(() => {
      expect(screen.getByText(/Share Your Predictions/i)).toBeInTheDocument();
    });

    // Click outside (on backdrop)
    const backdrop = screen.getByText(/Share Your Predictions/i).closest('.fixed');
    fireEvent.click(backdrop);

    await waitFor(() => {
      expect(screen.queryByText(/Share Your Predictions/i)).not.toBeInTheDocument();
    });
  });

  it('copies link to clipboard when copy button is clicked', async () => {
    // Mock clipboard API
    const mockWriteText = vi.fn().mockResolvedValue();
    Object.assign(navigator, {
      clipboard: {
        writeText: mockWriteText,
      },
    });

    delete navigator.share;

    render(
      <MobilePredictionConfirmation
        gameWeek={mockGameWeek}
        predictions={mockPredictions}
        games={mockGames}
        onReviewPredictions={mockOnReviewPredictions}
        onClose={mockOnClose}
      />
    );

    // Open share modal
    const shareButton = screen.getByText(/Share with Friends/i);
    fireEvent.click(shareButton);

    await waitFor(() => {
      expect(screen.getByText(/Copy Link/i)).toBeInTheDocument();
    });

    // Click copy link
    const copyButton = screen.getByText(/Copy Link/i);
    fireEvent.click(copyButton);

    await waitFor(() => {
      expect(mockWriteText).toHaveBeenCalled();
      expect(screen.getByText(/Link Copied!/i)).toBeInTheDocument();
    });
  });

  it('renders success animation elements', () => {
    const { container } = render(
      <MobilePredictionConfirmation
        gameWeek={mockGameWeek}
        predictions={mockPredictions}
        games={mockGames}
        onReviewPredictions={mockOnReviewPredictions}
        onClose={mockOnClose}
      />
    );

    // Check for checkmark SVG
    const checkmark = container.querySelector('svg path[d*="M5 13l4 4L19 7"]');
    expect(checkmark).toBeInTheDocument();

    // Check for confetti elements
    const confetti = container.querySelectorAll('.animate-confetti');
    expect(confetti.length).toBeGreaterThan(0);
  });
});
