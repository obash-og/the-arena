import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import GameCard from './GameCard';
import Button from '../shared/Button';
import Loader from '../shared/Loader';
import ErrorDisplay from '../shared/ErrorDisplay';
import api from '../../services/api';
import toast from '../../utils/toast';

/**
 * MiniLeaguePredictions Component
 * 
 * Displays prediction interface for mini league games.
 * Users can submit predictions for games in their mini league.
 */
const MiniLeaguePredictions = ({ leagueId, games }) => {
  const { user } = useAuth();
  const [predictions, setPredictions] = useState({});
  const [existingPredictions, setExistingPredictions] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (games && games.length > 0) {
      loadExistingPredictions();
    } else {
      setLoading(false);
    }
  }, [games]);

  const loadExistingPredictions = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch existing predictions for all games in the league
      const gameIds = games.map(g => g.id);
      const response = await api.get('/gamification/predictions/');

      // Filter predictions for games in this league and map by game ID
      const predictionMap = {};
      const predictions = response.data.predictions || response.data;
      
      predictions.forEach(pred => {
        const gameId = pred.game?.id || pred.game;
        if (gameIds.includes(gameId)) {
          predictionMap[gameId] = {
            id: pred.id,
            predicted_result: pred.predicted_result,
            is_correct: pred.is_correct,
            points_earned: pred.points_earned
          };
        }
      });

      setExistingPredictions(predictionMap);
      
      // Initialize predictions state with existing values
      const initialPredictions = {};
      gameIds.forEach(gameId => {
        if (predictionMap[gameId]) {
          initialPredictions[gameId] = predictionMap[gameId].predicted_result;
        }
      });
      setPredictions(initialPredictions);
    } catch (err) {
      console.error('Error loading predictions:', err);
      setError('Failed to load existing predictions');
    } finally {
      setLoading(false);
    }
  };

  const handlePredictionChange = (gameId, value) => {
    // Check if game has already started
    const game = games.find(g => g.id === gameId);
    if (game) {
      const kickoffTime = new Date(game.kickoff_time);
      const now = new Date();
      
      if (now >= kickoffTime) {
        toast.error('Cannot change prediction after kickoff');
        return;
      }
    }

    setPredictions(prev => ({
      ...prev,
      [gameId]: value
    }));
  };

  const handleSubmit = async () => {
    try {
      setSubmitting(true);
      setError(null);

      // Prepare predictions for submission
      const predictionsList = Object.entries(predictions).map(([gameId, predictedResult]) => ({
        game_id: parseInt(gameId),
        predicted_result: predictedResult
      }));

      if (predictionsList.length === 0) {
        toast.error('Please make at least one prediction');
        return;
      }

      // Submit predictions
      await api.post('/gamification/predictions/bulk/', {
        predictions: predictionsList
      });

      toast.success('Predictions saved successfully!');
      
      // Reload predictions to get updated data
      await loadExistingPredictions();
    } catch (err) {
      console.error('Error submitting predictions:', err);
      const errorMessage = err.response?.data?.error || 'Failed to save predictions';
      toast.error(errorMessage);
      setError(errorMessage);
    } finally {
      setSubmitting(false);
    }
  };

  // Filter games into upcoming and completed
  const now = new Date();
  const upcomingGames = games.filter(game => {
    const kickoffTime = new Date(game.kickoff_time);
    return kickoffTime > now;
  });
  
  const completedGames = games.filter(game => game.is_completed);
  const inProgressGames = games.filter(game => {
    const kickoffTime = new Date(game.kickoff_time);
    return kickoffTime <= now && !game.is_completed;
  });

  // Check if there are any changes to save
  const hasChanges = Object.keys(predictions).some(gameId => {
    const existing = existingPredictions[gameId];
    return !existing || existing.predicted_result !== predictions[gameId];
  });

  // Check if all upcoming games have predictions
  const upcomingGameIds = upcomingGames.map(g => g.id);
  const allPredicted = upcomingGameIds.every(id => predictions[id]);

  if (loading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <Loader />
      </div>
    );
  }

  if (!games || games.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <div className="text-center py-8">
          <svg
            className="w-12 h-12 text-gray-400 dark:text-gray-500 mx-auto mb-3"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z"
            />
          </svg>
          <p className="text-gray-600 dark:text-gray-400">No games available for predictions</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            Make Your Predictions
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            Submit your predictions before each game kicks off
          </p>
        </div>
        
        {upcomingGames.length > 0 && (
          <div className="text-right">
            <div className="text-sm text-gray-600 dark:text-gray-400">
              {Object.keys(predictions).filter(id => upcomingGameIds.includes(parseInt(id))).length} / {upcomingGames.length}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-500">
              predictions made
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="mb-4">
          <ErrorDisplay error={error} />
        </div>
      )}

      {/* Upcoming Games */}
      {upcomingGames.length > 0 && (
        <div className="mb-6">
          <h3 className="text-md font-medium text-gray-900 dark:text-white mb-3 flex items-center gap-2">
            <svg
              className="w-5 h-5 text-blue-600 dark:text-blue-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            Upcoming Games ({upcomingGames.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {upcomingGames.map(game => (
              <GameCard
                key={game.id}
                game={game}
                prediction={predictions[game.id]}
                onPredictionChange={handlePredictionChange}
                disabled={false}
              />
            ))}
          </div>
        </div>
      )}

      {/* In Progress Games */}
      {inProgressGames.length > 0 && (
        <div className="mb-6">
          <h3 className="text-md font-medium text-gray-900 dark:text-white mb-3 flex items-center gap-2">
            <svg
              className="w-5 h-5 text-yellow-600 dark:text-yellow-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M13 10V3L4 14h7v7l9-11h-7z"
              />
            </svg>
            In Progress ({inProgressGames.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {inProgressGames.map(game => (
              <GameCard
                key={game.id}
                game={game}
                prediction={predictions[game.id] || existingPredictions[game.id]?.predicted_result}
                onPredictionChange={handlePredictionChange}
                disabled={true}
              />
            ))}
          </div>
        </div>
      )}

      {/* Completed Games */}
      {completedGames.length > 0 && (
        <div className="mb-6">
          <h3 className="text-md font-medium text-gray-900 dark:text-white mb-3 flex items-center gap-2">
            <svg
              className="w-5 h-5 text-green-600 dark:text-green-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            Completed Games ({completedGames.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {completedGames.map(game => (
              <GameCard
                key={game.id}
                game={game}
                prediction={predictions[game.id] || existingPredictions[game.id]?.predicted_result}
                onPredictionChange={handlePredictionChange}
                disabled={true}
              />
            ))}
          </div>
        </div>
      )}

      {/* Submit Button */}
      {upcomingGames.length > 0 && (
        <div className="flex items-center justify-between pt-4 border-t border-gray-200 dark:border-gray-700">
          <div className="text-sm text-gray-600 dark:text-gray-400">
            {!allPredicted && (
              <span className="flex items-center gap-1">
                <svg
                  className="w-4 h-4 text-yellow-500"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                    clipRule="evenodd"
                  />
                </svg>
                You haven't predicted all games yet
              </span>
            )}
          </div>
          <Button
            onClick={handleSubmit}
            variant="primary"
            size="md"
            disabled={!hasChanges || submitting}
            loading={submitting}
          >
            <svg
              className="w-5 h-5 mr-2 inline-block"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 13l4 4L19 7"
              />
            </svg>
            {hasChanges ? 'Save Predictions' : 'All Saved'}
          </Button>
        </div>
      )}

      {upcomingGames.length === 0 && (
        <div className="text-center py-4 text-gray-600 dark:text-gray-400">
          <p>No upcoming games available for predictions.</p>
          {(inProgressGames.length > 0 || completedGames.length > 0) && (
            <p className="text-sm mt-2">Check back when new games are added to the league.</p>
          )}
        </div>
      )}
    </div>
  );
};

export default MiniLeaguePredictions;
