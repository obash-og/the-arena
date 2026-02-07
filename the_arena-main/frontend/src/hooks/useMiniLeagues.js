import { useState, useCallback } from 'react';
import api from '../services/api';

/**
 * Custom hook for managing mini-leagues state and operations
 */
const useMiniLeagues = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  /**
   * Create a new mini-league with selected games
   * @param {string} name - League name (3-50 characters)
   * @param {string} description - League description (optional)
   * @param {number[]} selectedGameIds - Array of game IDs (3-15 games)
   * @returns {Promise<Object>} Created league with code
   */
  const createLeague = useCallback(async (name, description, selectedGameIds) => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await api.post('/gamification/mini-leagues/', {
        name,
        description: description || '',
        selected_games: selectedGameIds,
      });

      return { success: true, data: response.data };
    } catch (err) {
      console.error('Error creating mini-league:', err);
      
      // Extract detailed error information
      let errorMessage = 'Failed to create mini-league. Please try again.';
      let errorCode = null;
      let fieldErrors = null;
      
      if (err.details) {
        errorMessage = err.details.message || err.message || errorMessage;
        errorCode = err.details.error_code;
        fieldErrors = err.details.field_errors;
        
        // Handle validation errors
        if (fieldErrors) {
          if (fieldErrors.name) {
            errorMessage = `League name: ${fieldErrors.name}`;
          } else if (fieldErrors.selected_games) {
            errorMessage = `Game selection: ${fieldErrors.selected_games}`;
          }
        }
      } else if (err.message) {
        errorMessage = err.message;
      }
      
      // Provide specific error messages based on error code
      if (errorCode === 'MAX_LEAGUES_REACHED') {
        errorMessage = 'You have reached the maximum of 10 mini-leagues. Please leave a league before creating a new one.';
      } else if (errorCode === 'INVALID_GAME_SELECTION') {
        errorMessage = 'Please select between 3 and 15 games for your league.';
      }
      
      setError(errorMessage);
      return { 
        success: false, 
        error: errorMessage,
        errorCode,
        fieldErrors,
        isRetryable: err.isRetryable || false
      };
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Join a mini-league using an invitation code
   * @param {string} code - League invitation code
   * @returns {Promise<Object>} Success/error response with league data
   */
  const joinLeague = useCallback(async (code) => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await api.post('/gamification/mini-leagues/join/', { code });

      return { success: true, data: response.data };
    } catch (err) {
      console.error('Error joining mini-league:', err);
      
      // Extract detailed error information
      let errorMessage = 'Failed to join mini-league. Please try again.';
      let errorCode = null;
      let errorDetails = null;
      
      if (err.details) {
        // Use error details from API
        errorMessage = err.details.message || err.message || errorMessage;
        errorCode = err.details.error_code;
        errorDetails = err.details;
      } else if (err.message) {
        errorMessage = err.message;
      }
      
      // Provide specific error messages based on error code
      if (errorCode === 'LEAGUE_NOT_FOUND') {
        errorMessage = 'Invalid league code. Please check the code and try again.';
      } else if (errorCode === 'MAX_LEAGUES_REACHED') {
        errorMessage = 'You have reached the maximum of 10 mini-leagues. Please leave a league before joining a new one.';
      } else if (errorCode === 'ALREADY_MEMBER') {
        errorMessage = `You are already a member of this league.`;
      } else if (errorCode === 'INVALID_CODE_FORMAT') {
        errorMessage = 'League code must be exactly 8 characters.';
      }
      
      setError(errorMessage);
      return { 
        success: false, 
        error: errorMessage,
        errorCode,
        errorDetails,
        isRetryable: err.isRetryable || false
      };
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Fetch all mini-leagues the user is a member of
   * @returns {Promise<Object>} List of user's leagues
   */
  const fetchUserLeagues = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await api.get('/gamification/mini-leagues/');

      return { success: true, data: response.data };
    } catch (err) {
      console.error('Error fetching user leagues:', err);
      const errorMessage = err.message || 'Failed to fetch leagues. Please try again.';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Fetch details for a specific mini-league including games
   * @param {number} leagueId - League ID
   * @returns {Promise<Object>} League details with games
   */
  const fetchLeagueDetails = useCallback(async (leagueId) => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await api.get(`/gamification/mini-leagues/${leagueId}/`);

      return { success: true, data: response.data };
    } catch (err) {
      console.error('Error fetching league details:', err);
      const errorMessage = err.message || 'Failed to fetch league details. Please try again.';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Fetch leaderboard for a specific mini-league
   * @param {number} leagueId - League ID
   * @returns {Promise<Object>} Ranked member list
   */
  const fetchLeagueLeaderboard = useCallback(async (leagueId) => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await api.get(`/gamification/mini-leagues/${leagueId}/leaderboard/`);

      return { success: true, data: response.data };
    } catch (err) {
      console.error('Error fetching league leaderboard:', err);
      const errorMessage = err.message || 'Failed to fetch leaderboard. Please try again.';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Leave a mini-league
   * @param {number} leagueId - League ID
   * @returns {Promise<Object>} Success/error response
   */
  const leaveLeague = useCallback(async (leagueId) => {
    try {
      setIsLoading(true);
      setError(null);

      await api.delete(`/gamification/mini-leagues/${leagueId}/leave/`);

      return { success: true };
    } catch (err) {
      console.error('Error leaving mini-league:', err);
      const errorMessage = err.message || 'Failed to leave mini-league. Please try again.';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Delete a mini-league (creator only)
   * @param {number} leagueId - League ID
   * @param {boolean} confirm - Confirmation flag (default: true)
   * @returns {Promise<Object>} Success/error response
   */
  const deleteLeague = useCallback(async (leagueId, confirm = true) => {
    try {
      setIsLoading(true);
      setError(null);

      await api.delete(`/gamification/mini-leagues/${leagueId}/`, {
        data: { confirm }
      });

      return { success: true };
    } catch (err) {
      console.error('Error deleting mini-league:', err);
      
      let errorMessage = 'Failed to delete mini-league. Please try again.';
      let errorCode = null;
      let errorDetails = null;
      
      if (err.details) {
        errorMessage = err.details.message || err.message || errorMessage;
        errorCode = err.details.error_code;
        errorDetails = err.details;
      } else if (err.message) {
        errorMessage = err.message;
      }
      
      setError(errorMessage);
      return { 
        success: false, 
        error: errorMessage,
        errorCode,
        errorDetails,
        isRetryable: err.isRetryable || false
      };
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Fetch all games in a mini-league
   * @param {number} leagueId - League ID
   * @returns {Promise<Object>} List of games
   */
  const fetchLeagueGames = useCallback(async (leagueId) => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await api.get(`/gamification/mini-leagues/${leagueId}/games/`);

      return { success: true, data: response.data };
    } catch (err) {
      console.error('Error fetching league games:', err);
      const errorMessage = err.message || 'Failed to fetch league games. Please try again.';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Add a game to a mini-league (creator only)
   * @param {number} leagueId - League ID
   * @param {number} gameId - Game ID to add
   * @returns {Promise<Object>} Success/error response
   */
  const addGameToLeague = useCallback(async (leagueId, gameId) => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await api.post(`/gamification/mini-leagues/${leagueId}/games/`, {
        game_id: gameId,
      });

      return { success: true, data: response.data };
    } catch (err) {
      console.error('Error adding game to league:', err);
      
      let errorMessage = 'Failed to add game to league. Please try again.';
      let errorCode = null;
      
      if (err.details) {
        errorMessage = err.details.message || err.message || errorMessage;
        errorCode = err.details.error_code;
      } else if (err.message) {
        errorMessage = err.message;
      }
      
      // Provide specific error messages
      if (errorCode === 'NOT_CREATOR') {
        errorMessage = 'Only the league creator can add games.';
      } else if (errorCode === 'MAX_GAMES_REACHED') {
        errorMessage = 'League already has the maximum of 15 games.';
      } else if (errorCode === 'DUPLICATE_GAME') {
        errorMessage = 'This game is already in the league.';
      } else if (errorCode === 'GAME_NOT_FOUND') {
        errorMessage = 'The selected game does not exist.';
      }
      
      setError(errorMessage);
      return { 
        success: false, 
        error: errorMessage,
        errorCode,
        isRetryable: err.isRetryable || false
      };
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Remove a game from a mini-league (creator only)
   * @param {number} leagueId - League ID
   * @param {number} gameId - Game ID to remove
   * @returns {Promise<Object>} Success/error response
   */
  const removeGameFromLeague = useCallback(async (leagueId, gameId) => {
    try {
      setIsLoading(true);
      setError(null);

      await api.delete(`/gamification/mini-leagues/${leagueId}/games/${gameId}/`);

      return { success: true };
    } catch (err) {
      console.error('Error removing game from league:', err);
      
      let errorMessage = 'Failed to remove game from league. Please try again.';
      let errorCode = null;
      
      if (err.details) {
        errorMessage = err.details.message || err.message || errorMessage;
        errorCode = err.details.error_code;
      } else if (err.message) {
        errorMessage = err.message;
      }
      
      // Provide specific error messages
      if (errorCode === 'NOT_CREATOR') {
        errorMessage = 'Only the league creator can remove games.';
      } else if (errorCode === 'MIN_GAMES_REQUIRED') {
        errorMessage = 'League must have at least 3 games.';
      } else if (errorCode === 'GAME_NOT_IN_LEAGUE') {
        errorMessage = 'This game is not in the league.';
      }
      
      setError(errorMessage);
      return { 
        success: false, 
        error: errorMessage,
        errorCode,
        isRetryable: err.isRetryable || false
      };
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Fetch all members of a mini-league
   * @param {number} leagueId - League ID
   * @returns {Promise<Object>} List of members
   */
  const fetchLeagueMembers = useCallback(async (leagueId) => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await api.get(`/gamification/mini-leagues/${leagueId}/members/`);

      return { success: true, data: response.data };
    } catch (err) {
      console.error('Error fetching league members:', err);
      const errorMessage = err.message || 'Failed to fetch league members. Please try again.';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Remove a member from a mini-league (creator only)
   * @param {number} leagueId - League ID
   * @param {number} userId - User ID to remove
   * @returns {Promise<Object>} Success/error response
   */
  const removeMember = useCallback(async (leagueId, userId) => {
    try {
      setIsLoading(true);
      setError(null);

      await api.delete(`/gamification/mini-leagues/${leagueId}/members/${userId}/`);

      return { success: true };
    } catch (err) {
      console.error('Error removing member from league:', err);
      
      let errorMessage = 'Failed to remove member. Please try again.';
      let errorCode = null;
      
      if (err.details) {
        errorMessage = err.details.message || err.message || errorMessage;
        errorCode = err.details.error_code;
      } else if (err.message) {
        errorMessage = err.message;
      }
      
      // Provide specific error messages
      if (errorCode === 'NOT_CREATOR') {
        errorMessage = 'Only the league creator can remove members.';
      } else if (errorCode === 'CANNOT_REMOVE_CREATOR') {
        errorMessage = 'Creator cannot be removed. Delete the league instead.';
      } else if (errorCode === 'USER_NOT_IN_LEAGUE') {
        errorMessage = 'This user is not a member of the league.';
      }
      
      setError(errorMessage);
      return { 
        success: false, 
        error: errorMessage,
        errorCode,
        isRetryable: err.isRetryable || false
      };
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Fetch statistics for a mini-league
   * @param {number} leagueId - League ID
   * @returns {Promise<Object>} League statistics
   */
  const fetchLeagueStats = useCallback(async (leagueId) => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await api.get(`/gamification/mini-leagues/${leagueId}/stats/`);

      return { success: true, data: response.data };
    } catch (err) {
      console.error('Error fetching league stats:', err);
      const errorMessage = err.message || 'Failed to fetch league statistics. Please try again.';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Fetch game weeks for a mini-league (NEW - dynamic game week selection)
   * @param {number} leagueId - League ID
   * @returns {Promise<Object>} Current, upcoming, and past game weeks with selections
   */
  const fetchLeagueGameWeeks = useCallback(async (leagueId) => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await api.get(`/gamification/mini-leagues/${leagueId}/game-weeks/`);

      return { success: true, data: response.data };
    } catch (err) {
      console.error('Error fetching league game weeks:', err);
      const errorMessage = err.message || 'Failed to fetch game weeks. Please try again.';
      setError(errorMessage);
      return { success: false, error: errorMessage, isRetryable: err.isRetryable || false };
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Select games for a specific game week (creator only)
   * @param {number} leagueId - League ID
   * @param {number} gameWeekId - Game week ID
   * @param {number[]} gameIds - Array of game IDs (3-15 games)
   * @returns {Promise<Object>} Created/updated game week selection
   */
  const selectGamesForGameWeek = useCallback(async (leagueId, gameWeekId, gameIds) => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await api.post(
        `/gamification/mini-leagues/${leagueId}/game-weeks/${gameWeekId}/select-games/`,
        { game_ids: gameIds }
      );

      return { success: true, data: response.data };
    } catch (err) {
      console.error('Error selecting games for game week:', err);
      
      let errorMessage = 'Failed to select games. Please try again.';
      let errorCode = null;
      let fieldErrors = null;
      
      if (err.details) {
        errorMessage = err.details.message || err.message || errorMessage;
        errorCode = err.details.error_code;
        fieldErrors = err.details.field_errors;
      } else if (err.message) {
        errorMessage = err.message;
      }
      
      // Provide specific error messages
      if (errorCode === 'NOT_CREATOR') {
        errorMessage = 'Only the league creator can select games.';
      } else if (errorCode === 'DEADLINE_PASSED') {
        errorMessage = 'Cannot modify selections after the prediction deadline.';
      } else if (errorCode === 'INVALID_GAME_COUNT') {
        errorMessage = 'Please select between 3 and 15 games.';
      } else if (errorCode === 'INVALID_GAMES') {
        errorMessage = 'Some selected games are not available for prediction.';
      }
      
      setError(errorMessage);
      return { 
        success: false, 
        error: errorMessage,
        errorCode,
        fieldErrors,
        isRetryable: err.isRetryable || false
      };
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Fetch historical data for a mini-league
   * @param {number} leagueId - League ID
   * @param {number} page - Page number (optional)
   * @param {number} pageSize - Page size (optional, default 10)
   * @returns {Promise<Object>} Past game weeks with results and predictions
   */
  const fetchLeagueHistory = useCallback(async (leagueId, page = 1, pageSize = 10) => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await api.get(`/gamification/mini-leagues/${leagueId}/history/`, {
        params: { page, page_size: pageSize }
      });

      return { success: true, data: response.data };
    } catch (err) {
      console.error('Error fetching league history:', err);
      const errorMessage = err.message || 'Failed to fetch league history. Please try again.';
      setError(errorMessage);
      return { success: false, error: errorMessage, isRetryable: err.isRetryable || false };
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Fetch member statistics for a mini-league
   * @param {number} leagueId - League ID
   * @param {number} userId - User ID
   * @returns {Promise<Object>} Member's performance statistics
   */
  const fetchMemberStats = useCallback(async (leagueId, userId) => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await api.get(`/gamification/mini-leagues/${leagueId}/members/${userId}/stats/`);

      return { success: true, data: response.data };
    } catch (err) {
      console.error('Error fetching member stats:', err);
      const errorMessage = err.message || 'Failed to fetch member statistics. Please try again.';
      setError(errorMessage);
      return { success: false, error: errorMessage, isRetryable: err.isRetryable || false };
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    // State
    isLoading,
    error,
    setError,

    // League management
    createLeague,
    joinLeague,
    fetchUserLeagues,
    fetchLeagueDetails,
    deleteLeague,
    leaveLeague,

    // Leaderboard and stats
    fetchLeagueLeaderboard,
    fetchLeagueStats,

    // Game management (old static approach)
    fetchLeagueGames,
    addGameToLeague,
    removeGameFromLeague,

    // Member management
    fetchLeagueMembers,
    removeMember,

    // NEW: Game week selection (dynamic approach)
    fetchLeagueGameWeeks,
    selectGamesForGameWeek,
    fetchLeagueHistory,
    fetchMemberStats,
  };
};

export default useMiniLeagues;
