import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import LeagueStatsPanel from '../LeagueStatsPanel';
import useMiniLeagues from '../../../hooks/useMiniLeagues';

// Mock the useMiniLeagues hook
vi.mock('../../../hooks/useMiniLeagues');

describe('LeagueStatsPanel', () => {
  const mockStatsData = {
    total_members: 12,
    total_predictions: 180,
    average_accuracy: 65.5,
    most_active_user: {
      id: 1,
      username: 'activeuser',
      email: 'active@example.com',
    },
    created_at: '2024-01-15T10:30:00Z',
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders loading state initially', () => {
    useMiniLeagues.mockReturnValue({
      fetchLeagueStats: vi.fn().mockReturnValue(
        new Promise(() => {}) // Never resolves
      ),
    });

    render(<LeagueStatsPanel leagueId={1} />);

    expect(screen.getByText('League Statistics')).toBeInTheDocument();
    // Check for loading skeleton
    expect(document.querySelector('.animate-pulse')).toBeInTheDocument();
  });

  it('renders statistics data successfully', async () => {
    useMiniLeagues.mockReturnValue({
      fetchLeagueStats: vi.fn().mockResolvedValue({
        success: true,
        data: mockStatsData,
      }),
    });

    render(<LeagueStatsPanel leagueId={1} />);

    await waitFor(() => {
      // Check total members
      expect(screen.getByText('12')).toBeInTheDocument();
      expect(screen.getByText('Total Members')).toBeInTheDocument();

      // Check total predictions
      expect(screen.getByText('180')).toBeInTheDocument();
      expect(screen.getByText('Total Predictions')).toBeInTheDocument();

      // Check average accuracy
      expect(screen.getByText('65.5%')).toBeInTheDocument();
      expect(screen.getByText('Avg Accuracy')).toBeInTheDocument();

      // Check most active user
      expect(screen.getByText('activeuser')).toBeInTheDocument();
      expect(screen.getByText('Most Active')).toBeInTheDocument();

      // Check creation date
      expect(screen.getByText(/January 15, 2024/)).toBeInTheDocument();
    });
  });

  it('renders error state on failure', async () => {
    const errorMessage = 'Failed to load league statistics';
    useMiniLeagues.mockReturnValue({
      fetchLeagueStats: vi.fn().mockResolvedValue({
        success: false,
        error: errorMessage,
      }),
    });

    render(<LeagueStatsPanel leagueId={1} />);

    await waitFor(() => {
      expect(screen.getByText(errorMessage)).toBeInTheDocument();
    });
  });

  it('displays N/A when most active user is not available', async () => {
    const statsWithoutActiveUser = {
      ...mockStatsData,
      most_active_user: null,
    };

    useMiniLeagues.mockReturnValue({
      fetchLeagueStats: vi.fn().mockResolvedValue({
        success: true,
        data: statsWithoutActiveUser,
      }),
    });

    render(<LeagueStatsPanel leagueId={1} />);

    await waitFor(() => {
      expect(screen.getByText('N/A')).toBeInTheDocument();
    });
  });

  it('displays email when username is not available', async () => {
    const statsWithEmailOnly = {
      ...mockStatsData,
      most_active_user: {
        id: 1,
        email: 'active@example.com',
      },
    };

    useMiniLeagues.mockReturnValue({
      fetchLeagueStats: vi.fn().mockResolvedValue({
        success: true,
        data: statsWithEmailOnly,
      }),
    });

    render(<LeagueStatsPanel leagueId={1} />);

    await waitFor(() => {
      expect(screen.getByText('active@example.com')).toBeInTheDocument();
    });
  });

  it('renders all stat icons', async () => {
    useMiniLeagues.mockReturnValue({
      fetchLeagueStats: vi.fn().mockResolvedValue({
        success: true,
        data: mockStatsData,
      }),
    });

    const { container } = render(<LeagueStatsPanel leagueId={1} />);

    await waitFor(() => {
      // Check that SVG icons are rendered (4 stat cards + 1 calendar icon)
      const svgs = container.querySelectorAll('svg');
      expect(svgs.length).toBeGreaterThanOrEqual(5);
    });
  });

  it('formats accuracy to one decimal place', async () => {
    const statsWithPreciseAccuracy = {
      ...mockStatsData,
      average_accuracy: 67.89123,
    };

    useMiniLeagues.mockReturnValue({
      fetchLeagueStats: vi.fn().mockResolvedValue({
        success: true,
        data: statsWithPreciseAccuracy,
      }),
    });

    render(<LeagueStatsPanel leagueId={1} />);

    await waitFor(() => {
      expect(screen.getByText('67.9%')).toBeInTheDocument();
    });
  });
});
