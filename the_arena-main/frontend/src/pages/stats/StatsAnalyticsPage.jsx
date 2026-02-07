import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatsNav from '../../components/stats/StatsNav';
import PredictionAnalyticsDashboard from '../../components/stats/PredictionAnalyticsDashboard';
import AccuracyByLeagueChart from '../../components/stats/AccuracyByLeagueChart';
import AccuracyTrendChart from '../../components/stats/AccuracyTrendChart';
import PredictionTypeBreakdown from '../../components/stats/PredictionTypeBreakdown';
import ComparisonCard from '../../components/stats/ComparisonCard';
import Loader from '../../components/shared/Loader';
import { 
  getUserAnalytics, 
  getAnalyticsTrend, 
  getPlatformAverage 
} from '../../services/apiHelpers';
import usePageTitle from '../../hooks/usePageTitle';

const StatsAnalyticsPage = () => {
  usePageTitle("Analytics");
  
  const { user: currentUser } = useAuth();
  const navigate = useNavigate();
  const [analytics, setAnalytics] = useState(null);
  const [trendData, setTrendData] = useState(null);
  const [platformAverage, setPlatformAverage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (currentUser) {
      fetchAnalytics();
    }
  }, [currentUser]);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      setError(null);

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
      setError(err.message || 'Failed to load analytics data.');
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
            onClick={fetchAnalytics}
            className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
          >
            Try Again
          </button>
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
            Prediction Analytics
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Deep dive into your prediction patterns and performance
          </p>
        </div>

        {/* Stats Navigation */}
        <StatsNav />

        {/* Analytics Content */}
        <div className="space-y-6">
          {/* Analytics Dashboard */}
          <PredictionAnalyticsDashboard
            analytics={analytics}
            loading={false}
            error={null}
          />

          {/* Charts Grid */}
          {analytics && (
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
                  loading={false}
                />
              </div>

              {/* Platform Comparison */}
              <div className="lg:col-span-2">
                <ComparisonCard
                  userAccuracy={analytics.accuracy_percentage}
                  platformAverage={platformAverage}
                  loading={false}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default StatsAnalyticsPage;
