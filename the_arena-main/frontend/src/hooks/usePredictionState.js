import { usePredictionContext } from '../contexts/PredictionContext';

/**
 * Hook to access prediction state management
 * 
 * This hook provides access to the prediction context with local storage
 * backup and optimistic UI updates.
 * 
 * @returns {Object} Prediction state and actions
 */
const usePredictionState = () => {
  return usePredictionContext();
};

export default usePredictionState;
