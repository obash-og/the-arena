import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import BasicLayout from '../components/layout/BasicLayout';
import Button from '../components/shared/Button';
import ErrorDisplay from '../components/shared/ErrorDisplay';
import LeagueCodeDisplay from '../components/leaderboard/LeagueCodeDisplay';
import MiniLeagueLeaderboard from '../components/leaderboard/MiniLeagueLeaderboard';
import MemberManagementList from '../components/leaderboard/MemberManagementList';
import LeagueStatsPanel from '../components/leaderboard/LeagueStatsPanel';
import MiniLeaguePredictions from '../components/predictions/MiniLeaguePredictions';
import GameWeekSelector from '../components/leaderboard/GameWeekSelector';
import LeagueHistory from '../components/leaderboard/LeagueHistory';
import MemberStatsPanel from '../components/leaderboard/MemberStatsPanel';
import useMiniLeagues from '../hooks/useMiniLeagues';
import usePageTitle from '../hooks/usePageTitle';
import toast from '../utils/toast';

/**
 * MiniLeagueDetailPage Component
 * 
 * Displays detailed information about a mini-league including:
 * - League information (name, description, code, creator)
 * - Selected games list
 * - League leaderboard
 * - Member management (creator only)
 * - Game management (creator only)
 * - Action buttons (leave/delete)
 * 
 * Requirements: 2.1, 2.2, 4.1, 4.2, 4.3, 4.4, 4.5, 6.1-6.7, 7.1-7.4, 8.1-8.4, 10.1-10.4
 */
const MiniLeagueDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    fetchLeagueDetails,
    deleteLeague,
    leaveLeague,
    removeGameFromLeague,
    isLoading,
  } = useMiniLeagues();

  const [league, setLeague] = useState(null);
  const [loadingLeague, setLoadingLeague] = useState(true);
  const [error, setError] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [showMemberManagement, setShowMemberManagement] = useState(false);
  const [showGameManagement, setShowGameManagement] = useState(false);
  const [removingGameId, setRemovingGameId] = useState(null);
  const [activeTab, setActiveTab] = useState('overview'); // overview, gameweeks, history, stats

  usePageTitle(league ? league.name : 'Mini-League');

  useEffect(() => {
    loadLeagueDetails();
  }, [id]);

  const loadLeagueDetails = async () => {
    try {
      setLoadingLeague(true);
      setError(null);

      const result = await fetchLeagueDetails(id);

      if (result.success) {
        setLeague(result.data);
      } else {
        setError({
          message: result.error,
          isRetryable: result.isRetryable,
          errorCode: result.errorCode
        });
      }
    } catch (err) {
      console.error('Error loading league:', err);
      setError({
        message: 'Failed to load league details',
        isRetryable: true
      });
    } finally {
      setLoadingLeague(false);
    }
  };

  const handleDeleteLeague = async () => {
    try {
      setActionLoading(true);
      const result = await deleteLeague(id);

      if (result.success) {
        toast.success('League deleted successfully');
        navigate('/mini-leagues');
      } else {
        toast.error(result.error || 'Failed to delete league');
      }
    } catch (err) {
      console.error('Error deleting league:', err);
      toast.error('Failed to delete league');
    } finally {
      setActionLoading(false);
      setShowDeleteConfirm(false);
    }
  };

  const handleLeaveLeague = async () => {
    try {
      setActionLoading(true);
      const result = await leaveLeague(id);

      if (result.success) {
        toast.success('Left league successfully');
        navigate('/mini-leagues');
      } else {
        toast.error(result.error || 'Failed to leave league');
      }
    } catch (err) {
      console.error('Error leaving league:', err);
      toast.error('Failed to leave league');
    } finally {
      setActionLoading(false);
      setShowLeaveConfirm(false);
    }
  };

  const handleRemoveGame = async (gameId) => {
    // Check minimum games limit
    if (league.game_count <= 3) {
      toast.error('Cannot remove game. Minimum 3 games required.');
      return;
    }

    try {
      setRemovingGameId(gameId);
      const result = await removeGameFromLeague(id, gameId);

      if (result.success) {
        toast.success('Game removed successfully');
        // Reload league details to update game list and count
        await loadLeagueDetails();
      } else {
        toast.error(result.error || 'Failed to remove game');
      }
    } catch (err) {
      console.error('Error removing game:', err);
      toast.error('Failed to remove game');
    } finally {
      setRemovingGameId(null);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  // Loading state
  if (loadingLeague) {
    return (
      <BasicLayout>
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
          </div>
        </div>
      </BasicLayout>
    );
  }

  // Error state
  if (error || !league) {
    const errorMessage = error?.message || error || 'League not found';
    const isRetryable = error?.isRetryable !== false;
    
    return (
      <BasicLayout>
        <div className="max-w-7xl mx-auto">
          <ErrorDisplay
            error={errorMessage}
            title="Failed to Load League"
            onRetry={isRetryable ? loadLeagueDetails : null}
            retryLabel="Try Again"
          />
          <div className="mt-4">
            <Button
              onClick={() => navigate('/mini-leagues')}
              variant="outline"
              size="md"
            >
              <svg
                className="w-5 h-5 mr-2 inline-block"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M10 19l-7-7m0 0l7-7m-7 7h18"
                />
              </svg>
              Back to My Leagues
            </Button>
          </div>
        </div>
      </BasicLayout>
    );
  }

  const isCreator = league.is_creator;

  return (
    <BasicLayout>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 mb-2">
            <button
              onClick={() => navigate('/mini-leagues')}
              className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
            >
              My Leagues
            </button>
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
                d="M9 5l7 7-7 7"
              />
            </svg>
            <span>{league.name}</span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                  {league.name}
                </h1>
                {isCreator && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 text-sm font-medium rounded-full">
                    <svg
                      className="w-4 h-4"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                      aria-hidden="true"
                    >
                      <path
                        fillRule="evenodd"
                        d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z"
                        clipRule="evenodd"
                      />
                    </svg>
                    Creator
                  </span>
                )}
              </div>
              {league.description && (
                <p className="text-gray-600 dark:text-gray-400">
                  {league.description}
                </p>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-2">
              {isCreator ? (
                <Button
                  onClick={() => setShowDeleteConfirm(true)}
                  variant="danger"
                  size="md"
                  disabled={actionLoading}
                >
                  <svg
                    className="w-5 h-5 mr-2 inline-block"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                    />
                  </svg>
                  Delete League
                </Button>
              ) : (
                <Button
                  onClick={() => setShowLeaveConfirm(true)}
                  variant="outline"
                  size="md"
                  disabled={actionLoading}
                >
                  <svg
                    className="w-5 h-5 mr-2 inline-block"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                    />
                  </svg>
                  Leave League
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* League Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {/* Members */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4">
            <div className="flex items-center gap-3">
              <div className="flex-shrink-0 w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
                <svg
                  className="w-6 h-6 text-blue-600 dark:text-blue-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
                  />
                </svg>
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {league.member_count}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {league.member_count === 1 ? 'Member' : 'Members'}
                </p>
              </div>
            </div>
          </div>

          {/* Games */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4">
            <div className="flex items-center gap-3">
              <div className="flex-shrink-0 w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center">
                <svg
                  className="w-6 h-6 text-green-600 dark:text-green-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z"
                  />
                </svg>
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {league.game_count}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {league.game_count === 1 ? 'Game' : 'Games'}
                </p>
              </div>
            </div>
          </div>

          {/* Creator */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4">
            <div className="flex items-center gap-3">
              <div className="flex-shrink-0 w-12 h-12 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center">
                <svg
                  className="w-6 h-6 text-purple-600 dark:text-purple-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                  />
                </svg>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                  {league.creator?.full_name || league.creator?.username || 'Unknown'}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">Creator</p>
              </div>
            </div>
          </div>

          {/* Created Date */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4">
            <div className="flex items-center gap-3">
              <div className="flex-shrink-0 w-12 h-12 bg-orange-100 dark:bg-orange-900/30 rounded-lg flex items-center justify-center">
                <svg
                  className="w-6 h-6 text-orange-600 dark:text-orange-400"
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
              </div>
              <div>
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  {formatDate(league.created_at)}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">Created</p>
              </div>
            </div>
          </div>
        </div>

        {/* League Code (if creator) */}
        {isCreator && (
          <div className="mb-6">
            <LeagueCodeDisplay code={league.code} />
          </div>
        )}

        {/* Tabs */}
        <div className="mb-6">
          <div className="border-b border-gray-200 dark:border-gray-700">
            <nav className="-mb-px flex space-x-8" aria-label="Tabs">
              <button
                onClick={() => setActiveTab('overview')}
                className={`${
                  activeTab === 'overview'
                    ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors`}
              >
                Overview
              </button>
              <button
                onClick={() => setActiveTab('gameweeks')}
                className={`${
                  activeTab === 'gameweeks'
                    ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors`}
              >
                Game Weeks
              </button>
              <button
                onClick={() => setActiveTab('history')}
                className={`${
                  activeTab === 'history'
                    ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors`}
              >
                History
              </button>
              <button
                onClick={() => setActiveTab('stats')}
                className={`${
                  activeTab === 'stats'
                    ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors`}
              >
                My Stats
              </button>
            </nav>
          </div>
        </div>

        {/* Tab Content */}
        {activeTab === 'overview' && (
          <>
            {/* Main Content Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-1 gap-6 mb-6">
              {/* Games List */}
              <div>
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                    Selected Games
                  </h2>

              {league.games && league.games.length > 0 ? (
                <div className="space-y-3">
                  {league.games.map((game) => {
                    const kickoffDate = new Date(game.kickoff_time);
                    const now = new Date();
                    const isCompleted = game.home_score !== null && game.away_score !== null;
                    const isUpcoming = kickoffDate > now;

                    return (
                      <div
                        key={game.id}
                        className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-900/50 rounded-lg border border-gray-200 dark:border-gray-700"
                      >
                        {/* Game Info */}
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            {/* Teams */}
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-gray-900 dark:text-white">
                                {game.home_team}
                              </span>
                              <span className="text-gray-500 dark:text-gray-400">vs</span>
                              <span className="font-medium text-gray-900 dark:text-white">
                                {game.away_team}
                              </span>
                            </div>

                            {/* Status Badge */}
                            {isCompleted ? (
                              <span className="inline-flex items-center px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 text-xs font-medium rounded">
                                Completed
                              </span>
                            ) : isUpcoming ? (
                              <span className="inline-flex items-center px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-xs font-medium rounded">
                                Upcoming
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2 py-1 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300 text-xs font-medium rounded">
                                In Progress
                              </span>
                            )}
                          </div>

                          {/* Game Details */}
                          <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
                            {/* League */}
                            <div className="flex items-center gap-1">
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
                                  d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                                />
                              </svg>
                              <span>{game.league_name || 'League'}</span>
                            </div>

                            {/* Kickoff Time */}
                            <div className="flex items-center gap-1">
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
                                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                                />
                              </svg>
                              <span>
                                {kickoffDate.toLocaleDateString('en-US', {
                                  month: 'short',
                                  day: 'numeric',
                                })}{' '}
                                at{' '}
                                {kickoffDate.toLocaleTimeString('en-US', {
                                  hour: 'numeric',
                                  minute: '2-digit',
                                })}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Score (if completed) */}
                        {isCompleted && (
                          <div className="flex items-center gap-2 ml-4">
                            <div className="text-center">
                              <div className="text-2xl font-bold text-gray-900 dark:text-white">
                                {game.home_score}
                              </div>
                            </div>
                            <div className="text-gray-400 dark:text-gray-500">-</div>
                            <div className="text-center">
                              <div className="text-2xl font-bold text-gray-900 dark:text-white">
                                {game.away_score}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-8">
                  <svg
                    className="w-12 h-12 text-gray-400 dark:text-gray-500 mx-auto mb-3"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z"
                    />
                  </svg>
                  <p className="text-gray-600 dark:text-gray-400">No games selected</p>
                </div>
              )}
            </div>
          </div>
        </div>

            {/* Predictions Section */}
            <div className="mb-6">
              <MiniLeaguePredictions leagueId={id} games={league.games || []} />
            </div>

            {/* Leaderboard Section */}
            <div className="mb-6">
              <MiniLeagueLeaderboard leagueId={id} />
            </div>
          </>
        )}

        {/* Game Weeks Tab */}
        {activeTab === 'gameweeks' && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <GameWeekSelector
              leagueId={parseInt(id)}
              isCreator={isCreator}
              onSelectionChange={loadLeagueDetails}
            />
          </div>
        )}

        {/* History Tab */}
        {activeTab === 'history' && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <LeagueHistory leagueId={parseInt(id)} />
          </div>
        )}

        {/* My Stats Tab */}
        {activeTab === 'stats' && user && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <MemberStatsPanel
              leagueId={parseInt(id)}
              userId={user.id}
              username={user.username}
            />
          </div>
        )}

        {/* League Statistics Section */}
        <div className="mb-6">
          <LeagueStatsPanel leagueId={id} />
        </div>

        {/* Member Management Section (Creator Only) */}
        {isCreator && (
          <div className="mb-6">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Manage Members
                </h2>
                <Button
                  onClick={() => setShowMemberManagement(!showMemberManagement)}
                  variant="outline"
                  size="sm"
                >
                  {showMemberManagement ? (
                    <>
                      <svg
                        className="w-4 h-4 mr-2 inline-block"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M5 15l7-7 7 7"
                        />
                      </svg>
                      Hide
                    </>
                  ) : (
                    <>
                      <svg
                        className="w-4 h-4 mr-2 inline-block"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 9l-7 7-7-7"
                        />
                      </svg>
                      Show
                    </>
                  )}
                </Button>
              </div>

              {showMemberManagement && (
                <MemberManagementList
                  leagueId={id}
                  leagueName={league.name}
                  onMemberRemoved={loadLeagueDetails}
                />
              )}
            </div>
          </div>
        )}

        {/* Game Management Section (Creator Only) */}
        {isCreator && (
          <div className="mb-6">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                    Manage Games
                  </h2>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                    Remove games from your league (minimum 3 games required)
                  </p>
                </div>
                <Button
                  onClick={() => setShowGameManagement(!showGameManagement)}
                  variant="outline"
                  size="sm"
                >
                  {showGameManagement ? (
                    <>
                      <svg
                        className="w-4 h-4 mr-2 inline-block"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M5 15l7-7 7 7"
                        />
                      </svg>
                      Hide
                    </>
                  ) : (
                    <>
                      <svg
                        className="w-4 h-4 mr-2 inline-block"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 9l-7 7-7-7"
                        />
                      </svg>
                      Show
                    </>
                  )}
                </Button>
              </div>

              {showGameManagement && (
                <>
                  {league.game_count <= 3 && (
                    <div className="mb-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg p-3 border border-yellow-200 dark:border-yellow-800">
                      <p className="text-sm text-yellow-800 dark:text-yellow-300">
                        You have the minimum number of games (3). You cannot remove any more games.
                      </p>
                    </div>
                  )}

                  <div className="space-y-3">
                    {league.games && league.games.map((game) => {
                      const kickoffDate = new Date(game.kickoff_time);
                      const isRemoving = removingGameId === game.id;
                      const canRemove = league.game_count > 3;

                      return (
                        <div
                          key={game.id}
                          className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-900/50 rounded-lg border border-gray-200 dark:border-gray-700"
                        >
                          {/* Game Info */}
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-medium text-gray-900 dark:text-white">
                                {game.home_team}
                              </span>
                              <span className="text-gray-500 dark:text-gray-400">vs</span>
                              <span className="font-medium text-gray-900 dark:text-white">
                                {game.away_team}
                              </span>
                            </div>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              {kickoffDate.toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                              })}{' '}
                              at{' '}
                              {kickoffDate.toLocaleTimeString('en-US', {
                                hour: 'numeric',
                                minute: '2-digit',
                              })}
                            </p>
                          </div>

                          {/* Remove Button */}
                          <Button
                            onClick={() => handleRemoveGame(game.id)}
                            variant="danger"
                            size="sm"
                            disabled={!canRemove || isRemoving}
                            loading={isRemoving}
                          >
                            <svg
                              className="w-4 h-4 mr-1 inline-block"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M6 18L18 6M6 6l12 12"
                              />
                            </svg>
                            Remove
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {showDeleteConfirm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full p-6">
              <div className="flex items-start gap-4 mb-4">
                <div className="flex-shrink-0 w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center">
                  <svg
                    className="w-6 h-6 text-red-600 dark:text-red-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                    />
                  </svg>
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                    Delete League?
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Are you sure you want to delete "{league.name}"? This action cannot be
                    undone and all members will be notified.
                  </p>
                </div>
              </div>
              <div className="flex gap-3">
                <Button
                  onClick={handleDeleteLeague}
                  variant="danger"
                  size="md"
                  loading={actionLoading}
                  disabled={actionLoading}
                  className="flex-1"
                >
                  Delete League
                </Button>
                <Button
                  onClick={() => setShowDeleteConfirm(false)}
                  variant="outline"
                  size="md"
                  disabled={actionLoading}
                  className="flex-1"
                >
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Leave Confirmation Modal */}
        {showLeaveConfirm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full p-6">
              <div className="flex items-start gap-4 mb-4">
                <div className="flex-shrink-0 w-12 h-12 bg-yellow-100 dark:bg-yellow-900/30 rounded-full flex items-center justify-center">
                  <svg
                    className="w-6 h-6 text-yellow-600 dark:text-yellow-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                    />
                  </svg>
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                    Leave League?
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Are you sure you want to leave "{league.name}"? You can rejoin later
                    using the league code.
                  </p>
                </div>
              </div>
              <div className="flex gap-3">
                <Button
                  onClick={handleLeaveLeague}
                  variant="danger"
                  size="md"
                  loading={actionLoading}
                  disabled={actionLoading}
                  className="flex-1"
                >
                  Leave League
                </Button>
                <Button
                  onClick={() => setShowLeaveConfirm(false)}
                  variant="outline"
                  size="md"
                  disabled={actionLoading}
                  className="flex-1"
                >
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </BasicLayout>
  );
};

export default MiniLeagueDetailPage;
