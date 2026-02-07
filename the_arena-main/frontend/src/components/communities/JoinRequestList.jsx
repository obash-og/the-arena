import { useState } from 'react';
import Avatar from '../shared/Avatar';
import Button from '../shared/Button';
import { formatDistanceToNow } from 'date-fns';

const JoinRequestList = ({ requests, onApprove, onReject, onRefresh }) => {
  const [loadingStates, setLoadingStates] = useState({});

  const handleApprove = async (requestId) => {
    setLoadingStates((prev) => ({ ...prev, [`approve-${requestId}`]: true }));
    try {
      await onApprove(requestId);
      if (onRefresh) {
        await onRefresh();
      }
    } finally {
      setLoadingStates((prev) => ({ ...prev, [`approve-${requestId}`]: false }));
    }
  };

  const handleReject = async (requestId) => {
    setLoadingStates((prev) => ({ ...prev, [`reject-${requestId}`]: true }));
    try {
      await onReject(requestId);
      if (onRefresh) {
        await onRefresh();
      }
    } finally {
      setLoadingStates((prev) => ({ ...prev, [`reject-${requestId}`]: false }));
    }
  };

  if (!requests || requests.length === 0) {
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
              d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
            />
          </svg>
        </div>
        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
          No Pending Requests
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          When users request to join your private community, they'll appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {requests.map((request) => (
        <div
          key={request.id}
          className="flex items-center gap-4 p-4 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 transition-colors"
        >
          {/* User Avatar and Info */}
          <Avatar
            src={request.user?.profile_picture}
            sizes={request.user?.optimized_profile_picture}
            alt={request.user?.username || 'User'}
            fallback={request.user?.username}
            size="lg"
            className="flex-shrink-0"
          />

          <div className="flex-1 min-w-0">
            <h4 className="text-sm font-medium text-gray-900 dark:text-white truncate">
              {request.user?.username || 'Unknown User'}
            </h4>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Requested{' '}
              {request.created_at
                ? formatDistanceToNow(new Date(request.created_at), {
                    addSuffix: true,
                  })
                : 'recently'}
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <Button
              variant="primary"
              size="sm"
              onClick={() => handleApprove(request.id)}
              loading={loadingStates[`approve-${request.id}`]}
              disabled={
                loadingStates[`approve-${request.id}`] ||
                loadingStates[`reject-${request.id}`]
              }
              className="min-w-[80px]"
            >
              Approve
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => handleReject(request.id)}
              loading={loadingStates[`reject-${request.id}`]}
              disabled={
                loadingStates[`approve-${request.id}`] ||
                loadingStates[`reject-${request.id}`]
              }
              className="min-w-[80px]"
            >
              Reject
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
};

export default JoinRequestList;
