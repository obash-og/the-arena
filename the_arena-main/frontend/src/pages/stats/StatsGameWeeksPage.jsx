import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatsNav from '../../components/stats/StatsNav';
import GameWeekNavigator from '../../components/stats/GameWeekNavigator';
import GameWeekResultsSummary from '../../components/stats/GameWeekResultsSummary';
import GameWeekResultsTable from '../../components/stats/GameWeekResultsTable';
import Loader from '../../components/shared/Loader';
import { 
  getGameWeekResults,
  getCompletedGameWeeks
} from '../../services/apiHelpers';
import usePageTitle from '../../hooks/usePageTitle';

const StatsGameWeeksPage = () => {
  usePageTitle("Game Weeks");
  
  const { user: currentUser } = useAuth();
  const [completedGameWeeks, setCompletedGameWeeks] = useState([]);
  const [selectedGameWeekId, setSelectedGameWeekId] = useState(null);
  const [gameWeekResults, setGameWeekResults] = useState(null);
  const [gameWeekResultsSummary, setGameWeekResultsSummary] = useState(null);
  const [gameWeeksLoading, setGameWeeksLoading] = useState(true);
  const [resultsLoading, setResultsLoading] = useState(false);
  const [resultsError, setResultsError] = useState(null);

  useEffect(() => {
    if (currentUser) {
      fetchCompletedGameWeeks();
    }
  }, [currentUser]);

  useEffect(() => {
    if (selectedGameWeekId) {
      fetchGameWeekResults(selectedGameWeekId);
    }
  }, [selectedGameWeekId]);

  const fetchCompletedGameWeeks = async () => {
    try {
      setGameWeeksLoading(true);
      const gameWeeks = await getCompletedGameWeeks();
      setCompletedGameWeeks(gameWeeks);
      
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

  if (gameWeeksLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-screen">
          <Loader />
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
            Game Week Results
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Review your predictions and results for completed game weeks
          </p>
        </div>

        {/* Stats Navigation */}
        <StatsNav />

        {/* Game Week Content */}
        {completedGameWeeks.length > 0 ? (
          <div className="space-y-6">
            {/* Game Week Navigator */}
            <GameWeekNavigator
              gameWeeks={completedGameWeeks}
              selectedGameWeekId={selectedGameWeekId}
              onSelectGameWeek={handleSelectGameWeek}
              loading={false}
            />

            {/* Results Error */}
            {resultsError && (
              <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-6">
                <p className="text-red-800 dark:text-red-300">{resultsError}</p>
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
        ) : (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-8 text-center">
            <svg
              className="w-16 h-16 mx-auto mb-4 text-gray-400 dark:text-gray-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
            <p className="text-gray-500 dark:text-gray-400 text-lg">
              No completed game weeks available yet
            </p>
            <p className="text-gray-400 dark:text-gray-500 text-sm mt-2">
              Start making predictions to see your results here
            </p>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default StatsGameWeeksPage;
