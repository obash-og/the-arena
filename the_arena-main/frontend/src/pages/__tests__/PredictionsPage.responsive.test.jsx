import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import PredictionsPage from '../PredictionsPage';
import * as apiHelpers from '../../services/apiHelpers';

// Mock the hooks and services
vi.mock('../../hooks/usePredictions', () => ({
  default: () => ({
    predictions: {},
    hasSubmitted: false,
    isSubmitting: false,
    error: null,
    updatePrediction: vi.fn(),
    submitPredictions: vi.fn(),
    updateSubmittedPredictions: vi.fn(),
    getPredictionStats: () => ({
      totalGames: 15,
      predictedGames: 0,
      remainingGames: 15,
      completionPercentage: 0,
      isComplete: false,
    }),
  }),
}));

vi.mock('../../services/apiHelpers', () => ({
  getCurrentGameWeek: vi.fn(),
  getGameWeekGames: vi.fn(),
}));

// Mock useResponsive hook
const mockUseResponsive = vi.fn();
vi.mock('../../hooks/useResponsive', () => ({
  default: () => mockUseResponsive(),
}));

const mockGameWeek = {
  id: 1,
  week_number: 10,
  season: '2024/25',
  prediction_deadline: new Date(Date.now() + 86400000).toISOString(), // Tomorrow
  is_published: true,
};

const mockGames = [
  {
    id: 1,
    home_team: 'Arsenal',
    away_team: 'Chelsea',
    kickoff_time: new Date(Date.now() + 86400000).toISOString(),
    league: { code: 'EPL', name: 'Premier League' },
    venue: 'Emirates Stadium',
    is_completed: false,
  },
  {
    id: 2,
    home_team: 'Liverpool',
    away_team: 'Manchester United',
    kickoff_time: new Date(Date.now() + 86400000).toISOString(),
    league: { code: 'EPL', name: 'Premier League' },
    venue: 'Anfield',
    is_completed: false,
  },
];

describe('PredictionsPage - Responsive Behavior', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiHelpers.getCurrentGameWeek.mockResolvedValue(mockGameWeek);
    apiHelpers.getGameWeekGames.mockResolvedValue(mockGames);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('Desktop Layout', () => {
    beforeEach(() => {
      mockUseResponsive.mockReturnValue({
        isMobile: false,
        isTablet: false,
        isDesktop: true,
        width: 1920,
        height: 1080,
      });
    });

    it('should render desktop components when screen is desktop size', async () => {
      render(
        <BrowserRouter>
          <PredictionsPage />
        </BrowserRouter>
      );

      await waitFor(() => {
        expect(screen.getByText(/Game Week 10/i)).toBeInTheDocument();
      });

      // Desktop components should be present
      // GameWeekHeader is rendered
      expect(screen.getByText('2024/25 Season')).toBeInTheDocument();

      // Desktop GamesList should be rendered (not mobile cards)
      // Check for desktop-specific elements
      const desktopContainer = screen.getByText(/Game Week 10/i).closest('div');
      expect(desktopContainer).toHaveClass('max-w-7xl');
    });

    it('should not render mobile-specific components on desktop', async () => {
      render(
        <BrowserRouter>
          <PredictionsPage />
        </BrowserRouter>
      );

      await waitFor(() => {
        expect(screen.getByText(/Game Week 10/i)).toBeInTheDocument();
      });

      // Mobile progress bar should not be present
      expect(screen.queryByText(/Predictions/i)).not.toBeInTheDocument();
      
      // Mobile deadline timer should not have mobile-specific styling
      const container = screen.getByText(/Game Week 10/i).closest('div');
      expect(container).not.toHaveClass('pt-32'); // Mobile padding
    });
  });

  describe('Mobile Layout', () => {
    beforeEach(() => {
      mockUseResponsive.mockReturnValue({
        isMobile: true,
        isTablet: false,
        isDesktop: false,
        width: 375,
        height: 667,
      });
    });

    it('should render mobile components when screen is mobile size', async () => {
      render(
        <BrowserRouter>
          <PredictionsPage />
        </BrowserRouter>
      );

      await waitFor(() => {
        expect(screen.getByText(/Game Week 10/i)).toBeInTheDocument();
      });

      // Mobile-specific layout should be present
      const mobileContainer = screen.getByText(/Game Week 10/i).closest('div');
      expect(mobileContainer?.parentElement).toHaveClass('min-h-screen');
    });

    it('should render MobileProgressBar on mobile', async () => {
      render(
        <BrowserRouter>
          <PredictionsPage />
        </BrowserRouter>
      );

      await waitFor(() => {
        expect(screen.getByText(/Game Week 10/i)).toBeInTheDocument();
      });

      // Progress bar should show predictions count
      expect(screen.getByText(/0\/15/i)).toBeInTheDocument();
    });

    it('should render MobileDeadlineTimer on mobile when deadline not passed', async () => {
      render(
        <BrowserRouter>
          <PredictionsPage />
        </BrowserRouter>
      );

      await waitFor(() => {
        expect(screen.getByText(/Game Week 10/i)).toBeInTheDocument();
      });

      // Deadline timer should be present
      // Look for time-related text
      const timerElements = screen.getAllByRole('generic');
      const hasTimer = timerElements.some(el => 
        el.textContent.includes('remaining') || 
        el.textContent.includes('Time')
      );
      expect(hasTimer).toBe(true);
    });

    it('should render MobileSubmitButton on mobile', async () => {
      render(
        <BrowserRouter>
          <PredictionsPage />
        </BrowserRouter>
      );

      await waitFor(() => {
        expect(screen.getByText(/Game Week 10/i)).toBeInTheDocument();
      });

      // Mobile submit button should be present
      expect(screen.getByText(/Complete All Predictions/i)).toBeInTheDocument();
    });

    it('should render mobile game cards instead of desktop game list', async () => {
      render(
        <BrowserRouter>
          <PredictionsPage />
        </BrowserRouter>
      );

      await waitFor(() => {
        expect(screen.getByText(/Arsenal/i)).toBeInTheDocument();
      });

      // Check for mobile-specific game card elements
      expect(screen.getByText('Arsenal')).toBeInTheDocument();
      expect(screen.getByText('Chelsea')).toBeInTheDocument();
      expect(screen.getByText('Liverpool')).toBeInTheDocument();
      expect(screen.getByText('Manchester United')).toBeInTheDocument();
    });

    it('should show deadline passed message on mobile when deadline has passed', async () => {
      const pastGameWeek = {
        ...mockGameWeek,
        prediction_deadline: new Date(Date.now() - 86400000).toISOString(), // Yesterday
      };
      apiHelpers.getCurrentGameWeek.mockResolvedValue(pastGameWeek);

      render(
        <BrowserRouter>
          <PredictionsPage />
        </BrowserRouter>
      );

      await waitFor(() => {
        expect(screen.getByText(/Predictions Closed/i)).toBeInTheDocument();
      });

      expect(screen.getByText(/The deadline has passed/i)).toBeInTheDocument();
    });

    it('should not render MobileSubmitButton when deadline has passed', async () => {
      const pastGameWeek = {
        ...mockGameWeek,
        prediction_deadline: new Date(Date.now() - 86400000).toISOString(),
      };
      apiHelpers.getCurrentGameWeek.mockResolvedValue(pastGameWeek);

      render(
        <BrowserRouter>
          <PredictionsPage />
        </BrowserRouter>
      );

      await waitFor(() => {
        expect(screen.getByText(/Predictions Closed/i)).toBeInTheDocument();
      });

      // Submit button should not be present
      expect(screen.queryByText(/Submit Predictions/i)).not.toBeInTheDocument();
    });
  });

  describe('Responsive Switching', () => {
    it('should switch from desktop to mobile layout when screen size changes', async () => {
      // Start with desktop
      mockUseResponsive.mockReturnValue({
        isMobile: false,
        isTablet: false,
        isDesktop: true,
        width: 1920,
        height: 1080,
      });

      const { rerender } = render(
        <BrowserRouter>
          <PredictionsPage />
        </BrowserRouter>
      );

      await waitFor(() => {
        expect(screen.getByText(/Game Week 10/i)).toBeInTheDocument();
      });

      // Verify desktop layout
      const desktopContainer = screen.getByText(/Game Week 10/i).closest('div');
      expect(desktopContainer).toHaveClass('max-w-7xl');

      // Switch to mobile
      mockUseResponsive.mockReturnValue({
        isMobile: true,
        isTablet: false,
        isDesktop: false,
        width: 375,
        height: 667,
      });

      rerender(
        <BrowserRouter>
          <PredictionsPage />
        </BrowserRouter>
      );

      await waitFor(() => {
        expect(screen.getByText(/Game Week 10/i)).toBeInTheDocument();
      });

      // Verify mobile layout
      const mobileContainer = screen.getByText(/Game Week 10/i).closest('div');
      expect(mobileContainer?.parentElement).toHaveClass('min-h-screen');
    });
  });

  describe('Loading and Error States', () => {
    it('should show loader on both mobile and desktop', async () => {
      apiHelpers.getCurrentGameWeek.mockImplementation(
        () => new Promise(resolve => setTimeout(() => resolve(mockGameWeek), 100))
      );

      render(
        <BrowserRouter>
          <PredictionsPage />
        </BrowserRouter>
      );

      // Loader should be visible initially
      expect(screen.getByRole('status')).toBeInTheDocument();

      await waitFor(() => {
        expect(screen.getByText(/Game Week 10/i)).toBeInTheDocument();
      });
    });

    it('should show error message on both mobile and desktop', async () => {
      apiHelpers.getCurrentGameWeek.mockRejectedValue(
        new Error('Failed to load game week')
      );

      render(
        <BrowserRouter>
          <PredictionsPage />
        </BrowserRouter>
      );

      await waitFor(() => {
        expect(screen.getByText(/Failed to load game week/i)).toBeInTheDocument();
      });

      expect(screen.getByText(/Try Again/i)).toBeInTheDocument();
    });
  });
});
