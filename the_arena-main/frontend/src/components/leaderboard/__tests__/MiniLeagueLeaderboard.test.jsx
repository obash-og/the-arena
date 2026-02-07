import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import MiniLeagueLeaderboard from '../MiniLeagueLeaderboard';
import { AuthProvider } from '../../../contexts/AuthContext';
import useMiniLeagues from '../../../hooks/useMiniLeagues';

// Mock the useMiniLeagues hook
vi.mock('../../../hooks/useMiniLeagues');

// Mock AuthContext
const mockUser = {
  id: 1,
  username: 'testuser',
  email: 'test@example.com',
};

const MockAuthProvider = ({ children, user = mockUser }) => {
  return (
    <AuthProvider value={{ user, isAuthenticated: !!user }}>
      {children}
    </AuthProvider>
  );
};

describe('MiniLeagueLeaderboard', () => {
  const mockLeaderboardData = [
    {
      user: { id: 1, username: 'testuser', email: 'test@example.com' },
      rank: 1,
      total_points: 150,
      correct_predictions: 10,
      total_predictions: 15,
      accuracy: 66.7,
    },
    {
      user: { id: 2, username: 'player2', email: 'player2@example.com' },
      rank: 2,
      total_points: 120,
      correct_predictions: 8,
      total_predictions: 15,
      accuracy: 53.3,
    },
    {
      user: { id: 3, username: 'player3', email: 'player3@example.com' },
      rank: 3,
      total_points: 100,
      correct_predictions: 7,
      total_predictions: 15,
      accuracy: 46.7,
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders loading state initially', () => {
    useMiniLeagues.mockReturnValue({
      fetchLeagueLeaderboard: vi.fn().mockReturnValue(
        new Promise(() => {}) // Never resolves
      ),
    });

    render(
      <MockAuthProvider>
        <MiniLeagueLeaderboard leagueId={1} />
      </MockAuthProvider>
    );

    expect(screen.getByText('Leaderboard')).toBeInTheDocument();
    // Check for loading skeleton
    expect(document.querySelector('.animate-pulse')).toBeInTheDocument();
  });

  it('renders leaderboard data successfully', async () => {
    useMiniLeagues.mockReturnValue({
      fetchLeagueLeaderboard: vi.fn().mockResolvedValue({
        success: true,
        data: mockLeaderboardData,
      }),
    });

    render(
      <MockAuthProvider>
        <MiniLeagueLeaderboard leagueId={1} autoRefresh={false} />
      </MockAuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('testuser')).toBeInTheDocument();
      expect(screen.getByText('player2')).toBeInTheDocument();
      expect(screen.getByText('player3')).toBeInTheDocument();
    });

    // Check for rank display
    expect(screen.getByText('#1')).toBeInTheDocument();
    expect(screen.getByText('#2')).toBeInTheDocument();
    expect(screen.getByText('#3')).toBeInTheDocument();

    // Check for points
    expect(screen.getByText('150')).toBeInTheDocument();
    expect(screen.getByText('120')).toBeInTheDocument();
    expect(screen.getByText('100')).toBeInTheDocument();
  });

  it('highlights current user row', async () => {
    useMiniLeagues.mockReturnValue({
      fetchLeagueLeaderboard: vi.fn().mockResolvedValue({
        success: true,
        data: mockLeaderboardData,
      }),
    });

    render(
      <MockAuthProvider user={mockUser}>
        <MiniLeagueLeaderboard leagueId={1} autoRefresh={false} />
      </MockAuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('(You)')).toBeInTheDocument();
    });
  });

  it('renders empty state when no predictions', async () => {
    useMiniLeagues.mockReturnValue({
      fetchLeagueLeaderboard: vi.fn().mockResolvedValue({
        success: true,
        data: [],
      }),
    });

    render(
      <MockAuthProvider>
        <MiniLeagueLeaderboard leagueId={1} autoRefresh={false} />
      </MockAuthProvider>
    );

    await waitFor(() => {
      expect(
        screen.getByText('No predictions yet. Be the first to make predictions!')
      ).toBeInTheDocument();
    });
  });

  it('renders error state on failure', async () => {
    const errorMessage = 'Failed to load leaderboard';
    useMiniLeagues.mockReturnValue({
      fetchLeagueLeaderboard: vi.fn().mockResolvedValue({
        success: false,
        error: errorMessage,
      }),
    });

    render(
      <MockAuthProvider>
        <MiniLeagueLeaderboard leagueId={1} autoRefresh={false} />
      </MockAuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByText(errorMessage)).toBeInTheDocument();
      expect(screen.getByText('Try again')).toBeInTheDocument();
    });
  });

  it('displays rank icons for top 3 positions', async () => {
    useMiniLeagues.mockReturnValue({
      fetchLeagueLeaderboard: vi.fn().mockResolvedValue({
        success: true,
        data: mockLeaderboardData,
      }),
    });

    render(
      <MockAuthProvider>
        <MiniLeagueLeaderboard leagueId={1} autoRefresh={false} />
      </MockAuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('🥇')).toBeInTheDocument();
      expect(screen.getByText('🥈')).toBeInTheDocument();
      expect(screen.getByText('🥉')).toBeInTheDocument();
    });
  });

  it('displays accuracy percentages', async () => {
    useMiniLeagues.mockReturnValue({
      fetchLeagueLeaderboard: vi.fn().mockResolvedValue({
        success: true,
        data: mockLeaderboardData,
      }),
    });

    render(
      <MockAuthProvider>
        <MiniLeagueLeaderboard leagueId={1} autoRefresh={false} />
      </MockAuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('66.7%')).toBeInTheDocument();
      expect(screen.getByText('53.3%')).toBeInTheDocument();
      expect(screen.getByText('46.7%')).toBeInTheDocument();
    });
  });

  it('displays prediction counts', async () => {
    useMiniLeagues.mockReturnValue({
      fetchLeagueLeaderboard: vi.fn().mockResolvedValue({
        success: true,
        data: mockLeaderboardData,
      }),
    });

    render(
      <MockAuthProvider>
        <MiniLeagueLeaderboard leagueId={1} autoRefresh={false} />
      </MockAuthProvider>
    );

    await waitFor(() => {
      // All players have 15 total predictions
      const predictionTexts = screen.getAllByText(/10\/15|8\/15|7\/15/);
      expect(predictionTexts.length).toBeGreaterThan(0);
    });
  });
});
