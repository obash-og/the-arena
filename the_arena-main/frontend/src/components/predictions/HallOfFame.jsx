import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getGameWeekWinners } from '../../services/apiHelpers';
import Avatar from '../shared/Avatar';
import Loader from '../shared/Loader';

const HallOfFame = () => {
  const [winners, setWinners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    fetchWinners();
  }, []);

  const fetchWinners = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getGameWeekWinners();
      
      // Group winners by user and count wins
      const winnerMap = new Map();
      const allWinners = data.results || data || [];
      
      allWinners.forEach((achievement) => {
        const userId = achievement.user?.id;
        if (!userId) return;
        
        if (winnerMap.has(userId)) {
          const existing = winnerMap.get(userId);
          existing.winCount += 1;
          existing.gameWeeks.push(achievement.game_week?.week_number);
          existing.totalPoints += achievement.points_earned;
        } else {
          winnerMap.set(userId, {
            user: achievement.user,
            winCount: 1,
            gameWeeks: [achievement.game_week?.week_number],
            totalPoints: achievement.points_earned,
            latestWin: achievement.awarded_at,
          });
        }
      });

      // Convert to array and sort by win count
      const winnersArray = Array.from(winnerMap.values()).sort(
        (a, b) => b.winCount - a.winCount || new Date(b.latestWin) - new Date(a.latestWin)
      );

      setWinners(winnersArray);
    } catch (err) {
      setError(err.message || 'Failed to load Hall of Fame');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      year: 'numeric'
    });
  };

  // Pagination
  const totalPages = Math.ceil(winners.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentWinners = winners.slice(startIndex, endIndex);

  const goToPage = (page) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <Loader />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-red-500 dark:text-red-400 mb-4">{error}</p>
        <button
          onClick={fetchWinners}
          className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors"
        >
          Try Again
        </button>
      </div>
    );
  }

  if (winners.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500 dark:text-gray-400">
          No game week winners yet. Be the first to make it to the Hall of Fame!
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
          🏆 Hall of Fame 🏆
        </h2>
        <p className="text-gray-600 dark:text-gray-400">
          Celebrating our game week champions
        </p>
      </div>

      {/* Winners List */}
      <div className="space-y-3">
        {currentWinners.map((winner, index) => {
          const globalRank = startIndex + index + 1;
          const isTopThree = globalRank <= 3;

          return (
            <div
              key={winner.user.id}
              className={`flex items-center space-x-4 p-4 rounded-lg transition-all ${
                isTopThree
                  ? 'bg-gradient-to-r from-yellow-50 to-yellow-100 dark:from-yellow-900/20 dark:to-yellow-800/20 border-2 border-yellow-400 dark:border-yellow-500'
                  : 'bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700'
              } shadow-md`}
            >
              {/* Rank */}
              <div className="text-center w-12 flex-shrink-0">
                {globalRank === 1 && <span className="text-3xl">🥇</span>}
                {globalRank === 2 && <span className="text-3xl">🥈</span>}
                {globalRank === 3 && <span className="text-3xl">🥉</span>}
                {globalRank > 3 && (
                  <span className="text-xl font-bold text-gray-600 dark:text-gray-400">
                    #{globalRank}
                  </span>
                )}
              </div>

              {/* User Info */}
              <Link
                to={`/profile/${winner.user.id}`}
                className="flex items-center space-x-3 flex-1 min-w-0 hover:opacity-80 transition-opacity"
              >
                <Avatar
                  src={winner.user.profile_picture}
                  alt={winner.user.username}
                  size="lg"
                  className="flex-shrink-0"
                />
                
                <div className="flex-1 min-w-0">
                  <p className="text-lg font-semibold text-gray-900 dark:text-white truncate">
                    {winner.user.username}
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Latest win: {formatDate(winner.latestWin)}
                  </p>
                </div>
              </Link>

              {/* Stats */}
              <div className="text-right flex-shrink-0">
                <div className="flex items-center space-x-4">
                  <div>
                    <p className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">
                      {winner.winCount}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {winner.winCount === 1 ? 'win' : 'wins'}
                    </p>
                  </div>
                  
                  <div>
                    <p className="text-lg font-semibold text-green-600 dark:text-green-400">
                      {winner.totalPoints}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">points</p>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center items-center space-x-2 pt-4">
          <button
            onClick={() => goToPage(currentPage - 1)}
            disabled={currentPage === 1}
            className="px-3 py-2 rounded-lg bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Previous
          </button>

          <div className="flex space-x-1">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                onClick={() => goToPage(page)}
                className={`px-3 py-2 rounded-lg transition-colors ${
                  currentPage === page
                    ? 'bg-primary text-white'
                    : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700'
                }`}
              >
                {page}
              </button>
            ))}
          </div>

          <button
            onClick={() => goToPage(currentPage + 1)}
            disabled={currentPage === totalPages}
            className="px-3 py-2 rounded-lg bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};

export default HallOfFame;
