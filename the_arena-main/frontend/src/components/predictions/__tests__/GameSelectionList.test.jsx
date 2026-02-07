import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import GameSelectionList from '../GameSelectionList';

describe('GameSelectionList', () => {
  const mockGames = [
    {
      id: 1,
      home_team: 'Manchester United',
      away_team: 'Liverpool',
      kickoff_time: '2024-03-15T15:00:00Z',
      venue: 'Old Trafford',
      league: { code: 'EPL' },
    },
    {
      id: 2,
      home_team: 'Arsenal',
      away_team: 'Chelsea',
      kickoff_time: '2024-03-15T17:30:00Z',
      venue: 'Emirates Stadium',
      league: { code: 'EPL' },
    },
    {
      id: 3,
      home_team: 'Real Madrid',
      away_team: 'Barcelona',
      kickoff_time: '2024-03-16T20:00:00Z',
      venue: 'Santiago Bernabéu',
      league: { code: 'LAL' },
    },
  ];

  const mockOnGameToggle = vi.fn();

  it('should render available games', () => {
    render(
      <GameSelectionList
        availableGames={mockGames}
        selectedGames={[]}
        onGameToggle={mockOnGameToggle}
      />
    );

    expect(screen.getByText('Manchester United')).toBeInTheDocument();
    expect(screen.getByText('Liverpool')).toBeInTheDocument();
    expect(screen.getByText('Arsenal')).toBeInTheDocument();
    expect(screen.getByText('Chelsea')).toBeInTheDocument();
    expect(screen.getByText('Real Madrid')).toBeInTheDocument();
    expect(screen.getByText('Barcelona')).toBeInTheDocument();
  });

  it('should display selection counter', () => {
    render(
      <GameSelectionList
        availableGames={mockGames}
        selectedGames={[1, 2]}
        onGameToggle={mockOnGameToggle}
      />
    );

    expect(screen.getByText('2 / 15')).toBeInTheDocument();
  });

  it('should show minimum selection warning when less than 3 games selected', () => {
    render(
      <GameSelectionList
        availableGames={mockGames}
        selectedGames={[1]}
        onGameToggle={mockOnGameToggle}
      />
    );

    expect(screen.getByText(/Select 2 more games/)).toBeInTheDocument();
  });

  it('should show success message when minimum is reached', () => {
    render(
      <GameSelectionList
        availableGames={mockGames}
        selectedGames={[1, 2, 3]}
        onGameToggle={mockOnGameToggle}
      />
    );

    expect(screen.getByText('3 games selected')).toBeInTheDocument();
  });

  it('should highlight selected games', () => {
    render(
      <GameSelectionList
        availableGames={mockGames}
        selectedGames={[1]}
        onGameToggle={mockOnGameToggle}
      />
    );

    const checkboxes = screen.getAllByRole('checkbox');
    expect(checkboxes[0]).toBeChecked();
    expect(checkboxes[1]).not.toBeChecked();
    expect(checkboxes[2]).not.toBeChecked();
  });

  it('should call onGameToggle when clicking a game', () => {
    render(
      <GameSelectionList
        availableGames={mockGames}
        selectedGames={[]}
        onGameToggle={mockOnGameToggle}
      />
    );

    const checkboxes = screen.getAllByRole('checkbox');
    fireEvent.click(checkboxes[0]);

    expect(mockOnGameToggle).toHaveBeenCalledWith(1);
  });

  it('should disable unselected games when maximum is reached', () => {
    const manyGames = Array.from({ length: 20 }, (_, i) => ({
      id: i + 1,
      home_team: `Team ${i * 2 + 1}`,
      away_team: `Team ${i * 2 + 2}`,
      kickoff_time: '2024-03-15T15:00:00Z',
      venue: 'Stadium',
      league: { code: 'EPL' },
    }));

    const selectedGameIds = Array.from({ length: 15 }, (_, i) => i + 1);

    render(
      <GameSelectionList
        availableGames={manyGames}
        selectedGames={selectedGameIds}
        onGameToggle={mockOnGameToggle}
      />
    );

    const checkboxes = screen.getAllByRole('checkbox');
    
    // First 15 should be enabled (selected)
    for (let i = 0; i < 15; i++) {
      expect(checkboxes[i]).not.toBeDisabled();
      expect(checkboxes[i]).toBeChecked();
    }

    // Remaining should be disabled (unselected and max reached)
    for (let i = 15; i < 20; i++) {
      expect(checkboxes[i]).toBeDisabled();
      expect(checkboxes[i]).not.toBeChecked();
    }
  });

  it('should show maximum reached message', () => {
    const selectedGameIds = Array.from({ length: 15 }, (_, i) => i + 1);

    render(
      <GameSelectionList
        availableGames={mockGames}
        selectedGames={selectedGameIds}
        onGameToggle={mockOnGameToggle}
      />
    );

    expect(screen.getByText('Maximum 15 games selected')).toBeInTheDocument();
  });

  it('should group games by league', () => {
    render(
      <GameSelectionList
        availableGames={mockGames}
        selectedGames={[]}
        onGameToggle={mockOnGameToggle}
      />
    );

    expect(screen.getByText('English Premier League')).toBeInTheDocument();
    expect(screen.getByText('La Liga')).toBeInTheDocument();
  });

  it('should show empty state when no games available', () => {
    render(
      <GameSelectionList
        availableGames={[]}
        selectedGames={[]}
        onGameToggle={mockOnGameToggle}
      />
    );

    expect(screen.getByText('No games available for selection')).toBeInTheDocument();
  });

  it('should display game venue and kickoff time', () => {
    render(
      <GameSelectionList
        availableGames={mockGames}
        selectedGames={[]}
        onGameToggle={mockOnGameToggle}
      />
    );

    expect(screen.getByText('Old Trafford')).toBeInTheDocument();
    expect(screen.getByText('Emirates Stadium')).toBeInTheDocument();
  });
});
