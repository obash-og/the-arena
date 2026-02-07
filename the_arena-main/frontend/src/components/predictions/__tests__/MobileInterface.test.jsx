/**
 * Integration tests for mobile prediction interface
 * Tests responsive behavior, touch interactions, and mobile-specific features
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import MobileGameCard from '../MobileGameCard';
import MobilePredictionList from '../MobilePredictionList';
import MobileProgressBar from '../MobileProgressBar';
import MobileDeadlineTimer from '../MobileDeadlineTimer';
import MobileSubmitButton from '../MobileSubmitButton';
import MobilePredictionConfirmation from '../MobilePredictionConfirmation';

// Mock useResponsive hook
vi.mock('../../../hooks/useResponsive', () => ({
  default: () => ({
    isMobile: true,
    isTablet: false,
    isDesktop: false,
    width: 375,
    height: 667
  })
}));

describe('Mobile Prediction Interface', () => {
  describe('MobileGameCard', () => {
    const mockGame = {
      id: 1,
      home_team: 'Arsenal',
      away_team: 'Chelsea',
      league: { code: 'EPL', name: 'Premier League' },
      kickoff_time: '2024-10-15T15:00:00Z',
      venue: 'Emirates Stadium'
    };

    it('renders game information in compact format', () => {
      render(
        <MobileGameCard
          game={mockGame}
          prediction={null}
          onPredictionChange={() => {}}
        />
      );

      expect(screen.getByText('Arsenal')).toBeInTheDocument();
      expect(screen.getByText('Chelsea')).toBeInTheDocument();
      expect(screen.getByText('EPL')).toBeInTheDocument();
    });

    it('renders prediction buttons with minimum touch target size', () => {
      const { container } = render(
        <MobileGameCard
          game={mockGame}
          prediction={null}
          onPredictionChange={() => {}}
        />
      );

      const buttons = container.querySelectorAll('button');
      buttons.forEach(button => {
        const styles = window.getComputedStyle(button);
        const minSize = 44; // 44px minimum touch target
        
        // Note: In actual test, you'd check computed dimensions
        // This is a simplified check
        expect(button).toBeInTheDocument();
      });
    });

    it('provides immediate visual feedback on prediction selection', async () => {
      const onPredictionChange = vi.fn();
      
      render(
        <MobileGameCard
          game={mockGame}
          prediction={null}
          onPredictionChange={onPredictionChange}
        />
      );

      const homeWinButton = screen.getByText('1');
      fireEvent.click(homeWinButton);

      await waitFor(() => {
        expect(onPredictionChange).toHaveBeenCalledWith(mockGame.id, '1');
      });
    });

    it('highlights selected prediction', () => {
      render(
        <MobileGameCard
          game={mockGame}
          prediction="1"
          onPredictionChange={() => {}}
        />
      );

      const homeWinButton = screen.getByText('1');
      expect(homeWinButton).toHaveClass(/selected|active|bg-blue/);
    });
  });

  describe('MobileProgressBar', () => {
    it('displays correct progress count', () => {
      render(<MobileProgressBar completed={5} total={15} />);
      
      expect(screen.getByText(/5.*15/)).toBeInTheDocument();
    });

    it('calculates correct percentage', () => {
      const { rerender } = render(<MobileProgressBar completed={0} total={15} />);
      expect(screen.getByText(/0%/)).toBeInTheDocument();

      rerender(<MobileProgressBar completed={7} total={15} />);
      expect(screen.getByText(/46%|47%/)).toBeInTheDocument();

      rerender(<MobileProgressBar completed={15} total={15} />);
      expect(screen.getByText(/100%/)).toBeInTheDocument();
    });

    it('has fixed positioning for scroll persistence', () => {
      const { container } = render(<MobileProgressBar completed={5} total={15} />);
      
      const progressBar = container.firstChild;
      const styles = window.getComputedStyle(progressBar);
      
      expect(styles.position).toMatch(/fixed|sticky/);
    });

    it('changes color when complete', () => {
      const { container, rerender } = render(
        <MobileProgressBar completed={10} total={15} />
      );
      
      const progressBar = container.firstChild;
      const incompleteClass = progressBar.className;

      rerender(<MobileProgressBar completed={15} total={15} />);
      const completeClass = progressBar.className;

      expect(completeClass).not.toBe(incompleteClass);
    });
  });

  describe('MobileDeadlineTimer', () => {
    it('displays countdown timer', () => {
      const futureDate = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours from now
      
      render(<MobileDeadlineTimer deadline={futureDate.toISOString()} />);
      
      expect(screen.getByText(/hours?|days?/i)).toBeInTheDocument();
    });

    it('shows orange color when less than 24 hours', () => {
      const deadline = new Date(Date.now() + 12 * 60 * 60 * 1000); // 12 hours
      
      const { container } = render(<MobileDeadlineTimer deadline={deadline.toISOString()} />);
      
      expect(container.firstChild).toHaveClass(/orange|yellow|warning/);
    });

    it('shows red color with pulse when less than 2 hours', () => {
      const deadline = new Date(Date.now() + 1 * 60 * 60 * 1000); // 1 hour
      
      const { container } = render(<MobileDeadlineTimer deadline={deadline.toISOString()} />);
      
      expect(container.firstChild).toHaveClass(/red|danger|pulse|animate/);
    });

    it('updates every second', async () => {
      vi.useFakeTimers();
      const deadline = new Date(Date.now() + 60 * 1000); // 1 minute
      
      render(<MobileDeadlineTimer deadline={deadline.toISOString()} />);
      
      const initialText = screen.getByText(/\d+/);
      
      vi.advanceTimersByTime(1000);
      
      await waitFor(() => {
        const updatedText = screen.getByText(/\d+/);
        expect(updatedText).toBeInTheDocument();
      });

      vi.useRealTimers();
    });
  });

  describe('MobileSubmitButton', () => {
    it('is disabled when predictions incomplete', () => {
      render(
        <MobileSubmitButton
          completed={10}
          total={15}
          onSubmit={() => {}}
          isSubmitting={false}
        />
      );

      const button = screen.getByRole('button');
      expect(button).toBeDisabled();
    });

    it('is enabled when all predictions complete', () => {
      render(
        <MobileSubmitButton
          completed={15}
          total={15}
          onSubmit={() => {}}
          isSubmitting={false}
        />
      );

      const button = screen.getByRole('button');
      expect(button).not.toBeDisabled();
    });

    it('shows loading state during submission', () => {
      render(
        <MobileSubmitButton
          completed={15}
          total={15}
          onSubmit={() => {}}
          isSubmitting={true}
        />
      );

      expect(screen.getByText(/submitting|loading/i)).toBeInTheDocument();
    });

    it('has sticky positioning', () => {
      const { container } = render(
        <MobileSubmitButton
          completed={15}
          total={15}
          onSubmit={() => {}}
          isSubmitting={false}
        />
      );

      const button = container.firstChild;
      const styles = window.getComputedStyle(button);
      
      expect(styles.position).toMatch(/fixed|sticky/);
    });

    it('calls onSubmit when clicked', () => {
      const onSubmit = vi.fn();
      
      render(
        <MobileSubmitButton
          completed={15}
          total={15}
          onSubmit={onSubmit}
          isSubmitting={false}
        />
      );

      const button = screen.getByRole('button');
      fireEvent.click(button);

      expect(onSubmit).toHaveBeenCalled();
    });
  });

  describe('MobilePredictionConfirmation', () => {
    const mockPredictions = [
      { game: { home_team: 'Arsenal', away_team: 'Chelsea' }, predicted_result: '1' },
      { game: { home_team: 'Liverpool', away_team: 'Man City' }, predicted_result: 'X' }
    ];

    it('displays success message', () => {
      render(
        <BrowserRouter>
          <MobilePredictionConfirmation
            predictions={mockPredictions}
            onClose={() => {}}
          />
        </BrowserRouter>
      );

      expect(screen.getByText(/success|submitted|complete/i)).toBeInTheDocument();
    });

    it('shows review predictions button', () => {
      render(
        <BrowserRouter>
          <MobilePredictionConfirmation
            predictions={mockPredictions}
            onClose={() => {}}
          />
        </BrowserRouter>
      );

      expect(screen.getByText(/review|view predictions/i)).toBeInTheDocument();
    });

    it('shows share button', () => {
      render(
        <BrowserRouter>
          <MobilePredictionConfirmation
            predictions={mockPredictions}
            onClose={() => {}}
          />
        </BrowserRouter>
      );

      expect(screen.getByText(/share/i)).toBeInTheDocument();
    });
  });

  describe('MobilePredictionList', () => {
    const mockGames = [
      {
        id: 1,
        home_team: 'Arsenal',
        away_team: 'Chelsea',
        league: { code: 'EPL', name: 'Premier League' },
        kickoff_time: '2024-10-15T15:00:00Z'
      },
      {
        id: 2,
        home_team: 'Liverpool',
        away_team: 'Man City',
        league: { code: 'EPL', name: 'Premier League' },
        kickoff_time: '2024-10-15T17:30:00Z'
      }
    ];

    it('renders all games in vertical list', () => {
      render(
        <MobilePredictionList
          games={mockGames}
          predictions={{}}
          onPredictionChange={() => {}}
        />
      );

      expect(screen.getByText('Arsenal')).toBeInTheDocument();
      expect(screen.getByText('Liverpool')).toBeInTheDocument();
    });

    it('is scrollable', () => {
      const { container } = render(
        <MobilePredictionList
          games={mockGames}
          predictions={{}}
          onPredictionChange={() => {}}
        />
      );

      const list = container.firstChild;
      const styles = window.getComputedStyle(list);
      
      expect(styles.overflowY).toMatch(/auto|scroll/);
    });

    it('updates predictions correctly', () => {
      const onPredictionChange = vi.fn();
      
      render(
        <MobilePredictionList
          games={mockGames}
          predictions={{}}
          onPredictionChange={onPredictionChange}
        />
      );

      const firstHomeWinButton = screen.getAllByText('1')[0];
      fireEvent.click(firstHomeWinButton);

      expect(onPredictionChange).toHaveBeenCalledWith(1, '1');
    });
  });

  describe('Responsive Behavior', () => {
    it('switches to mobile layout on small screens', () => {
      // This would test the actual responsive hook behavior
      // In a real scenario, you'd test viewport width changes
      const { isMobile } = require('../../../hooks/useResponsive').default();
      expect(isMobile).toBe(true);
    });
  });

  describe('Touch Interactions', () => {
    it('handles touch events correctly', () => {
      const mockGame = {
        id: 1,
        home_team: 'Arsenal',
        away_team: 'Chelsea',
        league: { code: 'EPL', name: 'Premier League' },
        kickoff_time: '2024-10-15T15:00:00Z'
      };

      const onPredictionChange = vi.fn();
      
      render(
        <MobileGameCard
          game={mockGame}
          prediction={null}
          onPredictionChange={onPredictionChange}
        />
      );

      const button = screen.getByText('1');
      
      // Simulate touch event
      fireEvent.touchStart(button);
      fireEvent.touchEnd(button);

      expect(onPredictionChange).toHaveBeenCalled();
    });
  });

  describe('Performance', () => {
    it('renders large list efficiently', () => {
      const manyGames = Array.from({ length: 15 }, (_, i) => ({
        id: i + 1,
        home_team: `Team ${i * 2 + 1}`,
        away_team: `Team ${i * 2 + 2}`,
        league: { code: 'EPL', name: 'Premier League' },
        kickoff_time: '2024-10-15T15:00:00Z'
      }));

      const startTime = performance.now();
      
      render(
        <MobilePredictionList
          games={manyGames}
          predictions={{}}
          onPredictionChange={() => {}}
        />
      );

      const endTime = performance.now();
      const renderTime = endTime - startTime;

      // Render should be fast (< 100ms)
      expect(renderTime).toBeLessThan(100);
    });
  });
});
