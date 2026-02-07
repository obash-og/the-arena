import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import DashboardLayout from '../components/layout/DashboardLayout';
import BadgeDisplay from '../components/stats/BadgeDisplay';
import ScoreBreakdown from '../components/stats/ScoreBreakdown';
import PredictionHistory from '../components/stats/PredictionHistory';
import PredictionAnalyticsDashboard from '../components/stats/PredictionAnalyticsDashboard';
import AccuracyByLeagueChart from '../components/stats/AccuracyByLeagueChart';
import AccuracyTrendChart from '../components/stats/AccuracyTrendChart';
import PredictionTypeBreakdown from '../components/stats/PredictionTypeBreakdown';
import ComparisonCard from '../components/stats/ComparisonCard';
import GameWeekResultsTable from '../components/stats/GameWeekResultsTable';
import GameWeekResultsSummary from '../components/stats/GameWeekResultsSummary';
import GameWeekNavigator from '../components/stats/GameWeekNavigator';
import Loader from '../components/shared/Loader';
import {
  getUserStats,
  getUserAnalytics,
  getAnalyticsTrend,
  getPlatformAverage,
  getGameWeekResults,
  getCompletedGameWeeks
} from '../services/apiHelpers';
import usePageTitle from '../hooks/usePageTitle';

const UserStatsPage = () => {
  usePageTitle('Stats');
  const { userId } = useParams();
  const { user: currentUser } = useAuth();
  const [stats, setStats] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [trendData, setTrendData] = useState(null);
  const [platformAverage, setPlatformAverage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [analyticsError, setAnalyticsError] = useState(null);

  // Game week results state
  const [completedGameWeeks, setCompletedGameWeeks] = useState([]);
  const [selectedGameWeekId, setSelectedGameWeekId] = useState(null);
  const [gameWeekResults, setGameWeekResults] = useState(null);
  const [gameWeekResultsSummary, setGameWeekResultsSummary] = useState(null);
  const [gameWeeksLoading, setGameWeeksLoading] = useState(true);
  const [resultsLoading, setResultsLoading] = useState(false);
  const [resultsError, setResultsError] = useState(null);

  // Use current user if no userId provided
  const targetUserId = userId || currentUser?.id;
  const isOwnProfile = !userId || userId === currentUser?.id?.toString();

  useEffect(() => {
    if (targetUserId) {
      fetchUserStats(targetUserId);
    }
  }, [targetUserId]);

  useEffect(() => {
    // Only fetch analytics for own profile
    if (isOwnProfile && currentUser) {
      fetchAnalytics();
    }
  }, [isOwnProfile, currentUser]);

  useEffect(() => {
    // Fetch completed game weeks for own profile
    if (isOwnProfile && currentUser) {
      fetchCompletedGameWeeks();
    }
  }, [isOwnProfile, currentUser]);

  useEffect(() => {
    // Fetch results when a game week is selected
    if (selectedGameWeekId) {
      fetchGameWeekResults(selectedGameWeekId);
    }
  }, [selectedGameWeekId]);

  const fetchUserStats = async (id) => {
    try {
      setLoading(true);
      setError(null);

      const response = await getUserStats(id);
      setStats(response);

    } catch (err) {
      console.error('Error fetching user stats:', err);
      setError(err.message || 'Failed to load user statistics. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const fetchAnalytics = async () => {
    try {
      setAnalyticsLoading(true);
      setAnalyticsError(null);

      // Fetch all analytics data in parallel
      const [analyticsData, trendResponse, platformData] = await Promise.all([
        getUserAnalytics(),
        getAnalyticsTrend(10),
        getPlatformAverage(),
      ]);

      setAnalytics(analyticsData);
      setTrendData(trendResponse.trend_data);
      setPlatformAverage(platformData);

    } catch (err) {
      console.error('Error fetching analytics:', err);
      setAnalyticsError(err.message || 'Failed to load analytics data.');
    } finally {
      setAnalyticsLoading(false);
    }
  };

  const fetchCompletedGameWeeks = async () => {
    try {
      setGameWeeksLoading(true);
      const gameWeeks = await getCompletedGameWeeks();
      setCompletedGameWeeks(gameWeeks);

      // Auto-select the most recent completed game week
      if (gameWeeks.length > 0) {
        setSelectedGameWeekId(gameWeeks[0].id);
      }
    } catch (err) {
      console.error('Error fetching completed game weeks:', err);
    } finally {
      setGameWeeksLoading(false);
    }
  };

  const fetchGameWeekResults = async (gameWeekId) => {
    try {
      setResultsLoading(true);
      setResultsError(null);

      const data = await getGameWeekResults(gameWeekId);
      setGameWeekResults(data.results);
      setGameWeekResultsSummary(data.summary);
    } catch (err) {
      console.error('Error fetching game week results:', err);
      setResultsError(err.message || 'Failed to load game week results.');
    } finally {
      setResultsLoading(false);
    }
  };

  const handleSelectGameWeek = (gameWeekId) => {
    setSelectedGameWeekId(gameWeekId);
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-screen">
          <Loader />
        </div>
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout>
        <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-6">
          <p className="text-red-800 dark:text-red-300">{error}</p>
          <button
            onClick={() => fetchUserStats(targetUserId)}
            className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
          >
            Try Again
          </button>
        </div>
      </DashboardLayout>
    );
  }

  if (!stats) {
    return (
      <DashboardLayout>
        <div className="text-center text-gray-500 dark:text-gray-400">
          No statistics available
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
          {isOwnProfile ? 'Your Statistics' : `${stats.user.username}'s Statistics`}
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          Track your prediction performance and progress
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Badge and Score */}
        <div className="lg:col-span-1 space-y-6">
          <BadgeDisplay
            currentBadge={stats.current_badge}
            totalPoints={stats.total_cumulative_score}
            loading={false}
          />

          <ScoreBreakdown
            totalScore={stats.total_cumulative_score}
            leagueScores={stats.league_scores}
            loading={false}
          />
        </div>

        {/* Right Column - Prediction History */}
        <div className="lg:col-span-2">
          <PredictionHistory
            predictions={stats.prediction_history}
            loading={false}
          />
        </div>
      </div>

      {/* Analytics Section - Only for own profile */}
      {isOwnProfile && (
        <div className="mt-8 space-y-6">
          {/* Analytics Dashboard */}
          <PredictionAnalyticsDashboard
            analytics={analytics}
            loading={analyticsLoading}
            error={analyticsError}
          />

          {/* Charts Grid */}
          {analytics && !analyticsLoading && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Accuracy by League */}
              <AccuracyByLeagueChart
                leagueAccuracies={analytics.league_accuracies}
              />

              {/* Prediction Type Breakdown */}
              <PredictionTypeBreakdown
                predictionTypeAccuracies={analytics.prediction_type_accuracies}
                mostCommonPrediction={analytics.most_common_prediction}
              />

              {/* Accuracy Trend */}
              <div className="lg:col-span-2">
                <AccuracyTrendChart
                  trendData={trendData}
                  loading={analyticsLoading}
                />
              </div>

              {/* Platform Comparison */}
              <div className="lg:col-span-2">
                <ComparisonCard
                  userAccuracy={analytics.accuracy_percentage}
                  platformAverage={platformAverage}
                  loading={analyticsLoading}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Game Week Results Section - Only for own profile */}
      {isOwnProfile && (
        <div className="mt-8 space-y-6">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
              Game Week Results
            </h2>
            <p className="text-gray-600 dark:text-gray-400">
              Review your predictions and results for completed game weeks
            </p>
          </div>

          {/* Game Week Navigator */}
          {completedGameWeeks.length > 0 && (
            <GameWeekNavigator
              gameWeeks={completedGameWeeks}
              selectedGameWeekId={selectedGameWeekId}
              onSelectGameWeek={handleSelectGameWeek}
              loading={gameWeeksLoading}
            />
          )}

          {/* Results Error */}
          {resultsError && (
            <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-6">
              <p className="text-red-800 dark:text-red-300">{resultsError}</p>
            </div>
          )}

          {/* No Completed Game Weeks */}
          {!gameWeeksLoading && completedGameWeeks.length === 0 && (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-8 text-center">
              <p className="text-gray-500 dark:text-gray-400">
                No completed game weeks available yet
              </p>
            </div>
          )}

          {/* Results Summary and Table */}
          {selectedGameWeekId && !resultsError && (
            <div className="space-y-6">
              {/* Summary */}
              <GameWeekResultsSummary
                summary={gameWeekResultsSummary}
                loading={resultsLoading}
              />

              {/* Results Table */}
              <GameWeekResultsTable
                results={gameWeekResults}
                loading={resultsLoading}
              />
            </div>
          )}
        </div>
      )}
      </div>
    </DashboardLayout>
  );
};

export default UserStatsPage;
