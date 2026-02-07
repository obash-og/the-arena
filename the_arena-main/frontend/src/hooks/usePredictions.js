import { useState, useEffect, useCallback } from 'react';
import { 
  getUserPredictions, 
  submitPredictions as submitPredictionsAPI,
  updatePrediction as updatePredictionAPI 
} from '../services/apiHelpers';

/**
 * Custom hook for managing predictions state and operations
 */
const usePredictions = (gameWeekId, initialGames = []) => {
  const [predictions, setPredictions] = useState({});
  const [predictionIds, setPredictionIds] = useState({}); // Store prediction IDs for updates
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);

  // Initialize predictions from existing data
  useEffect(() => {
    if (gameWeekId && initialGames.length > 0) {
      loadExistingPredictions(gameWeekId, initialGames.length);
    }
  }, [gameWeekId, initialGames.length]);

  /**
   * Load existing predictions for the game week
   * Load all existing predictions, whether complete or partial
   */
  const loadExistingPredictions = async (gwId, totalGames) => {
    try {
      const response = await getUserPredictions(gwId);
      if (response && response.games && response.games.length > 0) {
        const predictionsMap = {};
        const idsMap = {};
        let predictionCount = 0;
        
        // Extract predictions from the games array
        response.games.forEach(gameData => {
          if (gameData.has_prediction && gameData.prediction) {
            const gameId = gameData.game.id;
            predictionsMap[gameId] = gameData.prediction.predicted_result;
            idsMap[gameId] = gameData.prediction.id; // Store prediction ID for updates
            predictionCount++;
          }
        });
        
        // Load predictions regardless of completeness
        if (predictionCount > 0) {
          setPredictions(predictionsMap);
          setPredictionIds(idsMap);
          // Check if all predictions are complete
          setHasSubmitted(predictionCount === totalGames);
        } else {
          // No predictions found
          setPredictions({});
          setPredictionIds({});
          setHasSubmitted(false);
        }
      }
    } catch (err) {
      console.error('Error loading predictions:', err);
      // Don't set error here, just log it
    }
  };

  /**
   * Update a single prediction
   */
  const updatePrediction = useCallback((gameId, prediction) => {
    setPredictions(prev => {
      // If clicking the same prediction, deselect it
      if (prev[gameId] === prediction) {
        const newPredictions = { ...prev };
        delete newPredictions[gameId];
        return newPredictions;
      }
      
      // Otherwise, set the new prediction
      return {
        ...prev,
        [gameId]: prediction,
      };
    });
  }, []);

  /**
   * Clear all predictions
   */
  const clearPredictions = useCallback(() => {
    setPredictions({});
  }, []);

  /**
   * Validate that all games have predictions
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
   * Submit predictions to the API
   */
  const submitPredictions = useCallback(async (gameWeekId, games) => {
    const validation = validatePredictions(games);
    
    if (!validation.isValid) {
      setError(`Please select predictions for all ${validation.missingCount} remaining games.`);
      return { success: false, error: 'Incomplete predictions' };
    }

    try {
      setIsSubmitting(true);
      setError(null);

      // Format predictions for API
      const predictionsArray = Object.entries(predictions).map(([gameId, prediction]) => ({
        game_id: parseInt(gameId),
        predicted_result: prediction,
      }));

      const response = await submitPredictionsAPI(gameWeekId, predictionsArray);
      
      // Store prediction IDs for future updates
      if (response && response.predictions) {
        const idsMap = {};
        response.predictions.forEach(pred => {
          const gameId = pred.game_id || (pred.game?.id);
          if (gameId) {
            idsMap[gameId] = pred.id;
          }
        });
        setPredictionIds(idsMap);
      }
      
      setHasSubmitted(true);
      
      return { success: true, data: response };
    } catch (err) {
      console.error('Error submitting predictions:', err);
      
      // Parse error response for better error messages
      let errorMessage = 'Failed to submit predictions. Please try again.';
      
      if (err.response?.data) {
        const errorData = err.response.data;
        
        // Handle specific error codes
        if (errorData.code === 'DEADLINE_PASSED') {
          errorMessage = `Prediction deadline has passed. Deadline was ${new Date(errorData.deadline).toLocaleString()}.`;
        } else if (errorData.code === 'GAMEWEEK_NOT_PUBLISHED') {
          errorMessage = 'This game week is not yet available for predictions.';
        } else if (errorData.code === 'INVALID_PREDICTION') {
          errorMessage = errorData.message || 'Invalid prediction value. Please select 1, X, or 2.';
        } else if (errorData.message) {
          errorMessage = errorData.message;
        } else if (errorData.error) {
          errorMessage = errorData.error;
        } else if (errorData.detail) {
          errorMessage = errorData.detail;
        }
      } else if (err.message) {
        errorMessage = err.message;
      }
      
      setError(errorMessage);
      return { success: false, error: errorMessage, errorCode: err.response?.data?.code };
    } finally {
      setIsSubmitting(false);
    }
  }, [predictions, validatePredictions]);

  /**
   * Update existing predictions (before deadline)
   */
  const updateSubmittedPredictions = useCallback(async (gameWeekId, games) => {
    const validation = validatePredictions(games);
    
    if (!validation.isValid) {
      setError(`Please select predictions for all ${validation.missingCount} remaining games.`);
      return { success: false, error: 'Incomplete predictions' };
    }

    try {
      setIsSubmitting(true);
      setError(null);

      // Update each prediction individually using the stored prediction IDs
      const updatePromises = Object.entries(predictions).map(([gameId, prediction]) => {
        const predictionId = predictionIds[gameId];
        if (!predictionId) {
          throw new Error(`Prediction ID not found for game ${gameId}`);
        }
        return updatePredictionAPI(predictionId, prediction);
      });

      await Promise.all(updatePromises);
      
      return { success: true };
    } catch (err) {
      console.error('Error updating predictions:', err);
      
      // Parse error response for better error messages
      let errorMessage = 'Failed to update predictions. Please try again.';
      
      if (err.response?.data) {
        const errorData = err.response.data;
        
        // Handle specific error codes
        if (errorData.code === 'DEADLINE_PASSED') {
          errorMessage = `Prediction deadline has passed. Deadline was ${new Date(errorData.deadline).toLocaleString()}.`;
        } else if (errorData.code === 'GAME_COMPLETED') {
          errorMessage = 'Cannot update predictions for completed games.';
        } else if (errorData.message) {
          errorMessage = errorData.message;
        } else if (errorData.error) {
          errorMessage = errorData.error;
        } else if (errorData.detail) {
          errorMessage = errorData.detail;
        }
      } else if (err.message) {
        errorMessage = err.message;
      }
      
      setError(errorMessage);
      return { success: false, error: errorMessage, errorCode: err.response?.data?.code };
    } finally {
      setIsSubmitting(false);
    }
  }, [predictions, predictionIds, validatePredictions]);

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

  return {
    predictions,
    hasSubmitted,
    isSubmitting,
    error,
    updatePrediction,
    clearPredictions,
    validatePredictions,
    submitPredictions,
    updateSubmittedPredictions,
    getPredictionStats,
    setError,
  };
};

export default usePredictions;
