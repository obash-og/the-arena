import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import DashboardLayout from "../../components/layout/DashboardLayout";
import StatsNav from "../../components/stats/StatsNav";
import BadgeDisplay from "../../components/stats/BadgeDisplay";
import ScoreBreakdown from "../../components/stats/ScoreBreakdown";
import PredictionHistory from "../../components/stats/PredictionHistory";
import Loader from "../../components/shared/Loader";
import { getUserStats } from "../../services/apiHelpers";
import usePageTitle from "../../hooks/usePageTitle";

const StatsOverviewPage = () => {
  const { userId } = useParams();
  const { user: currentUser } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const targetUserId = userId || currentUser?.id;
  const isOwnProfile = !userId || userId === currentUser?.id?.toString();

  usePageTitle("Stats");

  useEffect(() => {
    if (targetUserId) {
      fetchUserStats(targetUserId);
    }
  }, [targetUserId]);

  const fetchUserStats = async (id) => {
    try {
      setLoading(true);
      setError(null);
      const response = await getUserStats(id);
      setStats(response);
    } catch (err) {
      console.error("Error fetching user stats:", err);
      setError(
        err.message || "Failed to load user statistics. Please try again."
      );
    } finally {
      setLoading(false);
    }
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
        {/* Page Header */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            {isOwnProfile
              ? "Your Statistics"
              : `${stats.user.username}'s Statistics`}
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Track your prediction performance and progress
          </p>
        </div>

        {/* Stats Navigation */}
        <StatsNav userId={userId} />

        {/* Overview Content */}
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
              statistics={stats.statistics}
              loading={false}
            />
          </div>

          {/* Right Column - Prediction History */}
          <div className="lg:col-span-2">
            <PredictionHistory
              predictions={stats.recent_predictions}
              gameweekScores={stats.gameweek_scores}
              loading={false}
            />
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default StatsOverviewPage;
