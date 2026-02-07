import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import DashboardLayout from "../components/layout/DashboardLayout";
import Header from "../components/layout/Header";
import MobileNav from "../components/layout/MobileNav";
import GameWeekHeader from "../components/predictions/GameWeekHeader";
import GamesList from "../components/predictions/GamesList";
import PredictionSubmitButton from "../components/predictions/PredictionSubmitButton";
import MobileGameCard from "../components/predictions/MobileGameCard";
import MobileProgressBar from "../components/predictions/MobileProgressBar";
import MobileDeadlineTimer from "../components/predictions/MobileDeadlineTimer";
import MobileSubmitButton from "../components/predictions/MobileSubmitButton";
import MobilePredictionConfirmation from "../components/predictions/MobilePredictionConfirmation";
import Loader from "../components/shared/Loader";
import usePredictions from "../hooks/usePredictions";
import useResponsive from "../hooks/useResponsive";
import { getCurrentGameWeek, getGameWeekGames } from "../services/apiHelpers";
import { getAllGameWeeks } from "../services/managementApi";
import usePageTitle from "../hooks/usePageTitle";
import toast from "../utils/toast";

const PredictionsPage = () => {
  usePageTitle("Predictions");
  const [gameWeek, setGameWeek] = useState(null);
  const [allGameWeeks, setAllGameWeeks] = useState([]);
  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showSuccessBanner, setShowSuccessBanner] = useState(false);

  // Detect screen size for responsive rendering
  const { isMobile } = useResponsive();

  const {
    predictions,
    hasSubmitted,
    isSubmitting,
    error: predictionError,
    updatePrediction,
    submitPredictions: submitPredictionsHook,
    updateSubmittedPredictions,
    getPredictionStats,
    setError: setPredictionError,
  } = usePredictions(gameWeek?.id, games);

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch all game weeks and current game week in parallel
      const [allGameWeeksData, currentGameWeekData] = await Promise.all([
        getAllGameWeeks(),
        getCurrentGameWeek(),
      ]);

      // Handle paginated response
      const gameWeeksList = allGameWeeksData.results || allGameWeeksData;

      // Sort by season and week number (most recent first)
      const sortedGameWeeks = gameWeeksList.sort((a, b) => {
        if (a.season !== b.season) {
          return b.season.localeCompare(a.season);
        }
        return b.week_number - a.week_number;
      });

      setAllGameWeeks(sortedGameWeeks);
      setGameWeek(currentGameWeekData);

      // Fetch games for the current game week
      const gamesData = await getGameWeekGames(currentGameWeekData.id);
      setGames(gamesData);
    } catch (err) {
      console.error("Error fetching game week:", err);
      setError(err.message || "Failed to load game week. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleGameWeekChange = async (gameWeekId) => {
    try {
      setLoading(true);
      setError(null);

      const selectedGameWeek = allGameWeeks.find(
        (gw) => gw.id === parseInt(gameWeekId)
      );

      if (!selectedGameWeek) return;

      setGameWeek(selectedGameWeek);

      // Fetch games for the selected game week
      const gamesData = await getGameWeekGames(selectedGameWeek.id);
      setGames(gamesData);
    } catch (err) {
      console.error("Error fetching game week:", err);
      toast.error("Failed to load game week");
    } finally {
      setLoading(false);
    }
  };

  const getGameWeekLabel = (gw) => {
    let label = `Week ${gw.week_number} - ${gw.season}`;
    if (gw.is_published && !gw.is_completed) {
      label += " 🟢 Active";
    } else if (gw.is_completed) {
      label += " ✓ Completed";
    } else if (!gw.is_published) {
      label += " 🔒 Upcoming";
    }
    return label;
  };

  const handlePredictionChange = (gameId, prediction) => {
    updatePrediction(gameId, prediction);
    // Clear any previous errors when user makes changes
    if (predictionError) {
      setPredictionError(null);
    }
  };

  const handleSubmit = async () => {
    let result;

    if (hasSubmitted) {
      // Update existing predictions
      result = await updateSubmittedPredictions(gameWeek.id, games);
    } else {
      // Submit new predictions
      result = await submitPredictionsHook(gameWeek.id, games);
    }

    if (result.success) {
      if (isMobile) {
        // Show mobile confirmation screen
        setShowConfirmation(true);
      } else {
        // Show desktop success banner and toast
        setShowSuccessBanner(true);
        toast.success(hasSubmitted ? "Predictions updated successfully!" : "Predictions submitted successfully!");
        
        // Auto-hide success banner after 10 seconds
        setTimeout(() => {
          setShowSuccessBanner(false);
        }, 10000);
      }
    } else {
      // Error is already set in the hook, but show toast for better UX
      if (!isMobile) {
        toast.error(result.error || "Failed to submit predictions");
      }
    }
  };

  const handleCloseConfirmation = () => {
    setShowConfirmation(false);
  };

  const handleReviewPredictions = () => {
    setShowConfirmation(false);
    // Scroll to top to review predictions
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const isDeadlinePassed =
    gameWeek && new Date(gameWeek.prediction_deadline) < new Date();
  const stats = getPredictionStats(games);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader />
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-6">
          <p className="text-red-800 dark:text-red-300">{error}</p>
          <button
            onClick={fetchInitialData}
            className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  // Show mobile confirmation screen
  if (isMobile && showConfirmation) {
    return (
      <MobilePredictionConfirmation
        gameWeek={gameWeek}
        predictions={Object.entries(predictions).map(
          ([gameId, prediction]) => ({
            game_id: parseInt(gameId),
            predicted_result: prediction,
          })
        )}
        games={games}
        onReviewPredictions={handleReviewPredictions}
        onClose={handleCloseConfirmation}
      />
    );
  }

  // Mobile Layout
  if (isMobile) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        {/* Header */}
        <Header onMobileMenuToggle={() => setIsMobileMenuOpen(true)} />

        {/* Mobile Navigation */}
        <MobileNav
          isOpen={isMobileMenuOpen}
          onClose={() => setIsMobileMenuOpen(false)}
        />

        {/* Mobile Progress Bar - Fixed below header */}
        <MobileProgressBar
          completed={stats.predictedGames}
          total={stats.totalGames}
        />

        {/* Mobile Deadline Timer - Fixed below progress bar */}
        {!isDeadlinePassed && (
          <MobileDeadlineTimer deadline={gameWeek?.prediction_deadline} />
        )}

        {/* Content with padding for fixed elements */}
        <div className={`pb-48 px-4 ${isDeadlinePassed ? "pt-32" : "pt-36"}`}>
          {/* Game Week Selector */}
          <div className="mb-4">
            <label
              htmlFor="gameweek-select-mobile"
              className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-2"
            >
              Select Game Week
            </label>
            <select
              id="gameweek-select-mobile"
              value={gameWeek?.id || ""}
              onChange={(e) => handleGameWeekChange(e.target.value)}
              className="w-full px-4 py-3 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              {allGameWeeks.map((gw) => (
                <option key={gw.id} value={gw.id}>
                  {getGameWeekLabel(gw)}
                </option>
              ))}
            </select>
          </div>

          {/* Quick Links */}
          <div className="mb-6 flex gap-3">
            <Link
              to="/stats"
              className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-primary-500 dark:hover:border-primary-500 transition-colors"
            >
              <svg
                className="w-5 h-5 text-gray-600 dark:text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                />
              </svg>
              <span className="text-sm font-medium text-gray-900 dark:text-white">
                My Stats
              </span>
            </Link>
            <Link
              to="/mini-leagues"
              className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-primary-500 dark:hover:border-primary-500 transition-colors"
            >
              <svg
                className="w-5 h-5 text-gray-600 dark:text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                />
              </svg>
              <span className="text-sm font-medium text-gray-900 dark:text-white">
                Leagues
              </span>
            </Link>
          </div>

          {/* Past Game Week Notice - Mobile */}
          {gameWeek?.is_completed && (
            <div className="mb-6 bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800">
              <div className="flex items-center gap-3">
                <svg
                  className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <p className="text-sm text-blue-800 dark:text-blue-300">
                  Viewing completed game week
                </p>
              </div>
            </div>
          )}

          {/* Deadline Passed Message */}
          {isDeadlinePassed && !gameWeek?.is_completed && (
            <div className="mb-6 bg-gray-100 dark:bg-gray-800 rounded-lg p-4 border border-gray-300 dark:border-gray-700">
              <div className="flex items-center gap-3">
                <svg
                  className="w-6 h-6 text-gray-500 dark:text-gray-400 flex-shrink-0"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                  />
                </svg>
                <div>
                  <p className="font-semibold text-gray-900 dark:text-white">
                    Predictions Closed
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    The deadline has passed
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Mobile Game List */}
          <div className="space-y-4">
            {games.map((game) => (
              <MobileGameCard
                key={game.id}
                game={game}
                prediction={predictions[game.id]}
                onPredictionChange={handlePredictionChange}
                disabled={isDeadlinePassed}
              />
            ))}
          </div>

          {/* Error Message */}
          {predictionError && (
            <div className="mt-6 bg-red-50 dark:bg-red-900/20 rounded-lg p-4 border border-red-200 dark:border-red-800">
              <div className="flex items-start gap-3">
                <svg
                  className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <div className="flex-1">
                  <p className="text-red-800 dark:text-red-300 text-sm font-medium mb-1">
                    Submission Failed
                  </p>
                  <p className="text-red-700 dark:text-red-400 text-sm">
                    {predictionError}
                  </p>
                  {predictionError.includes('network') || predictionError.includes('Failed to') ? (
                    <button
                      onClick={handleSubmit}
                      disabled={isSubmitting}
                      className="mt-3 px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isSubmitting ? 'Retrying...' : 'Retry Submission'}
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Mobile Submit Button - Fixed at bottom */}
        {!isDeadlinePassed && (
          <MobileSubmitButton
            completed={stats.predictedGames}
            total={stats.totalGames}
            onSubmit={handleSubmit}
            isSubmitting={isSubmitting}
            disabled={isDeadlinePassed}
          />
        )}
      </div>
    );
  }

  // Desktop Layout (Original)
  return (
    <DashboardLayout>
      {/* Success Banner */}
      {showSuccessBanner && (
        <div className="mb-6 bg-green-50 dark:bg-green-900/20 rounded-lg p-4 border border-green-200 dark:border-green-800 animate-fade-in">
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0">
              <div className="w-10 h-10 bg-green-500 dark:bg-green-600 rounded-full flex items-center justify-center">
                <svg
                  className="w-6 h-6 text-white"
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
              </div>
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-green-800 dark:text-green-300 mb-1">
                {hasSubmitted ? "Predictions Updated!" : "Predictions Submitted Successfully!"}
              </h3>
              <p className="text-sm text-green-700 dark:text-green-400 mb-3">
                Your {Object.keys(predictions).length} predictions for Game Week {gameWeek?.week_number} have been saved. 
                You can update them anytime before the deadline.
              </p>
              <div className="flex items-center gap-4 text-sm">
                <div className="flex items-center gap-2 text-green-700 dark:text-green-400">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>
                    Deadline: {gameWeek?.prediction_deadline ? new Date(gameWeek.prediction_deadline).toLocaleString() : 'N/A'}
                  </span>
                </div>
              </div>
            </div>
            <button
              onClick={() => setShowSuccessBanner(false)}
              className="flex-shrink-0 text-green-600 hover:text-green-800 dark:text-green-400 dark:hover:text-green-200"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* Game Week Header - Full Width */}
      <div className="mb-6">
        <GameWeekHeader gameWeek={gameWeek} />
      </div>

      {/* Past Game Week Notice - Full Width */}
      {gameWeek?.is_completed && (
        <div className="mb-6 bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800">
          <div className="flex items-center gap-3">
            <svg
              className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <p className="text-sm text-blue-800 dark:text-blue-300">
              You are viewing a completed game week. Results and predictions are
              final.
            </p>
          </div>
        </div>
      )}

      {/* Quick Links and Game Week Selector Row */}
      <div className="mb-6 flex items-center justify-between gap-4">
        {/* Quick Links - Left side */}
        <div className="flex gap-4">
        <Link
          to="/stats"
          className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-primary-500 dark:hover:border-primary-500 hover:shadow-md transition-all"
        >
          <svg
            className="w-5 h-5 text-gray-600 dark:text-gray-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
            />
          </svg>
          <span className="text-sm font-medium text-gray-900 dark:text-white">
            View My Stats
          </span>
        </Link>
        <Link
          to="/mini-leagues"
          className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-primary-500 dark:hover:border-primary-500 hover:shadow-md transition-all"
        >
          <svg
            className="w-5 h-5 text-gray-600 dark:text-gray-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
            />
          </svg>
          <span className="text-sm font-medium text-gray-900 dark:text-white">
            My Mini Leagues
          </span>
        </Link>
        </div>

        {/* Game Week Selector - Right side */}
        <div className="w-80">
          <select
            value={gameWeek?.id || ""}
            onChange={(e) => handleGameWeekChange(e.target.value)}
            className="w-full px-4 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          >
            {allGameWeeks.map((gw) => (
              <option key={gw.id} value={gw.id}>
                {getGameWeekLabel(gw)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <GamesList
        games={games}
        predictions={predictions}
        onPredictionChange={handlePredictionChange}
        disabled={isDeadlinePassed}
      />

      <div className="mt-6">
        <PredictionSubmitButton
          predictions={predictions}
          totalGames={games.length}
          onSubmit={handleSubmit}
          disabled={isDeadlinePassed}
          isSubmitting={isSubmitting}
          hasSubmitted={hasSubmitted}
        />
      </div>

      {predictionError && (
        <div className="mt-4 bg-red-50 dark:bg-red-900/20 rounded-lg p-4 border border-red-200 dark:border-red-800">
          <div className="flex items-start gap-3">
            <svg
              className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <div className="flex-1">
              <p className="text-red-800 dark:text-red-300 font-medium mb-1">
                Submission Failed
              </p>
              <p className="text-red-700 dark:text-red-400 text-sm">
                {predictionError}
              </p>
              {predictionError.includes('network') || predictionError.includes('Failed to') ? (
                <button
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  className="mt-3 px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {isSubmitting ? (
                    <>
                      <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                          fill="none"
                        />
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        />
                      </svg>
                      Retrying...
                    </>
                  ) : (
                    <>
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                        />
                      </svg>
                      Retry Submission
                    </>
                  )}
                </button>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default PredictionsPage;
