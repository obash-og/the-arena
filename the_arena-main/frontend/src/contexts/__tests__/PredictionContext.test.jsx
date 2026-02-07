import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { PredictionProvider, usePredictionContext } from '../PredictionContext';
import * as apiHelpers from '../../services/apiHelpers';

// Mock API helpers
vi.mock('../../services/apiHelpers', () => ({
  getUserPredictions: vi.fn(),
  submitPredictions: vi.fn(),
}));

// Mock localStorage
const localStorageMock = (() => {
  let store = {};
  return {
    getItem: vi.fn((key) => store[key] || null),
    setItem: vi.fn((key, value) => {
      store[key] = value.toString();
    }),
    removeItem: vi.fn((key) => {
      delete store[key];
    }),
    clear: vi.fn(() => {
      store = {};
    }),
  };
})();

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
});

describe('PredictionContext', () => {
  const wrapper = ({ children }) => (
    <PredictionProvider>{children}</PredictionProvider>
  );

  beforeEach(() => {
    vi.clearAllMocks();
    localStorageMock.clear();
    // Reset the mock implementations
    localStorageMock.getItem.mockImplementation((key) => {
      const store = {};
      return store[key] || null;
    });
  });

  afterEach(() => {
    vi.clearAllTimers();
  });

  describe('Initialization', () => {
    it('should initialize with empty state', () => {
      const { result } = renderHook(() => usePredictionContext(), { wrapper });

      expect(result.current.gameWeekId).toBeNull();
      expect(result.current.predictions).toEqual({});
      expect(result.current.hasSubmitted).toBe(false);
      expect(result.current.isSubmitting).toBe(false);
      expect(result.current.isLoading).toBe(false);
      expect(result.current.error).toBeNull();
    });

    it('should load submitted predictions from server', async () => {
      const mockPredictions = [
        { game_id: 1, predicted_result: '1' },
        { game_id: 2, predicted_result: 'X' },
      ];

      apiHelpers.getUserPredictions.mockResolvedValue({
        predictions: mockPredictions,
      });

      const { result } = renderHook(() => usePredictionContext(), { wrapper });

      await act(async () => {
        await result.current.initializeGameWeek(1);
      });

      await waitFor(() => {
        expect(result.current.predictions).toEqual({
          1: '1',
          2: 'X',
        });
        expect(result.current.hasSubmitted).toBe(true);
        expect(result.current.isLoading).toBe(false);
      });
    });

    it('should load draft from local storage when no submitted predictions', async () => {
      apiHelpers.getUserPredictions.mockResolvedValue({
        predictions: [],
      });

      const draftData = {
        predictions: { 1: '1', 2: 'X' },
        timestamp: new Date().toISOString(),
        gameWeekId: 1,
      };

      localStorageMock.getItem.mockReturnValue(JSON.stringify(draftData));

      const { result } = renderHook(() => usePredictionContext(), { wrapper });

      await act(async () => {
        await result.current.initializeGameWeek(1);
      });

      await waitFor(() => {
        expect(result.current.predictions).toEqual({
          1: '1',
          2: 'X',
        });
        expect(result.current.hasSubmitted).toBe(false);
      });
    });

    it('should handle API errors gracefully', async () => {
      apiHelpers.getUserPredictions.mockRejectedValue(
        new Error('Network error')
      );

      // Don't mock localStorage to return anything
      localStorageMock.getItem.mockReturnValue(null);

      const { result } = renderHook(() => usePredictionContext(), { wrapper });

      await act(async () => {
        await result.current.initializeGameWeek(1);
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
        expect(result.current.predictions).toEqual({});
      });
    });
  });

  describe('Update Prediction', () => {
    it('should update a prediction optimistically', async () => {
      apiHelpers.getUserPredictions.mockResolvedValue({ predictions: [] });

      const { result } = renderHook(() => usePredictionContext(), { wrapper });

      await act(async () => {
        await result.current.initializeGameWeek(1);
      });

      act(() => {
        result.current.updatePrediction(1, '1');
      });

      expect(result.current.predictions).toEqual({ 1: '1' });
      expect(result.current.hasOptimisticUpdate(1)).toBe(true);
    });

    it('should deselect prediction when clicking same option', async () => {
      apiHelpers.getUserPredictions.mockResolvedValue({ predictions: [] });

      const { result } = renderHook(() => usePredictionContext(), { wrapper });

      await act(async () => {
        await result.current.initializeGameWeek(1);
      });

      act(() => {
        result.current.updatePrediction(1, '1');
      });

      expect(result.current.predictions).toEqual({ 1: '1' });

      act(() => {
        result.current.updatePrediction(1, '1');
      });

      expect(result.current.predictions).toEqual({});
    });

    it('should save draft to local storage after debounce', async () => {
      vi.useFakeTimers();
      apiHelpers.getUserPredictions.mockResolvedValue({ predictions: [] });

      const { result } = renderHook(() => usePredictionContext(), { wrapper });

      await act(async () => {
        await result.current.initializeGameWeek(1);
      });

      act(() => {
        result.current.updatePrediction(1, '1');
      });

      // Fast-forward time to trigger debounce
      await act(async () => {
        vi.advanceTimersByTime(600);
        await Promise.resolve();
      });

      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        'predictions_draft_gw_1',
        expect.stringContaining('"1":"1"')
      );

      vi.useRealTimers();
    });

    it('should not save to local storage if already submitted', async () => {
      apiHelpers.getUserPredictions.mockResolvedValue({
        predictions: [{ game_id: 1, predicted_result: '1' }],
      });

      const { result } = renderHook(() => usePredictionContext(), { wrapper });

      await act(async () => {
        await result.current.initializeGameWeek(1);
      });

      await waitFor(() => {
        expect(result.current.hasSubmitted).toBe(true);
      });

      localStorageMock.setItem.mockClear();

      vi.useFakeTimers();

      act(() => {
        result.current.updatePrediction(2, 'X');
      });

      // Fast-forward time to ensure debounce would have triggered
      await act(async () => {
        vi.advanceTimersByTime(600);
        await Promise.resolve();
      });

      expect(localStorageMock.setItem).not.toHaveBeenCalled();
      
      vi.useRealTimers();
    });
  });

  describe('Submit Predictions', () => {
    const mockGames = [
      { id: 1, home_team: 'Team A', away_team: 'Team B' },
      { id: 2, home_team: 'Team C', away_team: 'Team D' },
    ];

    it('should submit predictions successfully', async () => {
      apiHelpers.getUserPredictions.mockResolvedValue({ predictions: [] });
      apiHelpers.submitPredictions.mockResolvedValue({ success: true });

      const { result } = renderHook(() => usePredictionContext(), { wrapper });

      await act(async () => {
        await result.current.initializeGameWeek(1);
      });

      act(() => {
        result.current.updatePrediction(1, '1');
        result.current.updatePrediction(2, 'X');
      });

      let submitResult;
      await act(async () => {
        submitResult = await result.current.submitPredictions(mockGames);
      });

      expect(submitResult.success).toBe(true);
      expect(result.current.hasSubmitted).toBe(true);
      expect(apiHelpers.submitPredictions).toHaveBeenCalledWith(1, [
        { game_id: 1, predicted_result: '1' },
        { game_id: 2, predicted_result: 'X' },
      ]);
    });

    it('should validate incomplete predictions', async () => {
      apiHelpers.getUserPredictions.mockResolvedValue({ predictions: [] });

      const { result } = renderHook(() => usePredictionContext(), { wrapper });

      await act(async () => {
        await result.current.initializeGameWeek(1);
      });

      act(() => {
        result.current.updatePrediction(1, '1');
        // Missing prediction for game 2
      });

      let submitResult;
      await act(async () => {
        submitResult = await result.current.submitPredictions(mockGames);
      });

      expect(submitResult.success).toBe(false);
      expect(result.current.error).toContain('remaining games');
    });

    it('should rollback optimistic update on submission failure', async () => {
      apiHelpers.getUserPredictions.mockResolvedValue({ predictions: [] });
      apiHelpers.submitPredictions.mockRejectedValue(
        new Error('Submission failed')
      );

      const { result } = renderHook(() => usePredictionContext(), { wrapper });

      await act(async () => {
        await result.current.initializeGameWeek(1);
      });

      act(() => {
        result.current.updatePrediction(1, '1');
        result.current.updatePrediction(2, 'X');
      });

      await act(async () => {
        await result.current.submitPredictions(mockGames);
      });

      expect(result.current.hasSubmitted).toBe(false);
      expect(result.current.error).toBeTruthy();
    });

    it('should clear draft from local storage on successful submission', async () => {
      apiHelpers.getUserPredictions.mockResolvedValue({ predictions: [] });
      apiHelpers.submitPredictions.mockResolvedValue({ success: true });

      const { result } = renderHook(() => usePredictionContext(), { wrapper });

      await act(async () => {
        await result.current.initializeGameWeek(1);
      });

      act(() => {
        result.current.updatePrediction(1, '1');
        result.current.updatePrediction(2, 'X');
      });

      await act(async () => {
        await result.current.submitPredictions(mockGames);
      });

      expect(localStorageMock.removeItem).toHaveBeenCalledWith(
        'predictions_draft_gw_1'
      );
    });
  });

  describe('Prediction Stats', () => {
    const mockGames = [
      { id: 1, home_team: 'Team A', away_team: 'Team B' },
      { id: 2, home_team: 'Team C', away_team: 'Team D' },
      { id: 3, home_team: 'Team E', away_team: 'Team F' },
    ];

    it('should calculate prediction stats correctly', async () => {
      apiHelpers.getUserPredictions.mockResolvedValue({ predictions: [] });

      const { result } = renderHook(() => usePredictionContext(), { wrapper });

      await act(async () => {
        await result.current.initializeGameWeek(1);
      });

      act(() => {
        result.current.updatePrediction(1, '1');
        result.current.updatePrediction(2, 'X');
      });

      const stats = result.current.getPredictionStats(mockGames);

      expect(stats).toEqual({
        totalGames: 3,
        predictedGames: 2,
        remainingGames: 1,
        completionPercentage: 67,
        isComplete: false,
      });
    });

    it('should indicate completion when all predictions made', async () => {
      apiHelpers.getUserPredictions.mockResolvedValue({ predictions: [] });

      const { result } = renderHook(() => usePredictionContext(), { wrapper });

      await act(async () => {
        await result.current.initializeGameWeek(1);
      });

      act(() => {
        result.current.updatePrediction(1, '1');
        result.current.updatePrediction(2, 'X');
        result.current.updatePrediction(3, '2');
      });

      const stats = result.current.getPredictionStats(mockGames);

      expect(stats.isComplete).toBe(true);
      expect(stats.completionPercentage).toBe(100);
    });
  });

  describe('Clear Predictions', () => {
    it('should clear all predictions', async () => {
      apiHelpers.getUserPredictions.mockResolvedValue({ predictions: [] });

      const { result } = renderHook(() => usePredictionContext(), { wrapper });

      await act(async () => {
        await result.current.initializeGameWeek(1);
      });

      act(() => {
        result.current.updatePrediction(1, '1');
        result.current.updatePrediction(2, 'X');
      });

      expect(Object.keys(result.current.predictions).length).toBe(2);

      act(() => {
        result.current.clearPredictions();
      });

      expect(result.current.predictions).toEqual({});
    });

    it('should clear draft from local storage', async () => {
      apiHelpers.getUserPredictions.mockResolvedValue({ predictions: [] });

      const { result } = renderHook(() => usePredictionContext(), { wrapper });

      await act(async () => {
        await result.current.initializeGameWeek(1);
      });

      act(() => {
        result.current.updatePrediction(1, '1');
      });

      act(() => {
        result.current.clearPredictions();
      });

      expect(localStorageMock.removeItem).toHaveBeenCalledWith(
        'predictions_draft_gw_1'
      );
    });
  });

  describe('Reset', () => {
    it('should reset all state', async () => {
      apiHelpers.getUserPredictions.mockResolvedValue({ predictions: [] });

      const { result } = renderHook(() => usePredictionContext(), { wrapper });

      await act(async () => {
        await result.current.initializeGameWeek(1);
      });

      act(() => {
        result.current.updatePrediction(1, '1');
      });

      act(() => {
        result.current.reset();
      });

      expect(result.current.gameWeekId).toBeNull();
      expect(result.current.predictions).toEqual({});
      expect(result.current.hasSubmitted).toBe(false);
      expect(result.current.isSubmitting).toBe(false);
      expect(result.current.isLoading).toBe(false);
      expect(result.current.error).toBeNull();
    });
  });
});
