import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { api } from "../../services/api";
import Avatar from "../shared/Avatar";
import Button from "../shared/Button";
import { useAuth } from "../../contexts/AuthContext";

const SuggestedUsers = () => {
  const { isAuthenticated } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [followingUserId, setFollowingUserId] = useState(null);

  useEffect(() => {
    // Only fetch if user is authenticated
    if (isAuthenticated) {
      fetchSuggestedUsers();
    } else {
      setLoading(false);
    }
  }, [isAuthenticated]);

  const fetchSuggestedUsers = async () => {
    try {
      // This endpoint would need to be implemented in the backend
      // For now, we'll use a placeholder
      const response = await api.get("/users/suggested/");
      setUsers(response.data.results || response.data);
    } catch (error) {
      console.error("Failed to fetch suggested users:", error);
      // Set empty array on error
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  // Don't render for unauthenticated users
  if (!isAuthenticated) {
    return null;
  }

  const handleFollowClick = async (user) => {
    try {
      setFollowingUserId(user.id);
      await api.post(`/users/${user.id}/follow/`);
      // Update local state - mark as following instead of removing
      setUsers(users.map((u) => 
        u.id === user.id ? { ...u, is_following: true } : u
      ));
    } catch (error) {
      console.error("Failed to follow user:", error);
    } finally {
      setFollowingUserId(null);
    }
  };

  const handleUnfollowClick = async (user) => {
    try {
      setFollowingUserId(user.id);
      await api.delete(`/users/${user.id}/follow/`);
      // Update local state - mark as not following
      setUsers(users.map((u) => 
        u.id === user.id ? { ...u, is_following: false } : u
      ));
    } catch (error) {
      console.error("Failed to unfollow user:", error);
    } finally {
      setFollowingUserId(null);
    }
  };

  return (
    <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-800">
        <h3 className="font-semibold text-gray-900 dark:text-white">
          Suggested Users
        </h3>
      </div>

      <div className="p-4">
        {loading ? (
          <div className="text-center text-sm text-gray-500 dark:text-gray-400">
            Loading...
          </div>
        ) : users.length === 0 ? (
          <div className="text-center text-sm text-gray-500 dark:text-gray-400">
            No suggestions available
          </div>
        ) : (
          <div className="space-y-3">
            {users.slice(0, 5).map((user) => (
              <div key={user.id} className="flex items-center gap-3">
                <Link to={`/profile/${user.id}`}>
                  <Avatar
                    src={user.profile_picture}
                    sizes={user.optimized_profile_picture}
                    alt={user.full_name || user.username || "User"}
                    size="md"
                  />
                </Link>
                <div className="flex-1 min-w-0">
                  {user.full_name && (
                    <Link
                      to={`/profile/${user.id}`}
                      className="block text-sm font-medium text-gray-900 dark:text-white hover:underline truncate"
                    >
                      {user.full_name}
                    </Link>
                  )}
                  {user.username && (
                    <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                      {user.username}
                    </p>
                  )}
                  {user.bio && (
                    <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                      {user.bio}
                    </p>
                  )}
                </div>
                <Button
                  onClick={() => user.is_following ? handleUnfollowClick(user) : handleFollowClick(user)}
                  variant={user.is_following ? "secondary" : "outline"}
                  size="sm"
                  className="shrink-0"
                  disabled={followingUserId === user.id}
                >
                  {followingUserId === user.id 
                    ? 'Loading...' 
                    : user.is_following 
                      ? 'Unfollow' 
                      : 'Follow'}
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default SuggestedUsers;
