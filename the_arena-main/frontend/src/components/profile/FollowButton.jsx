import { useState } from 'react';
import Button from '../shared/Button';
import useFollow from '../../hooks/useFollow';

const FollowButton = ({ userId, initialFollowing = false, targetUser }) => {
  const { isFollowing, loading, followUser, unfollowUser } = useFollow(userId, initialFollowing);
  const [statusMessage, setStatusMessage] = useState('');
  const [isHovered, setIsHovered] = useState(false);

  const handleClick = async () => {
    if (isFollowing) {
      // Unfollow the user
      const result = await unfollowUser();
      if (result.success) {
        setStatusMessage(`You unfollowed ${targetUser?.username || 'this user'}`);
      } else {
        setStatusMessage(`Failed to unfollow ${targetUser?.username || 'this user'}`);
      }
    } else {
      // Follow the user
      const result = await followUser(userId, false);
      if (result.success) {
        setStatusMessage(`You are now following ${targetUser?.username || 'this user'}`);
      } else {
        setStatusMessage(`Failed to follow ${targetUser?.username || 'this user'}`);
      }
    }
  };

  const getButtonText = () => {
    if (loading) return 'Loading...';
    if (isFollowing) {
      return isHovered ? 'Unfollow' : 'Following';
    }
    return 'Follow';
  };

  const getButtonVariant = () => {
    if (isFollowing && isHovered) {
      return 'danger';
    }
    return isFollowing ? 'secondary' : 'primary';
  };

  return (
    <>
      {/* Screen reader announcements */}
      <div 
        role="status" 
        aria-live="polite" 
        aria-atomic="true"
        className="sr-only"
      >
        {statusMessage}
      </div>

      <Button
        onClick={handleClick}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        disabled={loading}
        variant={getButtonVariant()}
        title={isFollowing ? 'Click to unfollow this user' : 'Follow this user'}
        aria-label={isFollowing ? `Unfollow ${targetUser?.username || 'user'}` : `Follow ${targetUser?.username || 'user'}`}
        aria-pressed={isFollowing}
      >
        {getButtonText()}
      </Button>
    </>
  );
};

export default FollowButton;
