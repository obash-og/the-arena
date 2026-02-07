import { useState, useEffect } from 'react';
import Button from '../shared/Button';
import useMiniLeagues from '../../hooks/useMiniLeagues';
import toast from '../../utils/toast';

/**
 * MemberManagementList Component
 * 
 * Displays a list of all league members with management options.
 * Allows the creator to remove members from the league.
 * 
 * Requirements: 6.1, 6.2, 6.3, 6.4
 */
const MemberManagementList = ({ leagueId, leagueName, onMemberRemoved }) => {
  const { fetchLeagueMembers, removeMember } = useMiniLeagues();

  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [removingMemberId, setRemovingMemberId] = useState(null);
  const [confirmRemove, setConfirmRemove] = useState(null);

  useEffect(() => {
    loadMembers();
  }, [leagueId]);

  const loadMembers = async () => {
    try {
      setLoading(true);
      setError(null);

      const result = await fetchLeagueMembers(leagueId);

      if (result.success) {
        // Handle different response formats - extract members array
        let membersData = Array.isArray(result.data) 
          ? result.data 
          : (result.data?.members || result.data?.results || []);
        
        // Normalize data structure - if user data is at top level, nest it under 'user'
        membersData = membersData.map(member => {
          // If member already has a 'user' property, use as-is
          if (member.user) {
            return member;
          }
          // Otherwise, nest the user data
          const { joined_at, is_creator, ...userData } = member;
          return {
            user: userData,
            joined_at,
            is_creator
          };
        });
        
        setMembers(membersData);
      } else {
        setError(result.error);
      }
    } catch (err) {
      console.error('Error loading members:', err);
      setError('Failed to load members');
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveMember = async (userId) => {
    try {
      setRemovingMemberId(userId);

      const result = await removeMember(leagueId, userId);

      if (result.success) {
        toast.success('Member removed successfully');
        setMembers((prev) => prev.filter((m) => m.user.id !== userId));
        setConfirmRemove(null);
        
        // Notify parent component
        if (onMemberRemoved) {
          onMemberRemoved();
        }
      } else {
        toast.error(result.error || 'Failed to remove member');
      }
    } catch (err) {
      console.error('Error removing member:', err);
      toast.error('Failed to remove member');
    } finally {
      setRemovingMemberId(null);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  // Loading state
  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="animate-pulse flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-900/50 rounded-lg"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gray-300 dark:bg-gray-700 rounded-full"></div>
              <div>
                <div className="h-4 bg-gray-300 dark:bg-gray-700 rounded w-32 mb-2"></div>
                <div className="h-3 bg-gray-300 dark:bg-gray-700 rounded w-24"></div>
              </div>
            </div>
            <div className="h-8 bg-gray-300 dark:bg-gray-700 rounded w-20"></div>
          </div>
        ))}
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-4 border border-red-200 dark:border-red-800">
        <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
        <button
          onClick={loadMembers}
          className="mt-2 text-sm text-red-700 dark:text-red-300 hover:underline"
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-3">
        {members.map((member) => {
          const isRemoving = removingMemberId === member.user.id;

          return (
            <div
              key={member.user.id}
              className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-900/50 rounded-lg border border-gray-200 dark:border-gray-700"
            >
              {/* Member Info */}
              <div className="flex items-center gap-3 flex-1">
                {/* Avatar */}
                <div className="flex-shrink-0 w-10 h-10 bg-gradient-to-br from-primary-400 to-primary-600 rounded-full flex items-center justify-center">
                  <span className="text-white font-semibold text-sm">
                    {(member.user.full_name || member.user.username || 'U')
                      .charAt(0)
                      .toUpperCase()}
                  </span>
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-gray-900 dark:text-white truncate">
                      {member.user.full_name || member.user.username || 'User'}
                    </p>
                    {member.is_creator && (
                      <span className="inline-flex items-center px-2 py-0.5 bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 text-xs font-medium rounded">
                        Creator
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Joined {formatDate(member.joined_at)}
                  </p>
                </div>
              </div>

              {/* Remove Button (not for creator) */}
              {!member.is_creator && (
                <Button
                  onClick={() => setConfirmRemove(member)}
                  variant="danger"
                  size="sm"
                  disabled={isRemoving}
                  loading={isRemoving}
                  className="min-h-[44px] min-w-[44px]"
                  aria-label={`Remove ${member.user.full_name || member.user.username || 'User'} from league`}
                >
                  <svg
                    className="w-4 h-4 mr-1 inline-block"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                  Remove
                </Button>
              )}
            </div>
          );
        })}
      </div>

      {/* Confirmation Modal */}
      {confirmRemove && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="remove-member-title"
          aria-describedby="remove-member-description"
        >
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full p-6">
            <div className="flex items-start gap-4 mb-4">
              <div 
                className="flex-shrink-0 w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center"
                aria-hidden="true"
              >
                <svg
                  className="w-6 h-6 text-red-600 dark:text-red-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                  />
                </svg>
              </div>
              <div className="flex-1">
                <h3 
                  id="remove-member-title"
                  className="text-lg font-semibold text-gray-900 dark:text-white mb-2"
                >
                  Remove Member?
                </h3>
                <p 
                  id="remove-member-description"
                  className="text-sm text-gray-600 dark:text-gray-400"
                >
                  Are you sure you want to remove{' '}
                  <span className="font-medium">
                    {confirmRemove.user.full_name || confirmRemove.user.username || 'User'}
                  </span>{' '}
                  from "{leagueName}"? They will be notified of their removal.
                </p>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <Button
                onClick={() => handleRemoveMember(confirmRemove.user.id)}
                variant="danger"
                size="md"
                loading={removingMemberId === confirmRemove.user.id}
                disabled={removingMemberId === confirmRemove.user.id}
                className="flex-1 min-h-[44px]"
              >
                Remove Member
              </Button>
              <Button
                onClick={() => setConfirmRemove(null)}
                variant="outline"
                size="md"
                disabled={removingMemberId === confirmRemove.user.id}
                className="flex-1 min-h-[44px]"
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default MemberManagementList;
