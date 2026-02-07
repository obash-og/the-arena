import { renderHook, act, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import usePredictions from '../usePredictions';
import * as apiHelpers from '../../services/apiHelpers';

// Mock the API helpers
vi.mock('../../services/apiHelpers', () => ({
  getUserPredictions: vi.fn(),
  submitPredictions: vi.fn(),
}));

describe('usePredictions', () => {
  const mockGames = [
    { id: 1, home_team: 'Team A', away_team: 'Team B' },
    { id: 2, home_team: 'Team C', away_team: 'Team D' },
    { id: 3, home_team: 'Team E', away_team: 'Team F' },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should initialize with empty predictions', () => {
    const { result } = renderHook(() => usePredictions(1, mockGames));

    expect(result.current.predictions).toEqual({});
    expect(result.current.hasSubmitted).toBe(false);
    expect(result.current.isSubmitting).toBe(false);
  });

  it('should update a prediction', () => {
    const { result } = renderHook(() => usePredictions(1, mockGames));

    act(() => {
      result.current.updatePrediction(1, '1');
    });

    expect(result.current.predictions).toEqual({ 1: '1' });
  });

  it('should toggle prediction when clicking the same option', () => {
    const { result } = renderHook(() => usePredictions(1, mockGames));

    act(() => {
      result.current.updatePrediction(1, '1');
    });

    expect(result.current.predictions).toEqual({ 1: '1' });

    act(() => {
      result.current.updatePrediction(1, '1');
    });

    expect(result.current.predictions).toEqual({});
  });

  it('should validate incomplete predictions', () => {
    const { result } = renderHook(() => usePredictions(1, mockGames));

    act(() => {
      result.current.updatePrediction(1, '1');
    });

    const validation = result.current.validatePredictions(mockGames);

    expect(validation.isValid).toBe(false);
    expect(validation.missingCount).toBe(2);
  });

  it('should validate complete predictions', () => {
    const { result } = renderHook(() => usePredictions(1, mockGames));

    act(() => {
      result.current.updatePrediction(1, '1');
      result.current.updatePrediction(2, 'X');
      result.current.updatePrediction(3, '2');
    });

    const validation = result.current.validatePredictions(mockGames);

    expect(validation.isValid).toBe(true);
    expect(validation.missingCount).toBe(0);
  });

  it('should submit predictions successfully', async () => {
    apiHelpers.submitPredictions.mockResolvedValue({ success: true });

    const { result } = renderHook(() => usePredictions(1, mockGames));

    act(() => {
      result.current.updatePrediction(1, '1');
      result.current.updatePrediction(2, 'X');
      result.current.updatePrediction(3, '2');
    });

    let submitResult;
    await act(async () => {
      submitResult = await result.current.submitPredictions(1, mockGames);
    });

    expect(submitResult.success).toBe(true);
    expect(result.current.hasSubmitted).toBe(true);
    expect(apiHelpers.submitPredictions).toHaveBeenCalledWith(1, [
      { game_id: 1, predicted_result: '1' },
      { game_id: 2, predicted_result: 'X' },
      { game_id: 3, predicted_result: '2' },
    ]);
  });

  it('should not submit incomplete predictions', async () => {
    const { result } = renderHook(() => usePredictions(1, mockGames));

    act(() => {
      result.current.updatePrediction(1, '1');
    });

    let submitResult;
    await act(async () => {
      submitResult = await result.current.submitPredictions(1, mockGames);
    });

    expect(submitResult.success).toBe(false);
    expect(result.current.error).toBeTruthy();
    expect(apiHelpers.submitPredictions).not.toHaveBeenCalled();
  });

  it('should clear all predictions', () => {
    const { result } = renderHook(() => usePredictions(1, mockGames));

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

  it('should calculate prediction stats correctly', () => {
    const { result } = renderHook(() => usePredictions(1, mockGames));

    act(() => {
      result.current.updatePrediction(1, '1');
      result.current.updatePrediction(2, 'X');
    });

    const stats = result.current.getPredictionStats(mockGames);

    expect(stats.totalGames).toBe(3);
    expect(stats.predictedGames).toBe(2);
    expect(stats.remainingGames).toBe(1);
    expect(stats.completionPercentage).toBe(67);
    expect(stats.isComplete).toBe(false);
  });
});
