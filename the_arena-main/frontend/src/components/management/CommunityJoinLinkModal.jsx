import { useState, useEffect } from 'react';
import { FiX, FiCopy, FiCheck, FiLink, FiRefreshCw } from '../shared/Icons';
import Button from '../shared/Button';
import Loader from '../shared/Loader';
import toast from '../../utils/toast';
import api from '../../services/api';

/**
 * CommunityJoinLinkModal component
 * Modal for managing shareable join links for private communities
 */
const CommunityJoinLinkModal = ({ community, onClose }) => {
  const [joinLink, setJoinLink] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    fetchJoinLink();
  }, [community]);

  const fetchJoinLink = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/communities/${community.slug}/join-link/detail/`);
      setJoinLink(response.data);
    } catch (error) {
      if (error.response?.status === 404) {
        // No join link exists yet
        setJoinLink(null);
      } else {
        toast.error('Failed to fetch join link');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = async () => {
    try {
      setGenerating(true);
      const response = await api.post(`/communities/${community.slug}/join-link/`);
      setJoinLink(response.data.join_link);
      toast.success('Join link created successfully');
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to create join link');
    } finally {
      setGenerating(false);
    }
  };

  const handleCopy = async () => {
    if (!joinLink) return;

    try {
      const fullUrl = `${window.location.origin}/communities/join/${joinLink.token}`;
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      toast.success('Link copied to clipboard');
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      toast.error('Failed to copy link');
    }
  };

  const handleToggleActive = async () => {
    try {
      const response = await api.put(`/communities/${community.slug}/join-link/detail/`, {
        is_active: !joinLink.is_active
      });
      setJoinLink(response.data);
      toast.success(response.data.is_active ? 'Link activated' : 'Link deactivated');
    } catch (error) {
      toast.error('Failed to update link');
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this join link? This action cannot be undone.')) {
      return;
    }

    try {
      await api.delete(`/communities/${community.slug}/join-link/detail/`);
      setJoinLink(null);
      toast.success('Join link deleted');
    } catch (error) {
      toast.error('Failed to delete link');
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
        <div
          className="fixed inset-0 transition-opacity bg-gray-500 bg-opacity-75 dark:bg-gray-900 dark:bg-opacity-75"
          onClick={onClose}
        />

        <div className="inline-block align-bottom bg-white dark:bg-gray-800 rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-2xl sm:w-full">
          <div className="bg-white dark:bg-gray-800 px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                  Join Link for {community.name}
                </h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  Share this link to allow users to join directly
                </p>
              </div>
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-gray-500 dark:hover:text-gray-300"
              >
                <FiX className="w-6 h-6" />
              </button>
            </div>

            {loading ? (
              <div className="py-8">
                <Loader />
              </div>
            ) : joinLink ? (
              <div className="space-y-4">
                {/* Link Display */}
                <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <FiLink className="w-5 h-5 text-gray-500 dark:text-gray-400" />
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      Join Link
                    </span>
                    {!joinLink.is_valid && (
                      <span className="px-2 py-0.5 text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300 rounded">
                        Inactive
                      </span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={`${window.location.origin}/communities/join/${joinLink.token}`}
                      readOnly
                      className="flex-1 px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-900 dark:text-white"
                    />
                    <button
                      onClick={handleCopy}
                      className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 flex items-center gap-2"
                    >
                      {copied ? (
                        <>
                          <FiCheck className="w-4 h-4" />
                          Copied
                        </>
                      ) : (
                        <>
                          <FiCopy className="w-4 h-4" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Link Stats */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
                    <div className="text-sm text-gray-500 dark:text-gray-400">Uses</div>
                    <div className="text-2xl font-bold text-gray-900 dark:text-white">
                      {joinLink.use_count}
                      {joinLink.max_uses && (
                        <span className="text-sm text-gray-500 dark:text-gray-400">
                          {' '}/ {joinLink.max_uses}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
                    <div className="text-sm text-gray-500 dark:text-gray-400">Status</div>
                    <div className="text-lg font-semibold">
                      {joinLink.is_active ? (
                        <span className="text-green-600 dark:text-green-400">Active</span>
                      ) : (
                        <span className="text-red-600 dark:text-red-400">Inactive</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
                  <Button
                    variant={joinLink.is_active ? 'secondary' : 'primary'}
                    onClick={handleToggleActive}
                    className="flex-1"
                  >
                    {joinLink.is_active ? 'Deactivate' : 'Activate'}
                  </Button>
                  <Button
                    variant="danger"
                    onClick={handleDelete}
                  >
                    Delete Link
                  </Button>
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <FiLink className="w-16 h-16 mx-auto text-gray-400 dark:text-gray-500 mb-4" />
                <h4 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                  No Join Link Yet
                </h4>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
                  Create a shareable link that allows users to join your community directly without approval.
                </p>
                <Button
                  variant="primary"
                  onClick={handleGenerate}
                  loading={generating}
                  disabled={generating}
                >
                  <FiRefreshCw className="w-4 h-4 mr-2" />
                  Generate Join Link
                </Button>
              </div>
            )}
          </div>

          <div className="bg-gray-50 dark:bg-gray-700 px-4 py-3 sm:px-6 flex justify-end">
            <Button variant="secondary" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CommunityJoinLinkModal;
