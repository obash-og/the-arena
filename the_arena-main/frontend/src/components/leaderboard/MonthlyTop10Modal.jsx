import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import Modal from "../shared/Modal";
import Avatar from "../shared/Avatar";
import Loader from "../shared/Loader";
import { getMonthlyTop10 } from "../../services/apiHelpers";

const MonthlyTop10Modal = ({ isOpen, onClose, year, month, currentUserId }) => {
  const [topUsers, setTopUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isOpen && year && month) {
      fetchMonthlyTop10();
    }
  }, [isOpen, year, month]);

  const fetchMonthlyTop10 = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getMonthlyTop10(year, month);
      setTopUsers(data.results || data || []);
    } catch (err) {
      setError(err.message || "Failed to load monthly top 10");
    } finally {
      setLoading(false);
    }
  };

  const getMonthName = () => {
    if (!year || !month) return "";
    const date = new Date(year, month - 1);
    return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  };

  const getRankBadge = (rank) => {
    switch (rank) {
      case 1:
        return { emoji: "🥇", color: "text-yellow-500" };
      case 2:
        return { emoji: "🥈", color: "text-gray-400" };
      case 3:
        return { emoji: "🥉", color: "text-orange-600" };
      default:
        return { emoji: `#${rank}`, color: "text-gray-600 dark:text-gray-400" };
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Monthly Top 10 - ${getMonthName()}`}
      size="lg"
    >
      {loading ? (
        <div className="flex justify-center items-center py-12">
          <Loader />
        </div>
      ) : error ? (
        <div className="text-center py-12">
          <p className="text-red-500 dark:text-red-400 mb-4">{error}</p>
          <button
            onClick={fetchMonthlyTop10}
            className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors"
          >
            Try Again
          </button>
        </div>
      ) : topUsers.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-500 dark:text-gray-400">
            No data available for this month yet.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {topUsers.map((achievement) => {
            const isCurrentUser = achievement.user?.id === currentUserId;
            const rankBadge = getRankBadge(achievement.rank);

            return (
              <div
                key={achievement.id}
                className={`flex items-center space-x-4 p-4 rounded-lg transition-all ${
                  isCurrentUser
                    ? "bg-blue-50 dark:bg-blue-900/20 border-2 border-blue-400 dark:border-blue-500"
                    : "bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700"
                }`}
              >
                {/* Rank */}
                <div
                  className={`text-2xl font-bold ${rankBadge.color} w-12 text-center flex-shrink-0`}
                >
                  {rankBadge.emoji}
                </div>

                {/* User Info */}
                <Link
                  to={`/profile/${achievement.user?.id}`}
                  className="flex items-center space-x-3 flex-1 min-w-0 hover:opacity-80 transition-opacity"
                  onClick={onClose}
                >
                  <Avatar
                    src={achievement.user?.profile_picture}
                    alt={achievement.user?.username}
                    size="md"
                    className="flex-shrink-0"
                  />

                  <div className="flex-1 min-w-0">
                    {achievement.user?.full_name && (
                      <p className="text-base font-semibold text-gray-900 dark:text-white truncate">
                        {achievement.user.full_name}
                        {isCurrentUser && (
                          <span className="ml-2 text-sm text-blue-600 dark:text-blue-400">
                            (You)
                          </span>
                        )}
                      </p>
                    )}
                    {achievement.user?.username && (
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {achievement.user.username}
                      </p>
                    )}
                  </div>
                </Link>

                {/* Points */}
                <div className="text-right flex-shrink-0">
                  <p className="text-lg font-bold text-green-600 dark:text-green-400">
                    {achievement.points_earned}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    points
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!loading && !error && topUsers.length > 0 && (
        <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
          <p className="text-sm text-gray-600 dark:text-gray-400 text-center">
            Congratulations to all top performers! 🎉
          </p>
        </div>
      )}
    </Modal>
  );
};

export default MonthlyTop10Modal;
