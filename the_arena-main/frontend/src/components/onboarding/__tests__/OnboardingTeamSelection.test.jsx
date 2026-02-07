import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import OnboardingTeamSelection from '../OnboardingTeamSelection';
import useOnboarding from '../../../hooks/useOnboarding';
import { getAllCommunities } from '../../../services/managementApi';

// Mock the dependencies
vi.mock('../../../hooks/useOnboarding');
vi.mock('../../../services/managementApi');

describe('OnboardingTeamSelection', () => {
  const mockOnContinue = vi.fn();
  const mockOnBack = vi.fn();
  const mockOnSkip = vi.fn();
  const mockSetFavoriteTeams = vi.fn();

  const mockCommunities = [
    { 
      id: 1, 
      name: 'Manchester United', 
      description: 'Man Utd community',
      logo: null,
      league: { id: 1, code: 'EPL', name: 'English Premier League' }
    },
    { 
      id: 2, 
      name: 'Liverpool FC', 
      description: 'Liverpool community',
      logo: null,
      league: { id: 1, code: 'EPL', name: 'English Premier League' }
    },
    { 
      id: 3, 
      name: 'Real Madrid', 
      description: 'Real Madrid community',
      logo: null,
      league: { id: 2, code: 'LAL', name: 'La Liga' }
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    
    // Default mock implementations
    useOnboarding.mockReturnValue({
      setFavoriteTeams: mockSetFavoriteTeams,
      loading: false,
    });

    getAllCommunities.mockResolvedValue(mockCommunities);
  });

  it('renders heading and description when leagues are selected', async () => {
    render(
      <OnboardingTeamSelection 
        selectedLeagueIds={[1]}
        onContinue={mockOnContinue} 
        onBack={mockOnBack}
        onSkip={mockOnSkip}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Choose Your Favorite Teams')).toBeInTheDocument();
    });
  });

  it('shows message when no leagues are selected', () => {
    render(
      <OnboardingTeamSelection 
        selectedLeagueIds={[]}
        onContinue={mockOnContinue} 
        onBack={mockOnBack}
        onSkip={mockOnSkip}
      />
    );

    expect(screen.getByText('No Leagues Selected')).toBeInTheDocument();
    expect(screen.getByText(/You haven't selected any leagues yet/i)).toBeInTheDocument();
  });

  it('fetches and displays teams from selected leagues', async () => {
    render(
      <OnboardingTeamSelection 
        selectedLeagueIds={[1, 2]}
        onContinue={mockOnContinue} 
        onBack={mockOnBack}
        onSkip={mockOnSkip}
      />
    );

    await waitFor(() => {
      expect(getAllCommunities).toHaveBeenCalledWith({ league: 1 });
      expect(getAllCommunities).toHaveBeenCalledWith({ league: 2 });
      expect(screen.getAllByText('Manchester United').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Liverpool FC').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Real Madrid').length).toBeGreaterThan(0);
    });
  });

  it('allows selecting multiple teams', async () => {
    render(
      <OnboardingTeamSelection 
        selectedLeagueIds={[1]}
        onContinue={mockOnContinue} 
        onBack={mockOnBack}
        onSkip={mockOnSkip}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Manchester United')).toBeInTheDocument();
    });

    const manUtdButton = screen.getByLabelText('Select Manchester United');
    const liverpoolButton = screen.getByLabelText('Select Liverpool FC');

    fireEvent.click(manUtdButton);
    fireEvent.click(liverpoolButton);

    expect(screen.getByText('2 teams selected')).toBeInTheDocument();
  });

  it('allows deselecting teams', async () => {
    render(
      <OnboardingTeamSelection 
        selectedLeagueIds={[1]}
        onContinue={mockOnContinue} 
        onBack={mockOnBack}
        onSkip={mockOnSkip}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Manchester United')).toBeInTheDocument();
    });

    const manUtdButton = screen.getByLabelText('Select Manchester United');

    // Select
    fireEvent.click(manUtdButton);
    expect(screen.getByText('1 team selected')).toBeInTheDocument();

    // Deselect
    const deselectButton = screen.getByLabelText('Deselect Manchester United');
    fireEvent.click(deselectButton);
    expect(screen.getByText('No teams selected')).toBeInTheDocument();
  });

  it('filters teams based on search query', async () => {
    render(
      <OnboardingTeamSelection 
        selectedLeagueIds={[1, 2]}
        onContinue={mockOnContinue} 
        onBack={mockOnBack}
        onSkip={mockOnSkip}
      />
    );

    await waitFor(() => {
      expect(screen.getAllByText('Manchester United').length).toBeGreaterThan(0);
    });

    const searchInput = screen.getByPlaceholderText('Search teams...');
    fireEvent.change(searchInput, { target: { value: 'Manchester' } });

    expect(screen.getAllByText('Manchester United').length).toBeGreaterThan(0);
    expect(screen.queryByText('Liverpool FC')).not.toBeInTheDocument();
    expect(screen.queryByText('Real Madrid')).not.toBeInTheDocument();
  });

  it('clears search when clear button is clicked', async () => {
    render(
      <OnboardingTeamSelection 
        selectedLeagueIds={[1]}
        onContinue={mockOnContinue} 
        onBack={mockOnBack}
        onSkip={mockOnSkip}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Manchester United')).toBeInTheDocument();
    });

    const searchInput = screen.getByPlaceholderText('Search teams...');
    fireEvent.change(searchInput, { target: { value: 'Manchester' } });

    const clearButton = screen.getByLabelText('Clear search');
    fireEvent.click(clearButton);

    expect(searchInput.value).toBe('');
  });

  it('calls setFavoriteTeams and onContinue when continuing with selection', async () => {
    mockSetFavoriteTeams.mockResolvedValue({ success: true });

    render(
      <OnboardingTeamSelection 
        selectedLeagueIds={[1]}
        onContinue={mockOnContinue} 
        onBack={mockOnBack}
        onSkip={mockOnSkip}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Manchester United')).toBeInTheDocument();
    });

    const manUtdButton = screen.getByLabelText('Select Manchester United');
    fireEvent.click(manUtdButton);

    const continueButton = screen.getByLabelText('Continue to next step');
    fireEvent.click(continueButton);

    await waitFor(() => {
      expect(mockSetFavoriteTeams).toHaveBeenCalledWith(['Manchester United']);
      expect(mockOnContinue).toHaveBeenCalledWith(['Manchester United']);
    });
  });

  it('calls onBack when back button is clicked', async () => {
    render(
      <OnboardingTeamSelection 
        selectedLeagueIds={[1]}
        onContinue={mockOnContinue} 
        onBack={mockOnBack}
        onSkip={mockOnSkip}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Manchester United')).toBeInTheDocument();
    });

    const backButton = screen.getByLabelText('Go back to previous step');
    fireEvent.click(backButton);

    expect(mockOnBack).toHaveBeenCalledTimes(1);
  });

  it('calls onSkip when skip button is clicked', async () => {
    render(
      <OnboardingTeamSelection 
        selectedLeagueIds={[1]}
        onContinue={mockOnContinue} 
        onBack={mockOnBack}
        onSkip={mockOnSkip}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Manchester United')).toBeInTheDocument();
    });

    const skipButton = screen.getByLabelText('Skip team selection');
    fireEvent.click(skipButton);

    expect(mockOnSkip).toHaveBeenCalledTimes(1);
  });

  it('uses initial selected teams if provided', async () => {
    render(
      <OnboardingTeamSelection 
        selectedLeagueIds={[1]}
        initialSelectedTeams={['Manchester United', 'Liverpool FC']}
        onContinue={mockOnContinue} 
        onBack={mockOnBack}
        onSkip={mockOnSkip}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('2 teams selected')).toBeInTheDocument();
    });
  });

  it('shows no teams message when search returns no results', async () => {
    render(
      <OnboardingTeamSelection 
        selectedLeagueIds={[1]}
        onContinue={mockOnContinue} 
        onBack={mockOnBack}
        onSkip={mockOnSkip}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Manchester United')).toBeInTheDocument();
    });

    const searchInput = screen.getByPlaceholderText('Search teams...');
    fireEvent.change(searchInput, { target: { value: 'NonExistentTeam' } });

    expect(screen.getByText('No teams found matching your search')).toBeInTheDocument();
  });
});
