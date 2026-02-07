import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DashboardLayout from '../components/layout/DashboardLayout';
import FanCamCapture from '../components/fancam/FanCamCapture';
import FanCamFeed from '../components/fancam/FanCamFeed';
import FanCamAvailabilityBadge from '../components/fancam/FanCamAvailabilityBadge';
import Loader from '../components/shared/Loader';
import useFanCam from '../hooks/useFanCam';
import api from '../services/api';
import usePageTitle from '../hooks/usePageTitle';
import { 
  getAvailableGames, 
  checkGameAvailability, 
  getTimeUntilWindow,
  isWindowActive,
  isWindowUpcoming,
  isWindowClosed
} from '../services/fancamAvailability';

const FanCamPage = () => {
  usePageTitle('FanCam');
  const { gameId } = useParams();
  const navigate = useNavigate();
  
  const [games, setGames] = useState([]);
  const [availableGames, setAvailableGames] = useState([]);
  const [selectedGame, setSelectedGame] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [countdownTime, setCountdownTime] = useState(null);
  const { reactToContent } = useFanCam();

  useEffect(() => {
    fetchGames();
  }, []);

  useEffect(() => {
    if (gameId && games.length > 0) {
      const game = games.find(g => g.id === parseInt(gameId));
      if (game) {
        setSelectedGame(game);
      }
    }
  }, [gameId, games]);

  // Filter available games whenever games list changes
  useEffect(() => {
    const filtered = getAvailableGames(games);
    setAvailableGames(filtered);
  }, [games]);

  // Update countdown timer for upcoming games
  useEffect(() => {
    if (!selectedGame) return;

    const availability = checkGameAvailability(selectedGame);
    if (availability.status === 'upcoming' && availability.window_start) {
      const updateCountdown = () => {
        const timeUntil = getTimeUntilWindow(availability.window_start);
        setCountdownTime(timeUntil);
      };

      updateCountdown();
      const interval = setInterval(updateCountdown, 60000); // Update every minute

      return () => clearInterval(interval);
    } else {
      setCountdownTime(null);
    }
  }, [selectedGame]);

  const fetchGames = async () => {
    try {
      // Fetch current game week games
      const response = await api.get('/gamification/gameweeks/current/');
      if (response.data && response.data.games) {
        setGames(response.data.games);
      }
      setLoading(false);
    } catch (err) {
      console.error('Error fetching games:', err);
      setLoading(false);
    }
  };

  const handleUploadSuccess = () => {
    // Refresh the feed
    setRefreshKey(prev => prev + 1);
  };

  const handleReact = async (contentId, reactionType) => {
    try {
      await reactToContent(contentId, reactionType);
      // Refresh feed after reaction
      setRefreshKey(prev => prev + 1);
    } catch (err) {
      console.error('Error reacting to content:', err);
    }
  };

  const isGameLive = (game) => {
    if (!game) return false;
    const now = new Date();
    const kickoff = new Date(game.kickoff_time);
    const matchEnd = new Date(kickoff.getTime() + 120 * 60000); // 2 hours after kickoff
    return now >= kickoff && now <= matchEnd;
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <Loader />
      </div>
    );
  }

  return (
    <DashboardLayout>
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
          Fan-Cam
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          Share your live reactions and connect with fans around the world
        </p>
      </div>

      {/* Game selector */}
      {availableGames.length > 0 && (
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Select a match
          </label>
          <select
            value={selectedGame?.id || ''}
            onChange={(e) => {
              const selectedId = e.target.value;
              if (selectedId) {
                navigate(`/fancam/${selectedId}`);
              } else {
                navigate('/fancam');
              }
            }}
            className="w-full md:w-auto px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:text-white"
          >
            <option value="">Choose a match...</option>
            {availableGames.map((game) => (
              <option key={game.id} value={game.id}>
                {game.home_team} vs {game.away_team} - {new Date(game.kickoff_time).toLocaleDateString()}
                {isGameLive(game) && ' 🔴 LIVE'}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* No games message */}
      {games.length === 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-8 text-center">
          <div className="text-6xl mb-4">📸</div>
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
            No Matches Available
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            Fan-Cam will be available when matches are scheduled. Check back soon!
          </p>
        </div>
      )}

      {/* No available games message (games exist but none are in availability window) */}
      {games.length > 0 && availableGames.length === 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-8 text-center">
          <div className="text-6xl mb-4">⏰</div>
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
            No Matches Currently Available
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mb-4">
            Fan-Cam is only available 24 hours before and after each match.
          </p>
          {games.some(game => isWindowUpcoming(game)) && (
            <div className="mt-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
              <p className="text-sm text-blue-700 dark:text-blue-300 font-medium mb-2">
                Upcoming Matches
              </p>
              <div className="space-y-2">
                {games
                  .filter(game => isWindowUpcoming(game))
                  .slice(0, 3)
                  .map(game => {
                    const availability = checkGameAvailability(game);
                    const windowDate = availability.window_start 
                      ? new Date(availability.window_start) 
                      : null;
                    return (
                      <div key={game.id} className="text-sm text-blue-600 dark:text-blue-400">
                        <div className="font-medium">
                          {game.home_team} vs {game.away_team}
                        </div>
                        {windowDate && (
                          <div className="text-xs text-blue-500 dark:text-blue-500">
                            Opens: {windowDate.toLocaleString()}
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>
            </div>
          )}
          {games.every(game => isWindowClosed(game)) && (
            <div className="mt-4 bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600 rounded-lg p-4">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                The availability window has closed for recent matches. New matches will be available soon.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Selected game content */}
      {selectedGame && (
        <div className="space-y-6">
          {/* Match info card */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
            <div className="flex flex-col space-y-4">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                    {selectedGame.home_team} vs {selectedGame.away_team}
                  </h2>
                  <p className="text-gray-600 dark:text-gray-400">
                    {new Date(selectedGame.kickoff_time).toLocaleString()}
                  </p>
                  {selectedGame.venue && (
                    <p className="text-sm text-gray-500 dark:text-gray-500">
                      📍 {selectedGame.venue}
                    </p>
                  )}
                </div>
                
                {isGameLive(selectedGame) && (
                  <div className="flex items-center space-x-2 bg-red-100 dark:bg-red-900 px-4 py-2 rounded-lg">
                    <span className="relative flex h-3 w-3">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                    </span>
                    <span className="text-red-800 dark:text-red-200 font-semibold">
                      LIVE
                    </span>
                  </div>
                )}
              </div>

              {/* Availability Badge */}
              <div className="flex items-center space-x-3">
                <FanCamAvailabilityBadge game={selectedGame} />
                {countdownTime && isWindowUpcoming(selectedGame) && (
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    Opens in {countdownTime}
                  </span>
                )}
              </div>

              {/* Window closed message */}
              {isWindowClosed(selectedGame) && (
                <div className="bg-gray-100 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg p-4">
                  <p className="text-sm text-gray-700 dark:text-gray-300">
                    ℹ️ The Fan-Cam window has closed for this match. Content is no longer available for viewing or uploading.
                  </p>
                </div>
              )}

              {/* Upcoming window message */}
              {isWindowUpcoming(selectedGame) && (
                <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                  <p className="text-sm text-blue-700 dark:text-blue-300">
                    ℹ️ Fan-Cam will open {countdownTime ? `in ${countdownTime}` : 'soon'}. You'll be able to upload and view content once the window opens.
                  </p>
                </div>
              )}

              {/* Capture button - only show if window is active */}
              {isWindowActive(selectedGame) && (
                <div className="mt-2">
                  <FanCamCapture
                    game={selectedGame}
                    gameId={selectedGame.id}
                    onUploadSuccess={handleUploadSuccess}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Fan-cam feed - only show if window is active */}
          {isWindowActive(selectedGame) && (
            <div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                {isGameLive(selectedGame) ? 'Live Fan Reactions' : 'Fan Reactions'}
              </h3>
              <FanCamFeed
                key={refreshKey}
                gameId={selectedGame.id}
                isLive={isGameLive(selectedGame)}
                onReact={handleReact}
              />
            </div>
          )}
        </div>
      )}
    </DashboardLayout>
  );
};

export default FanCamPage;
