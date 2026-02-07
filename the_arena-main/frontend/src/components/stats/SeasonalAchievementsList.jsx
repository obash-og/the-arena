import { useState, useEffect } from 'react';
import { getUserAchievements } from '../../services/apiHelpers';
import Loader from '../shared/Loader';

const SeasonalAchievementsList = ({ userId }) => {
  const [achievements, setAchievements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchAchievements = async () => {
      try {
        setLoading(true);
        const data = await getUserAchievements(userId);
        setAchievements(data.results || data || []);
      } catch (err) {
        setError(err.message || 'Failed to load achievements');
      } finally {
        setLoading(false);
      }
    };

    fetchAchievements();
  }, [userId]);

  const getAchievementIcon = (type) => {
    switch (type) {
      case 'gameweek_winner':
        return '🏆';
      case 'monthly_top10':
        return '⭐';
      default:
        return '🎖️';
    }
  };

  const getAchievementTitle = (achievement) => {
    if (achievement.achievement_type === 'gameweek_winner') {
      return `Game Week ${achievement.game_week?.week_number || ''} Winner`;
    } else if (achievement.achievement_type === 'monthly_top10') {
      const date = new Date(achievement.month);
      const monthName = date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      return `Monthly Top 10 - ${monthName} (Rank #${achievement.rank})`;
    }
    return 'Achievement';
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric', 
      year: 'numeric' 
    });
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-8">
        <Loader />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <p className="text-red-500 dark:text-red-400">{error}</p>
      </div>
    );
  }

  if (achievements.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-500 dark:text-gray-400">
          No achievements yet. Keep predicting to earn your first achievement!
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
        Seasonal Achievements
      </h3>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {achievements.map((achievement) => (
          <div
            key={achievement.id}
            className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4 border-2 border-yellow-400 dark:border-yellow-500 hover:shadow-lg transition-shadow"
          >
            <div className="flex items-start space-x-4">
              <div className="text-4xl flex-shrink-0">
                {getAchievementIcon(achievement.achievement_type)}
              </div>
              
              <div className="flex-1 min-w-0">
                <h4 className="text-base font-semibold text-gray-900 dark:text-white mb-1">
                  {getAchievementTitle(achievement)}
                </h4>
                
                <div className="flex flex-col space-y-1 text-sm text-gray-600 dark:text-gray-400">
                  <div className="flex items-center space-x-2">
                    <span className="font-medium">Points:</span>
                    <span className="text-green-600 dark:text-green-400 font-semibold">
                      {achievement.points_earned}
                    </span>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <span className="font-medium">Earned:</span>
                    <span>{formatDate(achievement.awarded_at)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SeasonalAchievementsList;
