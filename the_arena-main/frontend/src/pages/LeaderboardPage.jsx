import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import BasicLayout from '../components/layout/BasicLayout';
import LeaderboardTabs from '../components/leaderboard/LeaderboardTabs';
import LeaderboardTable from '../components/leaderboard/LeaderboardTable';
import UserRankCard from '../components/leaderboard/UserRankCard';
import MiniLeagueLeaderboard from '../components/leaderboard/MiniLeagueLeaderboard';
import { LeaderboardSkeleton } from '../components/shared/SkeletonLoader';
import Button from '../components/shared/Button';
import { getGlobalLeaderboard, getLeagueLeaderboard } from '../services/apiHelpers';
import useMiniLeagues from '../hooks/useMiniLeagues';
import useSEO from '../hooks/useSEO';
import usePublicAccess from '../hooks/usePublicAccess';
import usePageTitle from '../hooks/usePageTitle';

/**
 * LeaderboardPage Component
 * 
 * Displays global and league-specific leaderboards.
 * Accessible to both authenticated and unauthenticated users.
 * For unauthenticated users, shows a call-to-action to join the competition.
 * 
 * Requirements: 9.1, 9.2, 9.3, 9.4
 */
const LeaderboardPage = () => {
  usePageTitle("Leaderboard");
  
  // SEO configuration
  useSEO({
    title: 'Leaderboard',
    description: 'View the top sports prediction experts on The Arena Hive leaderboard. Compete with fans worldwide and climb the rankings.',
    url: `${window.location.origin}/leaderboard`,
    type: 'website',
    structuredData: {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: 'Leaderboard',
      description: 'Global sports prediction leaderboard',
      url: `${window.location.origin}/leaderboard`
    }
  });
  const { user } = useAuth();
  const { isPublic } = usePublicAccess();
  const { fetchUserLeagues } = useMiniLeagues();
  const [activeTab, setActiveTab] = useState('global');
  const [leaderboardData, setLeaderboardData] = useState([]);
  const [currentUserRank, setCurrentUserRank] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Mini-leagues state
  const [userLeagues, setUserLeagues] = useState([]);
  const [selectedLeagueId, setSelectedLeagueId] = useState(null);
  const [loadingLeagues, setLoadingLeagues] = useState(false);

  useEffect(() => {
    if (activeTab === 'mini-leagues') {
      loadUserLeagues();
    } else {
      fetchLeaderboard(activeTab);
    }
  }, [activeTab]);

  const loadUserLeagues = async () => {
    if (!user) return;
    
    try {
      setLoadingLeagues(true);
      const result = await fetchUserLeagues();
      
      if (result.success && result.data.length > 0) {
        setUserLeagues(result.data);
        // Auto-select first league if none selected
        if (!selectedLeagueId) {
          setSelectedLeagueId(result.data[0].id);
        }
      } else {
        setUserLeagues([]);
      }
    } catch (err) {
      console.error('Error loading user leagues:', err);
    } finally {
      setLoadingLeagues(false);
    }
  };

  const fetchLeaderboard = async (tab) => {
    try {
      setLoading(true);
      setError(null);

      const response = tab === 'global' 
        ? await getGlobalLeaderboard()
        : await getLeagueLeaderboard(tab);
      
      setLeaderboardData(response.leaderboard || response.users || []);
      setCurrentUserRank(response.current_user || null);

    } catch (err) {
      console.error('Error fetching leaderboard:', err);
      setError(err.message || 'Failed to load leaderboard. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
  };

  const handleLeagueChange = (e) => {
    setSelectedLeagueId(Number(e.target.value));
  };

  if (error) {
    return (
      <BasicLayout>
        <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-6">
          <p className="text-red-800 dark:text-red-300">{error}</p>
          <button
            onClick={() => fetchLeaderboard(activeTab)}
            className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
          >
            Try Again
          </button>
        </div>
      </BasicLayout>
    );
  }

  return (
    <BasicLayout>
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
          Leaderboards
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          {isPublic 
            ? 'See the top predictors competing on The Arena Hive'
            : 'See how you rank against other predictors'
          }
        </p>
      </div>

      {/* Public User Call-to-Action Banner - Requirement 9.3, 9.4 */}
      {isPublic && (
        <div className="mb-6 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-gray-800 dark:to-gray-900 border-2 border-blue-200 dark:border-blue-800 rounded-lg shadow-md overflow-hidden animate-fadeIn">
          <div className="px-4 py-5 sm:px-6">
            <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6">
              {/* Icon */}
              <div className="flex-shrink-0">
                <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center shadow-lg">
                  <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                  </svg>
                </div>
              </div>

              {/* Content */}
              <div className="flex-1 text-center sm:text-left">
                <h3 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white mb-1">
                  Join the Competition!
                </h3>
                <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 mb-4">
                  Create a free account to make predictions, climb the leaderboard, and compete for glory.
                </p>

                {/* Benefits */}
                <div className="flex flex-wrap justify-center sm:justify-start gap-3 sm:gap-4 mb-4">
                  <div className="flex items-center gap-1.5 text-gray-700 dark:text-gray-300">
                    <svg className="w-4 h-4 text-green-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                    <span className="text-xs sm:text-sm font-medium">Make Predictions</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-gray-700 dark:text-gray-300">
                    <svg className="w-4 h-4 text-green-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                    <span className="text-xs sm:text-sm font-medium">Earn Points</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-gray-700 dark:text-gray-300">
                    <svg className="w-4 h-4 text-green-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                    <span className="text-xs sm:text-sm font-medium">Compete & Win</span>
                  </div>
                </div>

                {/* Call-to-action buttons */}
                <div className="flex flex-col sm:flex-row gap-2 justify-center sm:justify-start">
                  <Link to="/register" className="inline-block">
                    <Button
                      variant="primary"
                      size="md"
                      className="w-full sm:w-auto shadow-md hover:shadow-lg"
                    >
                      Create Free Account
                    </Button>
                  </Link>
                  <Link to="/login" className="inline-block">
                    <Button
                      variant="ghost"
                      size="md"
                      className="w-full sm:w-auto text-gray-700 dark:text-gray-300"
                    >
                      Sign In
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </div>
          <div className="h-0.5 bg-gradient-to-r from-blue-400 via-indigo-500 to-blue-400"></div>
        </div>
      )}

      <LeaderboardTabs activeTab={activeTab} onTabChange={handleTabChange} />

      {/* Mini-Leagues View - Requirements: 9.1, 9.2, 9.3, 9.4 */}
      {activeTab === 'mini-leagues' ? (
        <div>
          {!user ? (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 text-center">
              <svg
                className="w-16 h-16 text-gray-400 dark:text-gray-500 mx-auto mb-4"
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
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                Sign In Required
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                You need to be signed in to view mini-league leaderboards
              </p>
              <Link to="/login">
                <Button variant="primary">Sign In</Button>
              </Link>
            </div>
          ) : loadingLeagues ? (
            <LeaderboardSkeleton count={5} />
          ) : userLeagues.length === 0 ? (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 text-center">
              <svg
                className="w-16 h-16 text-gray-400 dark:text-gray-500 mx-auto mb-4"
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
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                No Mini-Leagues Yet
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                You haven't joined any mini-leagues yet. Create or join one to compete with friends!
              </p>
              <div className="flex gap-3 justify-center">
                <Link to="/mini-leagues/create">
                  <Button variant="primary">Create League</Button>
                </Link>
                <Link to="/mini-leagues/join">
                  <Button variant="secondary">Join League</Button>
                </Link>
              </div>
            </div>
          ) : (
            <>
              {/* League Selector Dropdown */}
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow mb-6 p-4">
                <label
                  htmlFor="league-select"
                  className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
                >
                  Select Mini-League
                </label>
                <select
                  id="league-select"
                  value={selectedLeagueId || ''}
                  onChange={handleLeagueChange}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  {userLeagues.map((league) => (
                    <option key={league.id} value={league.id}>
                      {league.name} ({league.member_count} members)
                    </option>
                  ))}
                </select>
                <div className="mt-3 flex gap-2">
                  <Link to={`/mini-leagues/${selectedLeagueId}`} className="flex-1">
                    <Button variant="secondary" className="w-full">
                      View League Details
                    </Button>
                  </Link>
                  <Link to="/mini-leagues" className="flex-1">
                    <Button variant="ghost" className="w-full">
                      Manage Leagues
                    </Button>
                  </Link>
                </div>
              </div>

              {/* Mini-League Leaderboard */}
              {selectedLeagueId && (
                <MiniLeagueLeaderboard
                  leagueId={selectedLeagueId}
                  autoRefresh={true}
                  refreshInterval={60000}
                />
              )}
            </>
          )}
        </div>
      ) : (
        <>
          {loading && !leaderboardData.length ? (
            <LeaderboardSkeleton count={10} />
          ) : (
            <>
              <LeaderboardTable
                users={leaderboardData}
                currentUserId={user?.id}
                loading={loading}
              />

              {/* Show user rank card only for authenticated users - Requirement 9.2 */}
              {!isPublic && currentUserRank && (
                <UserRankCard user={currentUserRank} loading={loading} />
              )}
            </>
          )}
        </>
      )}

      <div className="mt-6 bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
        <h3 className="text-sm font-semibold text-blue-900 dark:text-blue-300 mb-2">
          How Rankings Work
        </h3>
        <ul className="text-sm text-blue-800 dark:text-blue-400 space-y-1">
          <li>• Rankings are based on your Total Cumulative Score</li>
          <li>• Earn 3 points for each correct prediction</li>
          <li>• Ties are broken by most recent Game Week Score</li>
          <li>• Top 100 users are displayed on the leaderboard</li>
        </ul>
      </div>
    </BasicLayout>
  );
};

export default LeaderboardPage;
