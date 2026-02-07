import { useState, useEffect } from 'react';
import { FiX } from '../shared/Icons';
import JoinRequestList from '../communities/JoinRequestList';
import Loader from '../shared/Loader';
import { useCommunity } from '../../hooks/useCommunity';
import toast from '../../utils/toast';

/**
 * CommunityJoinRequestsModal component
 * Displays join requests for a specific private community
 */
const CommunityJoinRequestsModal = ({ community, onClose, onRefresh }) => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { fetchJoinRequests, approveJoinRequest, rejectJoinRequest } = useCommunity();

  useEffect(() => {
    loadRequests();
  }, [community]);

  const loadRequests = async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await fetchJoinRequests(community.slug);
      if (result.success && result.data) {
        const requestsList = Array.isArray(result.data) ? result.data : result.data.results || [];
        setRequests(requestsList);
      } else {
        setError(result.error || 'Failed to fetch join requests');
      }
    } catch (err) {
      setError(err.message || 'Failed to fetch join requests');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (requestId) => {
    const result = await approveJoinRequest(requestId);
    if (result.success) {
      toast.success('Join request approved!');
      await loadRequests();
      if (onRefresh) {
        onRefresh();
      }
    } else {
      toast.error(result.error || 'Failed to approve request');
    }
  };

  const handleReject = async (requestId) => {
    const result = await rejectJoinRequest(requestId);
    if (result.success) {
      toast.success('Join request rejected.');
      await loadRequests();
    } else {
      toast.error(result.error || 'Failed to reject request');
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4
        pt-4 pb-20 text-center sm:block sm:p-0">
        <div
          className="fixed inset-0 transition-opacity bg-gray-500
            bg-opacity-75 dark:bg-gray-900 dark:bg-opacity-75"
          onClick={onClose}
        />

        <div className="inline-block align-bottom bg-white dark:bg-gray-800
          rounded-lg text-left overflow-hidden shadow-xl transform
          transition-all sm:my-8 sm:align-middle sm:max-w-2xl sm:w-full">
          <div className="bg-white dark:bg-gray-800 px-4 pt-5 pb-4
            sm:p-6 sm:pb-4">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h3 className="text-lg font-medium text-gray-900
                  dark:text-white">
                  Join Requests for {community.name}
                </h3>
                {!loading && (
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                    {requests.length} pending {requests.length === 1 ? 'request' : 'requests'}
                  </p>
                )}
              </div>
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-gray-500
                  dark:hover:text-gray-300"
              >
                <FiX className="w-6 h-6" />
              </button>
            </div>

            {loading ? (
              <div className="py-8">
                <Loader />
              </div>
            ) : error ? (
              <div className="py-4 text-center text-red-600
                dark:text-red-400">
                {error}
              </div>
            ) : (
              <div className="max-h-96 overflow-y-auto">
                <JoinRequestList
                  requests={requests}
                  onApprove={handleApprove}
                  onReject={handleReject}
                  onRefresh={loadRequests}
                />
              </div>
            )}

            <div className="mt-6 flex justify-end">
              <button
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-gray-700
                  dark:text-gray-300 bg-white dark:bg-gray-700 border
                  border-gray-300 dark:border-gray-600 rounded-md
                  hover:bg-gray-50 dark:hover:bg-gray-600"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CommunityJoinRequestsModal;
