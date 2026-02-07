import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import Button from "../shared/Button";
import { useCommunity } from "../../hooks/useCommunity";
import usePublicAccess from "../../hooks/usePublicAccess";

const CommunityResult = ({ community }) => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { joinCommunity, leaveCommunity } = useCommunity();
  const { requireAuth } = usePublicAccess();
  const [isMember, setIsMember] = useState(community.is_member || false);
  const [loading, setLoading] = useState(false);

  const handleJoinToggle = async () => {
    // Check authentication before allowing join/leave
    const canProceed = requireAuth(
      async () => {
        setLoading(true);

        if (isMember) {
          const result = await leaveCommunity(community.slug);
          if (result.success) {
            setIsMember(false);
          }
        } else {
          const result = await joinCommunity(community.slug);
          if (result.success) {
            setIsMember(true);
          }
        }

        setLoading(false);
      },
      "joinCommunity",
      { communitySlug: community.slug }
    );

    if (!canProceed) {
      return; // Auth prompt will be shown
    }
  };

  const handleClick = () => {
    navigate(`/communities/${community.slug}`);
  };

  return (
    <div className="flex items-start justify-between p-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 rounded-lg transition-colors">
      <div className="flex-1 cursor-pointer" onClick={handleClick}>
        <div className="flex items-center gap-2 mb-2">
          <h3 className="font-semibold text-gray-900 dark:text-white">
            {community.name}
          </h3>
          {community.league && (
            <span className="inline-flex items-center px-2 py-0.5 text-xs font-medium rounded bg-accent-100 dark:bg-accent-900/30 text-accent-700 dark:text-accent-300">
              {community.league.name || community.league.code}
            </span>
          )}
        </div>

        {community.description && (
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-2 line-clamp-2">
            {community.description}
          </p>
        )}

        <div className="flex items-center gap-4 text-sm text-gray-500 dark:text-gray-400">
          <span>{community.member_count || 0} members</span>
          {community.post_count !== undefined && (
            <span>{community.post_count} posts</span>
          )}
        </div>
      </div>

      {isAuthenticated && (
        <Button
          variant={isMember ? "secondary" : "primary"}
          size="sm"
          onClick={handleJoinToggle}
          disabled={loading}
          className="ml-4"
        >
          {loading ? "Loading..." : isMember ? "Joined" : "Join"}
        </Button>
      )}
    </div>
  );
};

export default CommunityResult;
