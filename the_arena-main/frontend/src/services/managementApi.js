/**
 * Management API service
 * Provides API functions for community and prediction management
 */
import api from './api';

// ==================== Community Management ====================

/**
 * Get all communities (for management)
 */
export const getAllCommunities = async (params = {}) => {
  const response = await api.get('/communities/', { params });
  return response.data;
};

/**
 * Create a new community
 */
export const createCommunity = async (communityData) => {
  const config = communityData instanceof FormData
    ? { headers: { 'Content-Type': 'multipart/form-data' } }
    : {};
  const response = await api.post('/communities/', communityData, config);
  return response.data;
};

/**
 * Update a community
 */
export const updateCommunity = async (slug, communityData) => {
  const config = communityData instanceof FormData
    ? { headers: { 'Content-Type': 'multipart/form-data' } }
    : {};
  const response = await api.put(`/communities/${slug}/`, communityData, config);
  return response.data;
};

/**
 * Delete a community
 */
export const deleteCommunity = async (slug) => {
  const response = await api.delete(`/communities/${slug}/delete/`);
  return response.data;
};

/**
 * Get community members
 */
export const getCommunityMembers = async (slug) => {
  const response = await api.get(`/communities/${slug}/members/`);
  return response.data;
};

/**
 * Delete a post from a community (moderation)
 */
export const deleteCommunityPost = async (slug, postId) => {
  const response = await api.delete(
    `/communities/${slug}/posts/${postId}/`
  );
  return response.data;
};

/**
 * Get posts for a community
 */
export const getCommunityPosts = async (slug) => {
  const response = await api.get(`/communities/${slug}/posts/`);
  return response.data;
};

/**
 * Remove a member from a community
 */
export const removeCommunityMember = async (slug, userId) => {
  const response = await api.delete(`/communities/${slug}/members/${userId}/`);
  return response.data;
};

// ==================== Prediction Management ====================

/**
 * Get all game weeks
 */
export const getAllGameWeeks = async () => {
  const response = await api.get('/gamification/gameweeks/');
  return response.data;
};

/**
 * Create a new game week
 */
export const createGameWeek = async (gameWeekData) => {
  const response = await api.post('/gamification/gameweeks/', gameWeekData);
  return response.data;
};

/**
 * Update a game week
 */
export const updateGameWeek = async (id, gameWeekData) => {
  const response = await api.put(
    `/gamification/gameweeks/${id}/`,
    gameWeekData
  );
  return response.data;
};

/**
 * Delete a game week
 */
export const deleteGameWeek = async (id) => {
  const response = await api.delete(`/gamification/gameweeks/${id}/`);
  return response.data;
};

/**
 * Publish a game week
 */
export const publishGameWeek = async (id) => {
  const response = await api.post(`/gamification/gameweeks/${id}/publish/`);
  return response.data;
};

/**
 * Unpublish a game week
 */
export const unpublishGameWeek = async (id) => {
  const response = await api.post(
    `/gamification/gameweeks/${id}/unpublish/`
  );
  return response.data;
};

/**
 * Get games for a game week
 */
export const getGameWeekGames = async (gameWeekId) => {
  const response = await api.get(
    `/gamification/gameweeks/${gameWeekId}/games/`
  );
  return response.data;
};

/**
 * Get all games
 */
export const getAllGames = async () => {
  const response = await api.get('/gamification/games/');
  return response.data;
};

/**
 * Create a new game
 */
export const createGame = async (gameData) => {
  const response = await api.post('/gamification/games/', gameData);
  return response.data;
};

/**
 * Update a game
 */
export const updateGame = async (id, gameData) => {
  const response = await api.put(`/gamification/games/${id}/`, gameData);
  return response.data;
};

/**
 * Delete a game
 */
export const deleteGame = async (id) => {
  const response = await api.delete(`/gamification/games/${id}/`);
  return response.data;
};

/**
 * Bulk update game selection for predictions
 */
export const bulkUpdateGameSelection = async (gameWeekId, selectedGameIds) => {
  const response = await api.post('/gamification/games/bulk-update-selection/', {
    game_week_id: gameWeekId,
    selected_game_ids: selectedGameIds,
  });
  return response.data;
};

/**
 * Update game result (scores)
 */
export const updateGameResult = async (id, resultData) => {
  const response = await api.post(
    `/gamification/games/${id}/update_result/`,
    resultData
  );
  return response.data;
};

/**
 * Calculate game week scores
 */
export const calculateGameWeekScores = async (gameWeekId) => {
  const response = await api.post(
    `/gamification/gameweeks/${gameWeekId}/calculate_scores/`
  );
  return response.data;
};

/**
 * Get all leagues
 */
export const getAllLeagues = async () => {
  const response = await api.get('/communities/leagues/');
  return response.data;
};

/**
 * Get all teams, optionally filtered by league
 * Handles pagination automatically by fetching all pages
 * @param {string|null} leagueCode - Optional league code to filter teams (e.g., 'EPL', 'LAL')
 * @returns {Promise<Array>} Promise that resolves to array of team objects
 */
export const getTeams = async (leagueCode = null) => {
  let allTeams = [];
  let url = '/gamification/teams/';
  let isFirstRequest = true;
  
  // Fetch all pages
  while (url) {
    const params = isFirstRequest && leagueCode ? { league: leagueCode } : {};
    const response = await api.get(url, { params });
    allTeams = allTeams.concat(response.data.results || []);
    url = response.data.next;
    // Extract just the path and query from the full URL if there's a next page
    if (url) {
      // Remove the domain and the /api/ prefix since api client adds it
      url = url.replace(/^https?:\/\/[^\/]+\/api/, '');
      isFirstRequest = false;
    }
  }
  
  return allTeams;
};

/**
 * Get all venues, optionally filtered by league
 * Handles pagination automatically by fetching all pages
 * @param {string|null} leagueCode - Optional league code to filter venues (e.g., 'EPL', 'LAL')
 * @returns {Promise<Array>} Promise that resolves to array of venue objects
 */
export const getVenues = async (leagueCode = null) => {
  let allVenues = [];
  let url = '/gamification/venues/';
  let isFirstRequest = true;
  
  // Fetch all pages
  while (url) {
    const params = isFirstRequest && leagueCode ? { league: leagueCode } : {};
    const response = await api.get(url, { params });
    allVenues = allVenues.concat(response.data.results || []);
    url = response.data.next;
    // Extract just the path and query from the full URL if there's a next page
    if (url) {
      // Remove the domain and the /api/ prefix since api client adds it
      url = url.replace(/^https?:\/\/[^\/]+\/api/, '');
      isFirstRequest = false;
    }
  }
  
  return allVenues;
};

// ==================== Admin Game Week Management ====================

/**
 * Get game week validation status
 */
export const getGameWeekValidation = async (gameWeekId) => {
  const response = await api.get(
    `/gamification/admin/gameweeks/${gameWeekId}/validation/`
  );
  return response.data;
};

/**
 * Get game week statistics
 */
export const getGameWeekStatistics = async (gameWeekId) => {
  const response = await api.get(
    `/gamification/admin/gameweeks/${gameWeekId}/statistics/`
  );
  return response.data;
};

/**
 * Get game week participation data
 */
export const getGameWeekParticipation = async (gameWeekId) => {
  const response = await api.get(
    `/gamification/admin/gameweeks/${gameWeekId}/participation/`
  );
  return response.data;
};

/**
 * Force complete a game week
 */
export const forceCompleteGameWeek = async (gameWeekId) => {
  const response = await api.post(
    `/gamification/admin/gameweeks/${gameWeekId}/force-complete/`
  );
  return response.data;
};

// ==================== API Configuration Management ====================

/**
 * Get all API configurations
 */
export const getAPIConfigurations = async () => {
  const response = await api.get('/gamification/api-config/');
  return response.data;
};

/**
 * Create API configuration
 */
export const createAPIConfiguration = async (configData) => {
  const response = await api.post('/gamification/api-config/', configData);
  return response.data;
};

/**
 * Update API configuration
 */
export const updateAPIConfiguration = async (provider, configData) => {
  const response = await api.put(
    `/gamification/api-config/${provider}/`,
    configData
  );
  return response.data;
};

/**
 * Delete API configuration
 */
export const deleteAPIConfiguration = async (provider) => {
  const response = await api.delete(`/gamification/api-config/${provider}/`);
  return response.data;
};

/**
 * Test API connection
 */
export const testAPIConnection = async (configData) => {
  const response = await api.post(
    '/gamification/api-config/test-connection/',
    configData
  );
  return response.data;
};

/**
 * Get game fetch status
 */
export const getGameFetchStatus = async (gameId) => {
  const response = await api.get(`/gamification/games/${gameId}/fetch-status/`);
  return response.data;
};

/**
 * Retry game result fetch
 */
export const retryGameFetch = async (gameId) => {
  const response = await api.post(
    `/gamification/games/${gameId}/retry-fetch/`
  );
  return response.data;
};

/**
 * Manually enter game result
 */
export const manuallyEnterResult = async (gameId, resultData) => {
  const response = await api.post(
    `/gamification/games/${gameId}/manual-result/`,
    resultData
  );
  return response.data;
};

