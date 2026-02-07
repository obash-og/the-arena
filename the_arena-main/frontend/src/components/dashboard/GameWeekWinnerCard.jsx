import { Link } from 'react-router-dom';
import Avatar from '../shared/Avatar';

const GameWeekWinnerCard = ({ winner }) => {
  if (!winner) return null;

  const { user, game_week, points_earned, awarded_at } = winner;

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric' 
    });
  };

  return (
    <div className="bg-gradient-to-r from-yellow-50 to-yellow-100 dark:from-yellow-900/20 dark:to-yellow-800/20 rounded-lg p-4 border-2 border-yellow-400 dark:border-yellow-500 shadow-md">
      <div className="flex items-center space-x-2 mb-3">
        <span className="text-2xl">🏆</span>
        <h3 className="text-sm font-bold text-gray-900 dark:text-white">
          Game Week {game_week?.week_number || ''} Winner
        </h3>
      </div>

      <Link 
        to={`/profile/${user?.id}`}
        className="flex items-center space-x-3 hover:opacity-80 transition-opacity"
      >
        <Avatar
          src={user?.profile_picture}
          sizes={user?.optimized_profile_picture}
          alt={user?.username}
          size="md"
          className="flex-shrink-0"
        />
        
        <div className="flex-1 min-w-0">
          <p className="text-base font-semibold text-gray-900 dark:text-white truncate">
            {user?.username}
          </p>
          
          <div className="flex items-center space-x-4 text-sm text-gray-600 dark:text-gray-400">
            <div className="flex items-center space-x-1">
              <span className="font-medium">Points:</span>
              <span className="text-green-600 dark:text-green-400 font-bold">
                {points_earned}
              </span>
            </div>
            
            <div className="flex items-center space-x-1">
              <span className="font-medium">Won:</span>
              <span>{formatDate(awarded_at)}</span>
            </div>
          </div>
        </div>
      </Link>

      <div className="mt-3 pt-3 border-t border-yellow-300 dark:border-yellow-700">
        <p className="text-xs text-gray-600 dark:text-gray-400 text-center">
          Congratulations on winning Game Week {game_week?.week_number}! 🎉
        </p>
      </div>
    </div>
  );
};

export default GameWeekWinnerCard;
