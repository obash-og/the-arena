import { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import { 
  getUserPredictions, 
  submitPredictions as submitPredictionsAPI 
} from '../services/apiHelpers';

const PredictionContext = createContext();

export const usePredictionContext = () => {
  const context = useContext(PredictionContext);
  if (!context) {
    throw new Error('usePredictionContext must be used within a PredictionProvider');
  }
  return context;
};

/**
 * Local storage key generator for game week predictions
 */
const getStorageKey = (gameWeekId) => `predictions_draft_gw_${gameWeekId}`;

/**
 * Save predictions to local storage
 */
const saveDraftToStorage = (gameWeekId, predictions) => {
  try {
    const key = getStorageKey(gameWeekId);
    const data = {
      predictions,
      timestamp: new Date().toISOString(),
      gameWeekId,
    };
    localStorage.setItem(key, JSON.stringify(data));
  } catch (error) {
    console.error('Failed to save draft to local storage:', error);
  }
};

/**
 * Load predictions from local storage
 */
const loadDraftFromStorage = (gameWeekId) => {
  try {
    const key = getStorageKey(gameWeekId);
    const stored = localStorage.getItem(key);
    if (stored) {
      const data = JSON.parse(stored);
      // Only return if it's for the correct game week
      if (data.gameWeekId === gameWeekId) {
        return data.predictions;
      }
    }
  } catch (error) {
    console.error('Failed to load draft from local storage:', error);
  }
  return null;
};

/**
 * Clear draft from local storage
 */
const clearDraftFromStorage = (gameWeekId) => {
  try {
    const key = getStorageKey(gameWeekId);
    localStorage.removeItem(key);
  } catch (error) {
    console.error('Failed to clear draft from local storage:', error);
  }
};

export const PredictionProvider = ({ children }) => {
  const [gameWeekId, setGameWeekId] = useState(null);
  const [predictions, setPredictions] = useState({});
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [optimisticUpdates, setOptimisticUpdates] = useState({});
  
  // Track if we've loaded from server
  const hasLoadedFromServer = useRef(false);
  
  // Debounce timer for local storage saves
  const saveTimerRef = useRef(null);

  /**
   * Initialize predictions for a game week
   */
  const initializeGameWeek = useCallback(async (gwId) => {
    if (gwId === gameWeekId && hasLoadedFromServer.current) {
      return; // Already initialized
    }

    setGameWeekId(gwId);
    setIsLoading(true);
    setError(null);
    hasLoadedFromServer.current = false;

    try {
      // Try to load from server first
      const response = await getUserPredictions(gwId);
      
      if (response && response.predictions && response.predictions.length > 0) {
        // User has submitted predictions
        const predictionsMap = response.predictions.reduce((acc, pred) => {
          acc[pred.game_id || pred.game] = pred.predicted_result;
          return acc;
        }, {});
        setPredictions(predictionsMap);
        setHasSubmitted(true);
        hasLoadedFromServer.current = true;
        
        // Clear any draft since we have submitted predictions
        clearDraftFromStorage(gwId);
      } else {
        // No submitted predictions, try to load draft
        const draft = loadDraftFromStorage(gwId);
        if (draft && Object.keys(draft).length > 0) {
          setPredictions(draft);
          setHasSubmitted(false);
        } else {
          setPredictions({});
          setHasSubmitted(false);
        }
        hasLoadedFromServer.current = true;
      }
    } catch (err) {
      console.error('Error loading predictions:', err);
      
      // On error, try to load from local storage
      const draft = loadDraftFromStorage(gwId);
      if (draft) {
        setPredictions(draft);
        setHasSubmitted(false);
      }
      
      // Don't set error for loading failures, just log
      hasLoadedFromServer.current = true;
    } finally {
      setIsLoading(false);
    }
  }, [gameWeekId]);

  /**
   * Update a single prediction with optimistic UI
   */
  const updatePrediction = useCallback((gameId, prediction) => {
    if (!gameWeekId) {
      console.warn('Cannot update prediction: no game week initialized');
      return;
    }

    // Optimistic update
    setPredictions(prev => {
      let newPredictions;
      
      // If clicking the same prediction, deselect it
      if (prev[gameId] === prediction) {
        newPredictions = { ...prev };
        delete newPredictions[gameId];
      } else {
        // Otherwise, set the new prediction
        newPredictions = {
          ...prev,
          [gameId]: prediction,
        };
      }

      // Save to local storage (debounced)
      if (!hasSubmitted) {
        if (saveTimerRef.current) {
          clearTimeout(saveTimerRef.current);
        }
        saveTimerRef.current = setTimeout(() => {
          saveDraftToStorage(gameWeekId, newPredictions);
        }, 500); // Debounce for 500ms
      }

      return newPredictions;
    });

    // Track optimistic update
    setOptimisticUpdates(prev => ({
      ...prev,
      [gameId]: { prediction, timestamp: Date.now() },
    }));

    // Clear optimistic update after animation
    setTimeout(() => {
      setOptimisticUpdates(prev => {
        const updated = { ...prev };
        delete updated[gameId];
        return updated;
      });
    }, 300);
  }, [gameWeekId, hasSubmitted]);

  /**
   * Clear all predictions
   */
  const clearPredictions = useCallback(() => {
    setPredictions({});
    if (gameWeekId && !hasSubmitted) {
      clearDraftFromStorage(gameWeekId);
    }
  }, [gameWeekId, hasSubmitted]);

  /**
   * Validate predictions
   */
  const validatePredictions = useCallback((games) => {
    const gameIds = games.map(g => g.id);
    const predictedGameIds = Object.keys(predictions).map(id => parseInt(id));
    
    const missingPredictions = gameIds.filter(id => !predictedGameIds.includes(id));
    
    return {
      isValid: missingPredictions.length === 0,
      missingCount: missingPredictions.length,
      missingGameIds: missingPredictions,
    };
  }, [predictions]);

  /**
   * Submit predictions with optimistic UI
   */
  const submitPredictions = useCallback(async (games) => {
    if (!gameWeekId) {
      setError('No game week selected');
      return { success: false, error: 'No game week selected' };
    }

    const validation = validatePredictions(games);
    
    if (!validation.isValid) {
      const errorMsg = `Please select predictions for all ${validation.missingCount} remaining games.`;
      setError(errorMsg);
      return { success: false, error: errorMsg };
    }

    try {
      setIsSubmitting(true);
      setError(null);

      // Optimistically mark as submitted
      const previousSubmittedState = hasSubmitted;
      setHasSubmitted(true);

      // Format predictions for API
      const predictionsArray = Object.entries(predictions).map(([gameId, prediction]) => ({
        game_id: parseInt(gameId),
        predicted_result: prediction,
      }));

      // Submit to API
      const response = await submitPredictionsAPI(gameWeekId, predictionsArray);
      
      // Clear draft from local storage on successful submission
      clearDraftFromStorage(gameWeekId);
      
      return { success: true, data: response };
    } catch (err) {
      console.error('Error submitting predictions:', err);
      
      // Rollback optimistic update
      setHasSubmitted(false);
      
      const errorMessage = err.message || 'Failed to submit predictions. Please try again.';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setIsSubmitting(false);
    }
  }, [gameWeekId, predictions, validatePredictions, hasSubmitted]);

  /**
   * Get prediction statistics
   */
  const getPredictionStats = useCallback((games) => {
    const totalGames = games.length;
    const predictedGames = Object.keys(predictions).length;
    const remainingGames = totalGames - predictedGames;
    const completionPercentage = totalGames > 0 ? (predictedGames / totalGames) * 100 : 0;

    return {
      totalGames,
      predictedGames,
      remainingGames,
      completionPercentage: Math.round(completionPercentage),
      isComplete: remainingGames === 0,
    };
  }, [predictions]);

  /**
   * Check if a game has an optimistic update
   */
  const hasOptimisticUpdate = useCallback((gameId) => {
    return !!optimisticUpdates[gameId];
  }, [optimisticUpdates]);

  /**
   * Reset context state
   */
  const reset = useCallback(() => {
    setGameWeekId(null);
    setPredictions({});
    setHasSubmitted(false);
    setIsSubmitting(false);
    setIsLoading(false);
    setError(null);
    setOptimisticUpdates({});
    hasLoadedFromServer.current = false;
    
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
    };
  }, []);

  const value = {
    // State
    gameWeekId,
    predictions,
    hasSubmitted,
    isSubmitting,
    isLoading,
    error,
    optimisticUpdates,

    // Actions
    initializeGameWeek,
    updatePrediction,
    clearPredictions,
    validatePredictions,
    submitPredictions,
    getPredictionStats,
    hasOptimisticUpdate,
    reset,
    setError,
  };

  return (
    <PredictionContext.Provider value={value}>
      {children}
    </PredictionContext.Provider>
  );
};

export default PredictionContext;
