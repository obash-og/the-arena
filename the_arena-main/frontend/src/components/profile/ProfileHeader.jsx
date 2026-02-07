import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Avatar from '../shared/Avatar';
import Badge from '../shared/Badge';
import Button from '../shared/Button';
import FollowButton from './FollowButton';
import { useAuth } from '../../contexts/AuthContext';

const ProfileHeader = ({ user, isOwnProfile, onEditClick, achievementCount = 0 }) => {
  const { user: currentUser } = useAuth();
  const navigate = useNavigate();

  const handleEditClick = () => {
    navigate('/settings');
  };

  if (!user) {
    return null;
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mb-6">
      <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
        {/* Avatar */}
        <div className="flex-shrink-0">
          <Avatar
            src={user.profile_picture}
            sizes={user.optimized_profile_picture}
            alt={user.username}
            size="xl"
          />
        </div>

        {/* User Info */}
        <div className="flex-1">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-1">
                {user.full_name || user.username || 'User'}
              </h1>
              {user.username && user.full_name && (
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  @{user.username}
                </p>
              )}
              {user.current_badge && (
                <div className="flex items-center gap-2 mt-1">
                  <Badge tier={user.current_badge} />
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div>
              {isOwnProfile ? (
                <Button onClick={handleEditClick} variant="secondary">
                  Edit Profile
                </Button>
              ) : (
                <FollowButton 
                  userId={user.id} 
                  initialFollowing={user.is_following}
                  targetUser={user}
                />
              )}
            </div>
          </div>

          {/* Bio */}
          {user.bio && (
            <p className="text-gray-700 dark:text-gray-300 mb-4">
              {user.bio}
            </p>
          )}

          {/* Stats */}
          <div className="flex flex-wrap gap-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900 dark:text-white">
                {user.total_cumulative_score || 0}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                Total Points
              </div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">
                {achievementCount}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                Achievements
              </div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900 dark:text-white">
                {user.follower_count || 0}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                Followers
              </div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900 dark:text-white">
                {user.following_count || 0}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                Following
              </div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900 dark:text-white">
                {user.posts_count || 0}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                Posts
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfileHeader;
