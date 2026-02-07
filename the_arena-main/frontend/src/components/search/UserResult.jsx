import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import Avatar from "../shared/Avatar";
import Button from "../shared/Button";
import { api } from "../../services/api";
import usePublicAccess from "../../hooks/usePublicAccess";

const UserResult = ({ user }) => {
  const navigate = useNavigate();
  const { user: currentUser, isAuthenticated } = useAuth();
  const { requireAuth } = usePublicAccess();
  const [isFollowing, setIsFollowing] = useState(user.is_following || false);
  const [loading, setLoading] = useState(false);

  const isCurrentUser = currentUser?.id === user.id;

  const handleFollowClick = async () => {
    // Check authentication before allowing follow
    const canProceed = requireAuth(
      async () => {
        setLoading(true);
        try {
          await api.post(`/users/${user.id}/follow/`);
          setIsFollowing(true);
        } catch (error) {
          console.error('Failed to follow user:', error);
        } finally {
          setLoading(false);
        }
      },
      "follow",
      { userId: user.id }
    );

    if (!canProceed) {
      return; // Auth prompt will be shown
    }
  };

  const handleUnfollowClick = async () => {
    if (loading) return;
    
    setLoading(true);
    try {
      await api.delete(`/users/${user.id}/follow/`);
      setIsFollowing(false);
    } catch (error) {
      console.error('Failed to unfollow user:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleClick = () => {
    navigate(`/profile/${user.id}`);
  };

  return (
    <div className="flex items-center justify-between p-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 rounded-lg transition-colors">
      <div
        className="flex items-center gap-3 flex-1 cursor-pointer"
        onClick={handleClick}
      >
        <Avatar
          src={user.profile_picture}
          sizes={user.optimized_profile_picture}
          alt={user.full_name || user.username || 'User'}
          fallback={user.full_name || user.username || 'User'}
          size="md"
        />
        <div className="flex-1 min-w-0">
          <p className="font-medium text-gray-900 dark:text-white truncate">
            {user.full_name || user.username || 'User'}
          </p>
          {user.username && user.full_name && (
            <p className="text-sm text-gray-600 dark:text-gray-400 truncate">
              @{user.username}
            </p>
          )}
          {user.bio && (
            <p className="text-sm text-gray-600 dark:text-gray-400 truncate">
              {user.bio}
            </p>
          )}
          {user.current_badge && (
            <span className="inline-flex items-center px-2 py-0.5 mt-1 text-xs font-medium rounded bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300">
              {user.current_badge}
            </span>
          )}
        </div>
      </div>

      {!isCurrentUser && isAuthenticated && (
        <Button
          variant={isFollowing ? "secondary" : "primary"}
          size="sm"
          onClick={isFollowing ? handleUnfollowClick : handleFollowClick}
          disabled={loading}
          aria-label={isFollowing ? 'Unfollow user' : 'Follow user'}
        >
          {loading ? "Loading..." : isFollowing ? "Unfollow" : "Follow"}
        </Button>
      )}
    </div>
  );
};

export default UserResult;
