import api from "./api";

/**
 * Post API helpers
 */

// Create a new post
export const createPost = async (postData) => {
  const formData = new FormData();

  formData.append("post_type", postData.post_type);

  if (postData.content) {
    formData.append("content", postData.content);
  }

  if (postData.image) {
    formData.append("image", postData.image);
  }

  if (postData.video_url) {
    formData.append("video_url", postData.video_url);
  }

  if (postData.league_tags && postData.league_tags.length > 0) {
    postData.league_tags.forEach((tag) => {
      formData.append("league_tags", tag);
    });
  }

  if (postData.community) {
    formData.append("community", postData.community);
  }

  const response = await api.post("/posts/", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return response.data;
};

// Update an existing post
export const updatePost = async (postId, postData) => {
  const formData = new FormData();

  formData.append("post_type", postData.post_type);

  if (postData.content) {
    formData.append("content", postData.content);
  }

  if (postData.image) {
    formData.append("image", postData.image);
  }

  if (postData.video_url) {
    formData.append("video_url", postData.video_url);
  }

  if (postData.league_tags && postData.league_tags.length > 0) {
    postData.league_tags.forEach((tag) => {
      formData.append("league_tags", tag);
    });
  }

  const response = await api.put(`/posts/${postId}/`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return response.data;
};

// Delete a post
export const deletePost = async (postId) => {
  await api.delete(`/posts/${postId}/`);
};

// Get posts feed
export const getPosts = async (params = {}) => {
  const response = await api.get("/posts/", { params });
  return response.data;
};

// Get single post
export const getPost = async (postId) => {
  const response = await api.get(`/posts/${postId}/`);
  return response.data;
};

/**
 * Post engagement API helpers
 */

// Upvote a post
export const upvotePost = async (postId) => {
  const response = await api.post(`/posts/${postId}/upvote/`);
  return response.data;
};

// Downvote a post
export const downvotePost = async (postId) => {
  const response = await api.post(`/posts/${postId}/downvote/`);
  return response.data;
};

// Like a post
export const likePost = async (postId) => {
  const response = await api.post(`/posts/${postId}/like/`);
  return response.data;
};

// Save a post
export const savePost = async (postId) => {
  const response = await api.post(`/posts/${postId}/save/`);
  return response.data;
};

// Unsave a post
export const unsavePost = async (postId) => {
  const response = await api.delete(`/posts/${postId}/save/`);
  return response.data;
};

// Share a post to feed (internal share)
export const sharePost = async (postId) => {
  const response = await api.post(`/posts/${postId}/share/`);
  return response.data;
};

// Unshare a post from feed
export const unsharePost = async (postId) => {
  const response = await api.delete(`/posts/${postId}/share/`);
  return response.data;
};

// Track external share action
export const trackShareAction = async (postId, shareType) => {
  const response = await api.post(`/posts/${postId}/share/track/`, {
    share_type: shareType,
  });
  return response.data;
};

// Create a quote post
export const createQuotePost = async (originalPostId, commentary) => {
  const response = await api.post("/quote-posts/", {
    original_post_id: originalPostId,
    commentary: commentary,
  });
  return response.data;
};

// Get quote posts
export const getQuotePosts = async (params = {}) => {
  const response = await api.get("/quote-posts/", { params });
  return response.data;
};

// Upvote a quote post
export const upvoteQuotePost = async (quotePostId) => {
  const response = await api.post(`/quote-posts/${quotePostId}/upvote/`);
  return response.data;
};

// Downvote a quote post
export const downvoteQuotePost = async (quotePostId) => {
  const response = await api.post(`/quote-posts/${quotePostId}/downvote/`);
  return response.data;
};

// Like a quote post
export const likeQuotePost = async (quotePostId) => {
  const response = await api.post(`/quote-posts/${quotePostId}/like/`);
  return response.data;
};

// Get comments for a quote post
export const getQuotePostComments = async (quotePostId) => {
  const response = await api.get(`/quote-posts/${quotePostId}/comments/`);
  return response.data;
};

// Add comment to a quote post
export const addQuotePostComment = async (quotePostId, content) => {
  const response = await api.post(`/quote-posts/${quotePostId}/add_comment/`, {
    content: content,
  });
  return response.data;
};

/**
 * Comment API helpers
 */

// Get comments for a post
export const getComments = async (postId) => {
  const response = await api.get(`/posts/${postId}/comments/`);
  return response.data;
};

// Add a comment to a post
export const addComment = async (postId, content) => {
  const response = await api.post(`/posts/${postId}/comments/`, { content });
  return response.data;
};

// Update a comment
export const updateComment = async (commentId, content) => {
  const response = await api.put(`/comments/${commentId}/`, { content });
  return response.data;
};

// Delete a comment
export const deleteComment = async (commentId) => {
  await api.delete(`/comments/${commentId}/`);
};

/**
 * Hashtag API helpers
 */

// Get trending hashtags
export const getTrendingHashtags = async () => {
  const response = await api.get("/hashtags/trending/");
  return response.data;
};

/**
 * Community API helpers
 */

// Get all communities
export const getCommunities = async (params = {}) => {
  const response = await api.get("/communities/", { params });
  return response.data;
};

// Get community details
export const getCommunity = async (slug) => {
  const response = await api.get(`/communities/${slug}/`);
  return response.data;
};

// Join a community
export const joinCommunity = async (slug) => {
  const response = await api.post(`/communities/${slug}/join/`);
  return response.data;
};

// Leave a community
export const leaveCommunity = async (slug) => {
  const response = await api.delete(`/communities/${slug}/leave/`);
  return response.data;
};

// Get user's communities
export const getMyCommunities = async () => {
  const response = await api.get("/communities/my-communities/");
  return response.data;
};

// Get community posts
export const getCommunityPosts = async (slug, params = {}) => {
  const response = await api.get(`/communities/${slug}/posts/`, { params });
  return response.data;
};

/**
 * Gamification API helpers
 */

// Get current game week
export const getCurrentGameWeek = async () => {
  const response = await api.get("/gamification/gameweeks/current/");
  return response.data;
};

// Get games for a game week
export const getGameWeekGames = async (gameWeekId) => {
  const response = await api.get(
    `/gamification/gameweeks/${gameWeekId}/games/`
  );
  return response.data;
};

// Get user's predictions for a game week
export const getUserPredictions = async (gameWeekId) => {
  const response = await api.get(
    `/gamification/predictions/gameweek/${gameWeekId}/`
  );
  return response.data;
};

// Submit predictions for a game week
export const submitPredictions = async (gameWeekId, predictions) => {
  const response = await api.post("/gamification/predictions/submit/", {
    game_week_id: gameWeekId,
    predictions,
  });
  return response.data;
};

// Update a single prediction
export const updatePrediction = async (predictionId, predictedResult) => {
  const response = await api.put(`/gamification/predictions/${predictionId}/`, {
    predicted_result: predictedResult,
  });
  return response.data;
};

// Get global leaderboard
export const getGlobalLeaderboard = async () => {
  const response = await api.get(
    "/gamification/leaderboards/global_leaderboard/"
  );
  return response.data;
};

// Get league-specific leaderboard
export const getLeagueLeaderboard = async (leagueCode) => {
  const response = await api.get(
    `/gamification/leaderboards/league/${leagueCode}/`
  );
  return response.data;
};

// Get user statistics
export const getUserStats = async (userId) => {
  const response = await api.get(`/gamification/users/stats/${userId}/`);
  return response.data;
};

// Get user's seasonal achievements
export const getUserAchievements = async (userId = null) => {
  const url = userId
    ? `/gamification/achievements/?user_id=${userId}`
    : "/gamification/achievements/";
  const response = await api.get(url);
  return response.data;
};

// Get recent game week winners
export const getGameWeekWinners = async () => {
  const response = await api.get(
    "/gamification/achievements/gameweek-winners/"
  );
  return response.data;
};

// Get monthly top 10
export const getMonthlyTop10 = async (year, month) => {
  const response = await api.get(
    `/gamification/achievements/monthly-top10/${year}/${month}/`
  );
  return response.data;
};

// Get user analytics
export const getUserAnalytics = async () => {
  const response = await api.get("/gamification/analytics/me/");
  return response.data;
};

// Get analytics trend
export const getAnalyticsTrend = async (weeks = 10) => {
  const response = await api.get("/gamification/analytics/me/trend/", {
    params: { weeks },
  });
  return response.data;
};

// Get platform average
export const getPlatformAverage = async () => {
  const response = await api.get("/gamification/analytics/platform-average/");
  return response.data;
};

// Get game week results for a user
export const getGameWeekResults = async (gameWeekId) => {
  const response = await api.get(
    `/gamification/users/stats/gameweek-results/${gameWeekId}/`
  );
  return response.data;
};

// Get list of completed game weeks
export const getCompletedGameWeeks = async () => {
  const response = await api.get(
    "/gamification/users/stats/completed-gameweeks/"
  );
  return response.data;
};

/**
 * User Profile API helpers
 */

// Get user profile
export const getUserProfile = async (userId) => {
  const response = await api.get(`/users/${userId}/`);
  return response.data;
};

// Get current user profile
export const getCurrentUserProfile = async () => {
  const response = await api.get("/users/profile/");
  return response.data;
};

// Update user profile
export const updateUserProfile = async (profileData) => {
  const formData = new FormData();

  if (profileData.username) {
    formData.append("username", profileData.username);
  }

  if (profileData.email) {
    formData.append("email", profileData.email);
  }

  if (profileData.bio !== undefined) {
    formData.append("bio", profileData.bio);
  }

  if (profileData.profile_picture) {
    formData.append("profile_picture", profileData.profile_picture);
  }

  const response = await api.put("/users/profile/", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return response.data;
};

// Follow a user
export const followUser = async (userId, confirmedPermanent = true) => {
  const response = await api.post(`/users/${userId}/follow/`, {
    confirmed_permanent: confirmedPermanent,
  });
  return response.data;
};

// Unfollow a user
export const unfollowUser = async (userId) => {
  const response = await api.delete(`/users/${userId}/follow/`);
  return response.data;
};

// Get user's followers
export const getUserFollowers = async (userId) => {
  const response = await api.get(`/users/${userId}/followers/`);
  return response.data;
};

// Get users being followed
export const getUserFollowing = async (userId) => {
  const response = await api.get(`/users/${userId}/following/`);
  return response.data;
};

// Get user's posts
export const getUserPosts = async (userId, params = {}) => {
  const response = await api.get("/posts/", {
    params: { ...params, author: userId },
  });
  return response.data;
};

// Get user's saved posts
export const getSavedPosts = async () => {
  const response = await api.get("/posts/saved/");
  return response.data;
};

// Get user's predictions
export const getUserPredictionsHistory = async (userId, params = {}) => {
  const response = await api.get("/predictions/", {
    params: { ...params, user: userId },
  });
  return response.data;
};

// Search users by email
export const searchUsers = async (query) => {
  const response = await api.get("/users/", {
    params: { search: query },
  });
  return response.data;
};

// Global search across users, posts, and communities
export const globalSearch = async (query) => {
  const [users, posts, communities] = await Promise.all([
    api.get("/users/", { params: { search: query } }),
    api.get("/posts/", { params: { search: query } }),
    api.get("/communities/", { params: { search: query } }),
  ]);

  return {
    users: users.data.results || users.data || [],
    posts: posts.data.results || posts.data || [],
    communities: communities.data.results || communities.data || [],
  };
};

/**
 * Search API helpers
 */

// Get search suggestions with categorized results
export const getSearchSuggestions = async (query, limit = 5) => {
  const response = await api.get("/search/suggestions/", {
    params: {
      q: query,
      limit: Math.min(limit, 10), // Max 10 per backend constraint
    },
  });
  return response.data;
};

// Track search analytics (for future implementation)
export const trackSearchAnalytics = async (
  query,
  resultType = null,
  resultId = null
) => {
  try {
    // This is a placeholder for future analytics implementation
    // Could be sent to an analytics endpoint or service
    console.debug("Search analytics:", {
      query,
      resultType,
      resultId,
      timestamp: new Date().toISOString(),
    });

    // Example future implementation:
    // await api.post('/analytics/search/', {
    //   query,
    //   result_type: resultType,
    //   result_id: resultId,
    //   timestamp: new Date().toISOString()
    // });
  } catch (error) {
    // Silently fail analytics tracking to not disrupt user experience
    console.error("Failed to track search analytics:", error);
  }
};

/**
 * Page API helpers
 */

// Get a single page by slug
export const fetchPage = async (slug) => {
  const response = await api.get(`/pages/${slug}/`);
  return response.data;
};

// Get list of pages with pagination
export const fetchPages = async (page = 1, pageSize = 20) => {
  const response = await api.get("/pages/", {
    params: {
      page,
      page_size: pageSize,
    },
  });
  return response.data;
};

/**
 * Feedback API helpers
 */

// Submit feedback
export const submitFeedback = async (feedbackData) => {
  const response = await api.post("/feedback/", feedbackData);
  return response.data;
};

// Get user's feedback history
export const getFeedbackHistory = async () => {
  const response = await api.get("/feedback/my-feedback/");
  return response.data;
};

/**
 * Notification API helpers
 */

// Get user notifications
export const getNotifications = async (params = {}) => {
  const response = await api.get("/notifications/", { params });
  return response.data;
};

// Mark notification as read
export const markNotificationAsRead = async (notificationId) => {
  const response = await api.put(`/notifications/${notificationId}/read/`);
  return response.data;
};

// Mark all notifications as read
export const markAllNotificationsAsRead = async () => {
  const response = await api.put("/notifications/read-all/");
  return response.data;
};

// Delete notification
export const deleteNotification = async (notificationId) => {
  await api.delete(`/notifications/${notificationId}/`);
};

// Get unread notification count
export const getUnreadNotificationCount = async () => {
  const response = await api.get("/notifications/", {
    params: { is_read: false, limit: 1 },
  });
  return response.data.count || 0;
};

// Get unread badge celebrations
export const getUnreadCelebrations = async () => {
  const response = await api.get("/notifications/unread-celebrations/");
  return response.data;
};

// Mark celebration as viewed
export const markCelebrationViewed = async (notificationId) => {
  const response = await api.post("/notifications/mark-celebration-viewed/", {
    notification_id: notificationId,
  });
  return response.data;
};

// Grouped API exports for convenience
export const postAPI = {
  createPost,
  updatePost,
  deletePost,
  getPosts,
  getPost,
  upvotePost,
  downvotePost,
  likePost,
  savePost,
  unsavePost,
  sharePost,
  unsharePost,
  trackShareAction,
  createQuotePost,
  getQuotePosts,
  upvoteQuotePost,
  downvoteQuotePost,
  likeQuotePost,
  getQuotePostComments,
  addQuotePostComment,
};

export const commentAPI = {
  getComments,
  addComment,
  updateComment,
  deleteComment,
};

export const userAPI = {
  getUserProfile,
  getCurrentUserProfile,
  updateUserProfile,
  followUser,
  unfollowUser,
  getUserFollowers,
  getUserFollowing,
  getUserPosts,
  getSavedPosts,
  getUserPredictionsHistory,
  searchUsers,
};

export const communityAPI = {
  getCommunities,
  getCommunity,
  joinCommunity,
  leaveCommunity,
  getMyCommunities,
  getCommunityPosts,
};

export const gamificationAPI = {
  getCurrentGameWeek,
  getGameWeekGames,
  getUserPredictions,
  submitPredictions,
  updatePrediction,
  getGlobalLeaderboard,
  getLeagueLeaderboard,
  getUserStats,
  getUserAchievements,
  getGameWeekWinners,
  getMonthlyTop10,
  getUserAnalytics,
  getAnalyticsTrend,
  getPlatformAverage,
  getGameWeekResults,
  getCompletedGameWeeks,
};

export const feedbackAPI = {
  submitFeedback,
  getFeedbackHistory,
};

export const notificationAPI = {
  getNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
  getUnreadNotificationCount,
  getUnreadCelebrations,
  markCelebrationViewed,
};

export const hashtagAPI = {
  getTrendingHashtags,
};

export const pageAPI = {
  fetchPage,
  fetchPages,
};

export const searchAPI = {
  globalSearch,
  getSearchSuggestions,
  trackSearchAnalytics,
};

// Default export with all APIs
export default {
  // Posts
  createPost,
  updatePost,
  deletePost,
  getPosts,
  getPost,

  // Engagement
  upvotePost,
  downvotePost,
  likePost,
  savePost,
  unsavePost,
  sharePost,
  unsharePost,
  trackShareAction,

  // Comments
  getComments,
  addComment,
  updateComment,
  deleteComment,

  // Hashtags
  getTrendingHashtags,

  // Communities
  getCommunities,
  getCommunity,
  joinCommunity,
  leaveCommunity,
  getMyCommunities,
  getCommunityPosts,

  // Gamification
  getCurrentGameWeek,
  getGameWeekGames,
  getUserPredictions,
  submitPredictions,
  updatePrediction,
  getGlobalLeaderboard,
  getLeagueLeaderboard,
  getUserStats,
  getUserAchievements,
  getGameWeekWinners,
  getMonthlyTop10,
  getUserAnalytics,
  getAnalyticsTrend,
  getPlatformAverage,
  getGameWeekResults,
  getCompletedGameWeeks,

  // User Profile
  getUserProfile,
  getCurrentUserProfile,
  updateUserProfile,
  followUser,
  unfollowUser,
  getUserFollowers,
  getUserFollowing,
  getUserPosts,
  getSavedPosts,
  getUserPredictionsHistory,

  // Feedback
  submitFeedback,
  getFeedbackHistory,

  // Notifications
  getNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
  getUnreadNotificationCount,
  getUnreadCelebrations,
  markCelebrationViewed,

  // User Search
  searchUsers,
  globalSearch,

  // Search Suggestions
  getSearchSuggestions,
  trackSearchAnalytics,

  // Pages
  fetchPage,
  fetchPages,
};
