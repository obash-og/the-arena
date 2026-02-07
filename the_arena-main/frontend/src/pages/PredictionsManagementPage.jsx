import { useState, useEffect } from "react";
import DashboardLayout from "../components/layout/DashboardLayout";
import GameWeekManagementTable from "../components/management/GameWeekManagementTable";
import GameWeekCreationWizard from "../components/management/GameWeekCreationWizard";
import GameWeekValidationChecklist from "../components/management/GameWeekValidationChecklist";
import GameSelectionInterface from "../components/management/GameSelectionInterface";
import PublishConfirmationModal from "../components/management/PublishConfirmationModal";
import GameWeekStatistics from "../components/management/GameWeekStatistics";
import ParticipationChart from "../components/management/ParticipationChart";
import APIConfigurationForm from "../components/management/APIConfigurationForm";
import GameFetchStatusBadge from "../components/management/GameFetchStatusBadge";
import ManualResultEntryModal from "../components/management/ManualResultEntryModal";
import Loader from "../components/shared/Loader";
import {
  getAllGameWeeks,
  createGameWeek,
  updateGameWeek,
  deleteGameWeek,
  publishGameWeek,
  unpublishGameWeek,
  getGameWeekGames,
  createGame,
  deleteGame,
  calculateGameWeekScores,
  getGameWeekStatistics,
  getGameWeekParticipation,
  getAPIConfigurations,
  createAPIConfiguration,
  updateAPIConfiguration,
  testAPIConnection,
  getGameFetchStatus,
  manuallyEnterResult,
} from "../services/managementApi";
import api from "../services/api";
import toast from "../utils/toast";
import usePageTitle from "../hooks/usePageTitle";

/**
 * PredictionsManagementPage component
 * Enhanced page for staff to manage predictions, game weeks, and games
 * Includes validation, statistics, API configuration, and manual result entry
 */
const PredictionsManagementPage = () => {
  usePageTitle("Predictions Management");

  const [activeTab, setActiveTab] = useState("gameweeks");
  const [gameWeeks, setGameWeeks] = useState([]);
  const [selectedGameWeek, setSelectedGameWeek] = useState(null);
  const [games, setGames] = useState([]);
  const [leagues, setLeagues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Statistics and participation data
  const [statistics, setStatistics] = useState(null);
  const [participationData, setParticipationData] = useState(null);
  const [statsLoading, setStatsLoading] = useState(false);

  // API configurations
  const [apiConfigs, setApiConfigs] = useState([]);
  const [apiConfigsLoading, setApiConfigsLoading] = useState(false);

  // Modals
  const [showGameWeekWizard, setShowGameWeekWizard] = useState(false);
  const [editingGameWeek, setEditingGameWeek] = useState(null);
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [publishingGameWeek, setPublishingGameWeek] = useState(null);
  const [showManualResultModal, setShowManualResultModal] = useState(false);
  const [selectedGame, setSelectedGame] = useState(null);
  const [showAPIConfigForm, setShowAPIConfigForm] = useState(false);
  const [editingAPIConfig, setEditingAPIConfig] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    // Listen for refresh events from GameSelectionInterface
    const handleRefreshGames = () => {
      if (selectedGameWeek) {
        fetchGames(selectedGameWeek.id);
      }
    };

    window.addEventListener('refreshGames', handleRefreshGames);
    return () => window.removeEventListener('refreshGames', handleRefreshGames);
  }, [selectedGameWeek]);

  useEffect(() => {
    if (activeTab === "games" && selectedGameWeek) {
      fetchGames(selectedGameWeek.id);
    } else if (activeTab === "statistics" && selectedGameWeek) {
      fetchStatistics(selectedGameWeek.id);
      fetchParticipation(selectedGameWeek.id);
    } else if (activeTab === "api-config") {
      fetchAPIConfigs();
    }
  }, [activeTab, selectedGameWeek?.id]); // Use selectedGameWeek.id to ensure proper dependency tracking

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [gameWeeksData, leaguesData] = await Promise.all([
        getAllGameWeeks(),
        api.get("/communities/leagues/"),
      ]);
      // Handle paginated response from DRF ViewSet
      const gameWeeksList = gameWeeksData.results || gameWeeksData;
      const leaguesList = leaguesData.data.results || leaguesData.data || [];
      setGameWeeks(gameWeeksList);
      setLeagues(leaguesList);
      if (gameWeeksList.length > 0 && !selectedGameWeek) {
        setSelectedGameWeek(gameWeeksList[0]);
      }
    } catch (err) {
      setError(err.message || "Failed to fetch data");
    } finally {
      setLoading(false);
    }
  };

  const fetchGames = async (gameWeekId) => {
    try {
      const gamesData = await getGameWeekGames(gameWeekId);
      // Handle paginated response
      const gamesList = gamesData.results || gamesData;
      // Force new array reference to trigger React re-render
      setGames([...gamesList]);
    } catch (err) {
      console.error("Failed to fetch games:", err);
      setGames([]); // Clear games on error
    }
  };

  const fetchStatistics = async (gameWeekId) => {
    try {
      setStatsLoading(true);
      const stats = await getGameWeekStatistics(gameWeekId);
      setStatistics(stats);
    } catch (err) {
      console.error("Failed to fetch statistics:", err);
      setStatistics(null);
    } finally {
      setStatsLoading(false);
    }
  };

  const fetchParticipation = async (gameWeekId) => {
    try {
      const participation = await getGameWeekParticipation(gameWeekId);
      setParticipationData(participation);
    } catch (err) {
      console.error("Failed to fetch participation:", err);
      setParticipationData(null);
    }
  };

  const fetchAPIConfigs = async () => {
    try {
      setApiConfigsLoading(true);
      const configs = await getAPIConfigurations();
      setApiConfigs(configs.results || configs);
    } catch (err) {
      console.error("Failed to fetch API configs:", err);
    } finally {
      setApiConfigsLoading(false);
    }
  };

  const handleCreateGameWeek = () => {
    setEditingGameWeek(null);
    setShowGameWeekWizard(true);
  };

  const handleEditGameWeek = (gameWeek) => {
    setEditingGameWeek(gameWeek);
    setShowGameWeekWizard(true);
  };

  const handleGameWeekFormSubmit = async (formData) => {
    try {
      if (editingGameWeek) {
        // Update via API
        const updatedGameWeek = await updateGameWeek(editingGameWeek.id, formData);
        toast.success(`Week ${formData.week_number} updated successfully`);

        // Immediately update the gameWeeks state with the updated game week
        setGameWeeks(prevGameWeeks =>
          prevGameWeeks.map(gw =>
            gw.id === editingGameWeek.id ? updatedGameWeek : gw
          )
        );

        // Update selectedGameWeek if it's the one being edited
        if (selectedGameWeek && selectedGameWeek.id === editingGameWeek.id) {
          setSelectedGameWeek(updatedGameWeek);
        }
      } else {
        // Create new game week
        const newGameWeek = await createGameWeek(formData);
        toast.success(`Week ${newGameWeek.week_number} created successfully`);

        // Add to gameWeeks list
        setGameWeeks(prevGameWeeks => [...prevGameWeeks, newGameWeek]);
        setSelectedGameWeek(newGameWeek);
        setActiveTab("games");
      }

      setShowGameWeekWizard(false);
      setEditingGameWeek(null);
    } catch (err) {
      toast.error(err.message || "Failed to save game week");
      throw err;
    }
  };

  const handleDeleteGameWeek = async (gameWeek) => {
    try {
      await deleteGameWeek(gameWeek.id);
      toast.success(`Week ${gameWeek.week_number} deleted successfully`);
      await fetchData();
    } catch (err) {
      toast.error(err.message || "Failed to delete game week");
    }
  };

  const handlePublishGameWeek = async (gameWeek) => {
    setPublishingGameWeek(gameWeek);
    await fetchGames(gameWeek.id);
    setShowPublishModal(true);
  };

  const handleConfirmPublish = async () => {
    if (!publishingGameWeek) return;

    try {
      await publishGameWeek(publishingGameWeek.id);
      toast.success(`Week ${publishingGameWeek.week_number} published successfully`);
      setShowPublishModal(false);
      setPublishingGameWeek(null);
      await fetchData();
    } catch (err) {
      toast.error(err.message || "Failed to publish game week");
    }
  };

  const handleUnpublishGameWeek = async (gameWeek) => {
    try {
      await unpublishGameWeek(gameWeek.id);
      toast.success(`Week ${gameWeek.week_number} unpublished successfully`);
      await fetchData();
    } catch (err) {
      toast.error(err.message || "Failed to unpublish game week");
    }
  };

  const handleViewGames = (gameWeek) => {
    setSelectedGameWeek(gameWeek);
    setActiveTab("games");
  };

  const handleAddGame = async (formData) => {
    try {
      const newGame = await createGame(formData);
      // Optimistically add the new game to the list
      setGames(prevGames => {
        const updated = [...prevGames, newGame];
        return updated;
      });

      toast.success("Game added successfully");

      // Refresh game weeks to update counts
      await fetchData();

    } catch (err) {
      console.error('=== ERROR ADDING GAME ===', err);
      toast.error(err.message || "Failed to add game");
      throw err;
    }
  };

  const handleRemoveGame = async (gameId) => {
    try {
      await deleteGame(gameId);
      toast.success("Game removed successfully");
      await fetchGames(selectedGameWeek.id);
      await fetchData(); // Refresh game weeks to update counts
    } catch (err) {
      toast.error(err.message || "Failed to remove game");
    }
  };

  const handleManualResult = (game) => {
    setSelectedGame(game);
    setShowManualResultModal(true);
  };

  const handleManualResultSubmit = async (resultData) => {
    try {
      await manuallyEnterResult(selectedGame.id, resultData);
      toast.success("Result saved successfully");
      setShowManualResultModal(false);
      setSelectedGame(null);
      await fetchGames(selectedGameWeek.id);
    } catch (err) {
      toast.error(err.message || "Failed to save result");
      throw err;
    }
  };

  const handleCalculateScores = async () => {
    if (!selectedGameWeek) return;

    try {
      await calculateGameWeekScores(selectedGameWeek.id);
      toast.success(`Scores calculated successfully for Week ${selectedGameWeek.week_number}`);
    } catch (err) {
      toast.error(err.message || "Failed to calculate scores");
    }
  };

  const handleAddAPIConfig = () => {
    setEditingAPIConfig(null);
    setShowAPIConfigForm(true);
  };

  const handleEditAPIConfig = (config) => {
    setEditingAPIConfig(config);
    setShowAPIConfigForm(true);
  };

  const handleAPIConfigSubmit = async (formData) => {
    try {
      if (editingAPIConfig) {
        await updateAPIConfiguration(editingAPIConfig.provider, formData);
        toast.success("API configuration updated successfully");
      } else {
        await createAPIConfiguration(formData);
        toast.success("API configuration created successfully");
      }
      setShowAPIConfigForm(false);
      setEditingAPIConfig(null);
      await fetchAPIConfigs();
    } catch (err) {
      toast.error(err.message || "Failed to save API configuration");
      throw err;
    }
  };

  const handleTestAPIConnection = async (configData) => {
    try {
      const result = await testAPIConnection(configData);
      return result;
    } catch (err) {
      return {
        success: false,
        message: err.message || "Connection test failed",
      };
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Predictions
          </h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            Manage game weeks, games, and results
          </p>
        </div>

        {/* Tabs */}
        <div className="mb-6 border-b border-gray-200 dark:border-gray-700">
          <nav className="-mb-px flex space-x-8 overflow-x-auto">
            <button
              onClick={() => setActiveTab("gameweeks")}
              className={`${
                activeTab === "gameweeks"
                  ? "border-primary-500 text-primary-600 dark:text-primary-400"
                  : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600"
              } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
            >
              Game Weeks
            </button>
            <button
              onClick={() => setActiveTab("games")}
              className={`${
                activeTab === "games"
                  ? "border-primary-500 text-primary-600 dark:text-primary-400"
                  : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600"
              } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
            >
              Games & Results
            </button>
            <button
              onClick={() => setActiveTab("statistics")}
              disabled={!selectedGameWeek}
              className={`${
                activeTab === "statistics"
                  ? "border-primary-500 text-primary-600 dark:text-primary-400"
                  : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600"
              } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              Statistics
            </button>
            <button
              onClick={() => setActiveTab("api-config")}
              className={`${
                activeTab === "api-config"
                  ? "border-primary-500 text-primary-600 dark:text-primary-400"
                  : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600"
              } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
            >
              API Config
            </button>
          </nav>
        </div>

        {/* Game Weeks Tab */}
        {activeTab === "gameweeks" && (
          <>
            <div className="mb-6 flex justify-end">
              <button
                onClick={handleCreateGameWeek}
                className="flex items-center justify-center px-4 py-2
                  bg-primary-600 text-white rounded-lg hover:bg-primary-700"
              >
                <svg
                  className="w-5 h-5 mr-2"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 4v16m8-8H4"
                  />
                </svg>
                Create Game Week
              </button>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
              {loading ? (
                <div className="py-12">
                  <Loader />
                </div>
              ) : error ? (
                <div
                  className="py-12 text-center text-red-600
                  dark:text-red-400"
                >
                  {error}
                </div>
              ) : (
                <GameWeekManagementTable
                  gameWeeks={gameWeeks}
                  onEdit={handleEditGameWeek}
                  onDelete={handleDeleteGameWeek}
                  onPublish={handlePublishGameWeek}
                  onUnpublish={handleUnpublishGameWeek}
                  onViewGames={handleViewGames}
                />
              )}
            </div>
          </>
        )}

        {/* Games Tab */}
        {activeTab === "games" && (
          <>
            <div className="mb-6 flex justify-between items-center">
              <div>
                <label
                  className="block text-sm font-medium text-gray-700
                  dark:text-gray-300 mb-2"
                >
                  Select Game Week
                </label>
                <select
                  value={selectedGameWeek?.id || ""}
                  onChange={(e) => {
                    const gwId = parseInt(e.target.value, 10);
                    const gw = gameWeeks.find((gw) => gw.id === gwId);
                    if (gw) {
                      setSelectedGameWeek(gw);
                      setGames([]); // Clear games immediately to show loading state
                    }
                  }}
                  className="px-4 py-2 border border-gray-300
                    dark:border-gray-600 rounded-lg dark:bg-gray-700
                    dark:text-white"
                >
                  {gameWeeks.length === 0 && (
                    <option value="">No game weeks available</option>
                  )}
                  {gameWeeks.map((gw) => (
                    <option key={gw.id} value={gw.id}>
                      Week {gw.week_number} - {gw.season}
                      {gw.is_published ? " (Published)" : " (Draft)"}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex space-x-3">
                <button
                  onClick={handleCalculateScores}
                  disabled={!selectedGameWeek?.is_completed}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg
                    hover:bg-green-700 disabled:opacity-50
                    disabled:cursor-not-allowed"
                >
                  Calculate Scores
                </button>
              </div>
            </div>

            {/* Validation Checklist */}
            {selectedGameWeek && !selectedGameWeek.is_published && (
              <div className="mb-6">
                <GameWeekValidationChecklist
                  gameWeek={selectedGameWeek}
                  games={games}
                />
              </div>
            )}

            {/* Game Selection Interface */}
            {selectedGameWeek && (
              <GameSelectionInterface
                key={`games-${selectedGameWeek.id}`}
                gameWeek={selectedGameWeek}
                games={games}
                leagues={leagues}
                onAddGame={handleAddGame}
                onRemoveGame={handleRemoveGame}
              />
            )}
          </>
        )}

        {/* Statistics Tab */}
        {activeTab === "statistics" && selectedGameWeek && (
          <div className="space-y-6">
            <GameWeekStatistics
              gameWeek={selectedGameWeek}
              statistics={statistics}
              loading={statsLoading}
            />
            <ParticipationChart
              gameWeek={selectedGameWeek}
              participationData={participationData}
              loading={statsLoading}
            />
          </div>
        )}

        {/* API Configuration Tab */}
        {activeTab === "api-config" && (
          <>
            <div className="mb-6 flex justify-end">
              <button
                onClick={handleAddAPIConfig}
                className="flex items-center justify-center px-4 py-2
                  bg-primary-600 text-white rounded-lg hover:bg-primary-700"
              >
                <svg
                  className="w-5 h-5 mr-2"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 4v16m8-8H4"
                  />
                </svg>
                Add API Configuration
              </button>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
              {apiConfigsLoading ? (
                <div className="py-12">
                  <Loader />
                </div>
              ) : apiConfigs.length === 0 ? (
                <div
                  className="text-center py-12 text-gray-500
                  dark:text-gray-400"
                >
                  No API configurations found. Add one to enable automatic
                  result fetching.
                </div>
              ) : (
                <div className="divide-y divide-gray-200 dark:divide-gray-700">
                  {apiConfigs.map((config) => (
                    <div
                      key={config.provider}
                      className="p-6 hover:bg-gray-50 dark:hover:bg-gray-700"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <h4
                            className="text-lg font-semibold text-gray-900
                            dark:text-white"
                          >
                            {config.provider === "api_football"
                              ? "API-Football"
                              : "Football-Data.org"}
                          </h4>
                          <p
                            className="text-sm text-gray-600
                            dark:text-gray-400 mt-1"
                          >
                            {config.base_url}
                          </p>
                          <p
                            className="text-xs text-gray-500
                            dark:text-gray-500 mt-1"
                          >
                            Rate limit: {config.rate_limit_per_minute} req/min
                          </p>
                        </div>
                        <div className="flex items-center space-x-4">
                          <span
                            className={`px-3 py-1 text-sm font-medium
                              rounded-full ${
                                config.is_active
                                  ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300"
                                  : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300"
                              }`}
                          >
                            {config.is_active ? "Active" : "Inactive"}
                          </span>
                          <button
                            onClick={() => handleEditAPIConfig(config)}
                            className="text-primary-600 hover:text-primary-900
                              dark:text-primary-400
                              dark:hover:text-primary-300"
                          >
                            Edit
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {/* Modals */}
        {showGameWeekWizard && (
          <GameWeekCreationWizard
            gameWeek={editingGameWeek}
            onSubmit={handleGameWeekFormSubmit}
            onCancel={() => {
              setShowGameWeekWizard(false);
              setEditingGameWeek(null);
            }}
          />
        )}

        {showPublishModal && publishingGameWeek && (
          <PublishConfirmationModal
            gameWeek={publishingGameWeek}
            games={games}
            onConfirm={handleConfirmPublish}
            onCancel={() => {
              setShowPublishModal(false);
              setPublishingGameWeek(null);
            }}
          />
        )}

        {showManualResultModal && selectedGame && (
          <ManualResultEntryModal
            game={selectedGame}
            onSubmit={handleManualResultSubmit}
            onCancel={() => {
              setShowManualResultModal(false);
              setSelectedGame(null);
            }}
          />
        )}

        {showAPIConfigForm && (
          <APIConfigurationForm
            config={editingAPIConfig}
            onSubmit={handleAPIConfigSubmit}
            onCancel={() => {
              setShowAPIConfigForm(false);
              setEditingAPIConfig(null);
            }}
            onTestConnection={handleTestAPIConnection}
          />
        )}
      </div>
    </DashboardLayout>
  );
};

export default PredictionsManagementPage;
