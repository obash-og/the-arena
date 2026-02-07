import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Avatar from '../shared/Avatar';
import Button from '../shared/Button';
import { formatDistanceToNow } from 'date-fns';
import api from '../../services/api';
import toast from '../../utils/toast';

const InvitesList = ({ invites, onUpdate }) => {
  const navigate = useNavigate();
  const [loadingStates, setLoadingStates] = useState({});

  const handleAccept = async (invite) => {
    setLoadingStates((prev) => ({ ...prev, [`accept-${invite.id}`]: true }));
    try {
      await api.post(`/communities/invites/${invite.token}/accept/`);
      toast.success(`You've joined ${invite.community.name}!`);
      if (onUpdate) {
        onUpdate();
      }
      // Navigate to the community
      navigate(`/communities/${invite.community.slug}`);
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to accept invitation');
    } finally {
      setLoadingStates((prev) => ({ ...prev, [`accept-${invite.id}`]: false }));
    }
  };

  const handleDecline = async (invite) => {
    setLoadingStates((prev) => ({ ...prev, [`decline-${invite.id}`]: true }));
    try {
      await api.post(`/communities/invites/${invite.token}/decline/`);
      toast.success('Invitation declined');
      if (onUpdate) {
        onUpdate();
      }
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to decline invitation');
    } finally {
      setLoadingStates((prev) => ({ ...prev, [`decline-${invite.id}`]: false }));
    }
  };

  if (!invites || invites.length === 0) {
    return (
      <div className="text-center py-12 px-4">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-100 dark:bg-gray-800 mb-4">
          <svg
            className="w-8 h-8 text-gray-400 dark:text-gray-500"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
            />
          </svg>
        </div>
        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
          No Pending Invitations
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          When someone invites you to join a private community, it will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {invites.map((invite) => (
        <div
          key={invite.id}
          className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 transition-colors"
        >
          {/* Community Info */}
          <div className="flex items-center gap-3 flex-1 min-w-0">
            {invite.community?.logo ? (
              <img
                src={invite.community.logo}
                alt={invite.community.name}
                className="w-12 h-12 rounded-full flex-shrink-0"
              />
            ) : (
              <div className="w-12 h-12 rounded-full bg-primary-100 dark:bg-primary-900 flex items-center justify-center flex-shrink-0">
                <span className="text-lg font-bold text-primary-600 dark:text-primary-400">
                  {invite.community?.name?.charAt(0) || '?'}
                </span>
              </div>
            )}

            <div className="flex-1 min-w-0">
              <h4 className="text-sm font-medium text-gray-900 dark:text-white truncate">
                {invite.community?.name || 'Unknown Community'}
              </h4>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Invited by {invite.invited_by?.username || 'Unknown'}{' '}
                {invite.created_at &&
                  formatDistanceToNow(new Date(invite.created_at), {
                    addSuffix: true,
                  })}
              </p>
              {invite.community?.description && (
                <p className="text-xs text-gray-600 dark:text-gray-400 mt-1 line-clamp-2">
                  {invite.community.description}
                </p>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <Button
              variant="primary"
              size="sm"
              onClick={() => handleAccept(invite)}
              loading={loadingStates[`accept-${invite.id}`]}
              disabled={
                loadingStates[`accept-${invite.id}`] ||
                loadingStates[`decline-${invite.id}`]
              }
              className="min-w-[80px]"
            >
              Accept
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => handleDecline(invite)}
              loading={loadingStates[`decline-${invite.id}`]}
              disabled={
                loadingStates[`accept-${invite.id}`] ||
                loadingStates[`decline-${invite.id}`]
              }
              className="min-w-[80px]"
            >
              Decline
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
};

export default InvitesList;
