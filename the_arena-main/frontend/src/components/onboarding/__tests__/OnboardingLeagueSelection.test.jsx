import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import OnboardingLeagueSelection from '../OnboardingLeagueSelection';
import useOnboarding from '../../../hooks/useOnboarding';
import { getAllLeagues } from '../../../services/managementApi';

// Mock the dependencies
vi.mock('../../../hooks/useOnboarding');
vi.mock('../../../services/managementApi');

describe('OnboardingLeagueSelection', () => {
  const mockOnContinue = vi.fn();
  const mockOnBack = vi.fn();
  const mockSetFavoriteLeagues = vi.fn();

  const mockLeagues = [
    { id: 1, code: 'EPL', name: 'English Premier League', logo: null },
    { id: 2, code: 'LAL', name: 'La Liga', logo: null },
    { id: 3, code: 'SA', name: 'Serie A', logo: null },
    { id: 4, code: 'BL', name: 'Bundesliga', logo: null },
    { id: 5, code: 'L1', name: 'Ligue 1', logo: null },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    
    // Default mock implementations
    useOnboarding.mockReturnValue({
      setFavoriteLeagues: mockSetFavoriteLeagues,
      loading: false,
    });

    getAllLeagues.mockResolvedValue(mockLeagues);
  });

  it('renders heading and description', async () => {
    render(
      <OnboardingLeagueSelection 
        onContinue={mockOnContinue} 
        onBack={mockOnBack} 
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Choose Your Favorite Leagues')).toBeInTheDocument();
    });
  });

  it('fetches and displays all leagues', async () => {
    render(
      <OnboardingLeagueSelection 
        onContinue={mockOnContinue} 
        onBack={mockOnBack} 
      />
    );

    await waitFor(() => {
      expect(getAllLeagues).toHaveBeenCalled();
      expect(screen.getByText('English Premier League')).toBeInTheDocument();
      expect(screen.getByText('La Liga')).toBeInTheDocument();
      expect(screen.getByText('Serie A')).toBeInTheDocument();
      expect(screen.getByText('Bundesliga')).toBeInTheDocument();
      expect(screen.getByText('Ligue 1')).toBeInTheDocument();
    });
  });

  it('allows selecting multiple leagues', async () => {
    render(
      <OnboardingLeagueSelection 
        onContinue={mockOnContinue} 
        onBack={mockOnBack} 
      />
    );

    await waitFor(() => {
      expect(screen.getByText('English Premier League')).toBeInTheDocument();
    });

    const eplButton = screen.getByLabelText('Select English Premier League');
    const laLigaButton = screen.getByLabelText('Select La Liga');

    fireEvent.click(eplButton);
    fireEvent.click(laLigaButton);

    expect(screen.getByText('2 leagues selected')).toBeInTheDocument();
  });

  it('allows deselecting leagues', async () => {
    render(
      <OnboardingLeagueSelection 
        onContinue={mockOnContinue} 
        onBack={mockOnBack} 
      />
    );

    await waitFor(() => {
      expect(screen.getByText('English Premier League')).toBeInTheDocument();
    });

    const eplButton = screen.getByLabelText('Select English Premier League');

    // Select
    fireEvent.click(eplButton);
    expect(screen.getByText('1 league selected')).toBeInTheDocument();

    // Deselect
    const deselectButton = screen.getByLabelText('Deselect English Premier League');
    fireEvent.click(deselectButton);
    expect(screen.getByText('No leagues selected')).toBeInTheDocument();
  });

  it('shows confirmation dialog when continuing without selection', async () => {
    render(
      <OnboardingLeagueSelection 
        onContinue={mockOnContinue} 
        onBack={mockOnBack} 
      />
    );

    await waitFor(() => {
      expect(screen.getByText('English Premier League')).toBeInTheDocument();
    });

    const continueButton = screen.getByLabelText('Continue to next step');
    fireEvent.click(continueButton);

    expect(screen.getByText('No Leagues Selected')).toBeInTheDocument();
    expect(screen.getByText(/You haven't selected any leagues/i)).toBeInTheDocument();
  });

  it('calls setFavoriteLeagues and onContinue when continuing with selection', async () => {
    mockSetFavoriteLeagues.mockResolvedValue({ success: true });

    render(
      <OnboardingLeagueSelection 
        onContinue={mockOnContinue} 
        onBack={mockOnBack} 
      />
    );

    await waitFor(() => {
      expect(screen.getByText('English Premier League')).toBeInTheDocument();
    });

    const eplButton = screen.getByLabelText('Select English Premier League');
    fireEvent.click(eplButton);

    const continueButton = screen.getByLabelText('Continue to next step');
    fireEvent.click(continueButton);

    await waitFor(() => {
      expect(mockSetFavoriteLeagues).toHaveBeenCalledWith([1]);
      expect(mockOnContinue).toHaveBeenCalledWith([1]);
    });
  });

  it('calls onBack when back button is clicked', async () => {
    render(
      <OnboardingLeagueSelection 
        onContinue={mockOnContinue} 
        onBack={mockOnBack} 
      />
    );

    await waitFor(() => {
      expect(screen.getByText('English Premier League')).toBeInTheDocument();
    });

    const backButton = screen.getByLabelText('Go back to previous step');
    fireEvent.click(backButton);

    expect(mockOnBack).toHaveBeenCalledTimes(1);
  });

  it('uses initial selected leagues if provided', async () => {
    render(
      <OnboardingLeagueSelection 
        initialSelectedLeagues={[1, 2]}
        onContinue={mockOnContinue} 
        onBack={mockOnBack} 
      />
    );

    await waitFor(() => {
      expect(screen.getByText('2 leagues selected')).toBeInTheDocument();
    });
  });
});
