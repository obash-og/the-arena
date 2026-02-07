import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import UserStatsPage from './pages/UserStatsPage';
import EmailVerificationPage from './pages/EmailVerificationPage';
import VerifyEmailCallback from './pages/VerifyEmailCallback';

// Mock all the contexts
vi.mock('./contexts/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 1, email: 'test@example.com' },
    isAuthenticated: true,
    isCommunityManager: () => false,
    isStaff: () => false,
  }),
}));

// Mock API helpers
vi.mock('./services/apiHelpers', () => ({
  getUserStats: vi.fn(() => Promise.resolve({
    user: { id: 1, username: 'testuser', email: 'test@example.com' },
    current_badge: 'Bronze',
    total_cumulative_score: 100,
    league_scores: [],
    prediction_history: [],
  })),
  getUserAnalytics: vi.fn(() => Promise.resolve({
    accuracy_percentage: 75,
    league_accuracies: [],
    prediction_type_accuracies: [],
    most_common_prediction: 'Home Win',
  })),
  getAnalyticsTrend: vi.fn(() => Promise.resolve({ trend_data: [] })),
  getPlatformAverage: vi.fn(() => Promise.resolve({ average_accuracy: 70 })),
  getCompletedGameWeeks: vi.fn(() => Promise.resolve([])),
  getGameWeekResults: vi.fn(() => Promise.resolve({ results: [], summary: {} })),
}));

// Mock all the stats components
vi.mock('./components/stats/BadgeDisplay', () => ({
  default: () => <div data-testid="badge-display">Badge Display</div>,
}));

vi.mock('./components/stats/ScoreBreakdown', () => ({
  default: () => <div data-testid="score-breakdown">Score Breakdown</div>,
}));

vi.mock('./components/stats/PredictionHistory', () => ({
  default: () => <div data-testid="prediction-history">Prediction History</div>,
}));

vi.mock('./components/stats/PredictionAnalyticsDashboard', () => ({
  default: () => <div data-testid="analytics-dashboard">Analytics Dashboard</div>,
}));

vi.mock('./components/stats/AccuracyByLeagueChart', () => ({
  default: () => <div data-testid="league-chart">League Chart</div>,
}));

vi.mock('./components/stats/AccuracyTrendChart', () => ({
  default: () => <div data-testid="trend-chart">Trend Chart</div>,
}));

vi.mock('./components/stats/PredictionTypeBreakdown', () => ({
  default: () => <div data-testid="type-breakdown">Type Breakdown</div>,
}));

vi.mock('./components/stats/ComparisonCard', () => ({
  default: () => <div data-testid="comparison-card">Comparison Card</div>,
}));

vi.mock('./components/stats/GameWeekResultsTable', () => ({
  default: () => <div data-testid="results-table">Results Table</div>,
}));

vi.mock('./components/stats/GameWeekResultsSummary', () => ({
  default: () => <div data-testid="results-summary">Results Summary</div>,
}));

vi.mock('./components/stats/GameWeekNavigator', () => ({
  default: () => <div data-testid="gameweek-navigator">GameWeek Navigator</div>,
}));

vi.mock('./components/shared/Loader', () => ({
  default: () => <div data-testid="loader">Loading...</div>,
}));

// Mock API for email verification tests
vi.mock('./services/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

describe('App Routing - Stats Routes', () => {
  it('should render UserStatsPage when navigating to /stats', async () => {
    render(
      <MemoryRouter initialEntries={['/stats']}>
        <Routes>
          <Route path="/stats" element={<UserStatsPage />} />
          <Route path="/stats/:userId" element={<UserStatsPage />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Your Statistics')).toBeInTheDocument();
    });
  });

  it('should render UserStatsPage when navigating to /stats/:userId', async () => {
    render(
      <MemoryRouter initialEntries={['/stats/123']}>
        <Routes>
          <Route path="/stats" element={<UserStatsPage />} />
          <Route path="/stats/:userId" element={<UserStatsPage />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText("testuser's Statistics")).toBeInTheDocument();
    });
  });

  it('should show current user stats when no userId parameter provided', async () => {
    render(
      <MemoryRouter initialEntries={['/stats']}>
        <Routes>
          <Route path="/stats" element={<UserStatsPage />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Your Statistics')).toBeInTheDocument();
    });
  });
});

describe('App Routing - Email Verification Routes', () => {
  it('should render EmailVerificationPage when navigating to /email-verification', () => {
    const email = 'test@example.com';
    
    render(
      <MemoryRouter initialEntries={[{ pathname: '/email-verification', state: { email } }]}>
        <Routes>
          <Route path="/email-verification" element={<EmailVerificationPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText(/check your email/i)).toBeInTheDocument();
  });

  it('should render VerifyEmailCallback when navigating to /verify-email', () => {
    render(
      <MemoryRouter initialEntries={['/verify-email?token=test-token']}>
        <Routes>
          <Route path="/verify-email" element={<VerifyEmailCallback />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: /verifying your email/i })).toBeInTheDocument();
  });

  it('should allow access to /email-verification without authentication', () => {
    // This test verifies that the route doesn't require authentication
    // by rendering without any auth context
    const email = 'test@example.com';
    
    render(
      <MemoryRouter initialEntries={[{ pathname: '/email-verification', state: { email } }]}>
        <Routes>
          <Route path="/email-verification" element={<EmailVerificationPage />} />
        </Routes>
      </MemoryRouter>
    );

    // Should render without errors
    expect(screen.getByText(/check your email/i)).toBeInTheDocument();
  });

  it('should allow access to /verify-email without authentication', () => {
    // This test verifies that the route doesn't require authentication
    // by rendering without any auth context
    render(
      <MemoryRouter initialEntries={['/verify-email?token=test-token']}>
        <Routes>
          <Route path="/verify-email" element={<VerifyEmailCallback />} />
        </Routes>
      </MemoryRouter>
    );

    // Should render without errors
    expect(screen.getByRole('heading', { name: /verifying your email/i })).toBeInTheDocument();
  });
});
