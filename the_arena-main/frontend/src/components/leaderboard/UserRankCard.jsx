import Avatar from '../shared/Avatar';
import Badge from '../shared/Badge';

const UserRankCard = ({ user, loading }) => {
  if (loading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mt-6">
        <div className="animate-pulse flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="rounded-full bg-gray-300 dark:bg-gray-700 h-16 w-16"></div>
            <div className="space-y-2">
              <div className="h-4 bg-gray-300 dark:bg-gray-700 rounded w-32"></div>
              <div className="h-3 bg-gray-300 dark:bg-gray-700 rounded w-24"></div>
            </div>
          </div>
          <div className="h-8 bg-gray-300 dark:bg-gray-700 rounded w-20"></div>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const isInTop100 = user.rank <= 100;

  return (
    <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-lg shadow-lg p-6 mt-6 border-2 border-blue-200 dark:border-blue-800">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Avatar
            src={user.profile_picture}
            sizes={user.optimized_profile_picture}
            alt={user.full_name || user.username || 'User'}
            size="lg"
          />
          <div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">
              Your Rank
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {user.full_name || user.username || 'User'}
            </p>
            {user.username && user.full_name && (
              <p className="text-xs text-gray-500 dark:text-gray-500">
                @{user.username}
              </p>
            )}
            {user.current_badge && (
              <div className="mt-2">
                <Badge tier={user.current_badge} size="sm" />
              </div>
            )}
          </div>
        </div>

        <div className="text-right">
          <div className="text-3xl font-bold text-blue-600 dark:text-blue-400">
            #{user.rank}
          </div>
          <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            {user.total_points} points
          </div>
          {!isInTop100 && (
            <div className="text-xs text-gray-500 dark:text-gray-500 mt-2">
              Not in top 100
            </div>
          )}
        </div>
      </div>

      {user.rank > 1 && user.points_to_next_rank && (
        <div className="mt-4 pt-4 border-t border-blue-200 dark:border-blue-800">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600 dark:text-gray-400">
              Points to next rank:
            </span>
            <span className="font-semibold text-gray-900 dark:text-white">
              {user.points_to_next_rank}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserRankCard;
