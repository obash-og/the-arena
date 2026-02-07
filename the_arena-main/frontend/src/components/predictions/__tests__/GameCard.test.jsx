import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import GameCard from '../GameCard';

describe('GameCard', () => {
  const mockGame = {
    id: 1,
    home_team: 'Manchester United',
    away_team: 'Liverpool',
    kickoff_time: '2024-03-15T15:00:00Z',
    venue: 'Old Trafford',
    league: 'EPL',
  };

  const mockOnPredictionChange = vi.fn();

  it('should render game details', () => {
    render(
      <GameCard
        game={mockGame}
        prediction={null}
        onPredictionChange={mockOnPredictionChange}
        disabled={false}
      />
    );

    expect(screen.getByText('Manchester United')).toBeInTheDocument();
    expect(screen.getByText('Liverpool')).toBeInTheDocument();
    expect(screen.getByText('Old Trafford')).toBeInTheDocument();
  });

  it('should render prediction options', () => {
    render(
      <GameCard
        game={mockGame}
        prediction={null}
        onPredictionChange={mockOnPredictionChange}
        disabled={false}
      />
    );

    expect(screen.getByText('1')).toBeInTheDocument();
    expect(screen.getByText('X')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
  });

  it('should highlight selected prediction', () => {
    render(
      <GameCard
        game={mockGame}
        prediction="1"
        onPredictionChange={mockOnPredictionChange}
        disabled={false}
      />
    );

    const homeWinButton = screen.getByText('1').closest('button');
    expect(homeWinButton).toHaveClass('bg-blue-600');
  });

  it('should call onPredictionChange when clicking a prediction', () => {
    render(
      <GameCard
        game={mockGame}
        prediction={null}
        onPredictionChange={mockOnPredictionChange}
        disabled={false}
      />
    );

    const homeWinButton = screen.getByText('1').closest('button');
    fireEvent.click(homeWinButton);

    expect(mockOnPredictionChange).toHaveBeenCalledWith(1, '1');
  });

  it('should not call onPredictionChange when disabled', () => {
    render(
      <GameCard
        game={mockGame}
        prediction={null}
        onPredictionChange={mockOnPredictionChange}
        disabled={true}
      />
    );

    const homeWinButton = screen.getByText('1').closest('button');
    expect(homeWinButton).toBeDisabled();
  });

  it('should show result when game is completed', () => {
    const completedGame = {
      ...mockGame,
      is_completed: true,
      home_score: 2,
      away_score: 1,
      result: '1',
    };

    render(
      <GameCard
        game={completedGame}
        prediction="1"
        onPredictionChange={mockOnPredictionChange}
        disabled={true}
      />
    );

    expect(screen.getByText('2 - 1')).toBeInTheDocument();
    expect(screen.getByText('✓ Correct')).toBeInTheDocument();
  });

  it('should show wrong prediction when result does not match', () => {
    const completedGame = {
      ...mockGame,
      is_completed: true,
      home_score: 1,
      away_score: 2,
      result: '2',
    };

    render(
      <GameCard
        game={completedGame}
        prediction="1"
        onPredictionChange={mockOnPredictionChange}
        disabled={true}
      />
    );

    expect(screen.getByText('1 - 2')).toBeInTheDocument();
    expect(screen.getByText('✗ Wrong')).toBeInTheDocument();
  });
});
