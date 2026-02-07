import { useState, useEffect } from 'react';
import { FiX, FiUser, FiUserMinus } from '../shared/Icons';
import { getCommunityMembers, removeCommunityMember } from '../../services/managementApi';
import Loader from '../shared/Loader';
import toast from '../../utils/toast';

/**
 * CommunityMembersModal component
 * Displays list of community members
 */
const CommunityMembersModal = ({ community, onClose }) => {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [removingMember, setRemovingMember] = useState(null);

  useEffect(() => {
    fetchMembers();
  }, [community]);

  const fetchMembers = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getCommunityMembers(community.slug);
      // Handle paginated response
      const membersList = data.results || data;
      setMembers(membersList);
    } catch (err) {
      setError(err.message || 'Failed to fetch members');
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveMember = async (userId, username) => {
    if (!window.confirm(`Are you sure you want to remove ${username} from this community?`)) {
      return;
    }

    try {
      setRemovingMember(userId);
      await removeCommunityMember(community.slug, userId);
      toast.success(`${username} has been removed from the community`);
      await fetchMembers(); // Refresh the list
    } catch (err) {
      toast.error(err.message || 'Failed to remove member');
    } finally {
      setRemovingMember(null);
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
              <h3 className="text-lg font-medium text-gray-900
                dark:text-white">
                Members of {community.name}
              </h3>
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
                <div className="space-y-3">
                  {members.map((membership) => (
                    <div
                      key={membership.id}
                      className="flex items-center justify-between p-3
                        bg-gray-50 dark:bg-gray-700 rounded-lg"
                    >
                      <div className="flex items-center space-x-3">
                        {membership.user.profile_picture ? (
                          <img
                            src={membership.user.profile_picture}
                            alt={membership.user.username}
                            className="w-10 h-10 rounded-full"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-full
                            bg-primary-100 dark:bg-primary-900
                            flex items-center justify-center">
                            <FiUser className="w-5 h-5 text-primary-600
                              dark:text-primary-400" />
                          </div>
                        )}
                        <div>
                          <p className="text-sm font-medium text-gray-900
                            dark:text-white">
                            {membership.user.username}
                          </p>
                          <p className="text-xs text-gray-500
                            dark:text-gray-400">
                            Joined{' '}
                            {new Date(
                              membership.joined_at
                            ).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      {community.is_creator && (
                        <button
                          onClick={() => handleRemoveMember(
                            membership.user.id,
                            membership.user.username
                          )}
                          disabled={removingMember === membership.user.id}
                          className="text-red-600 hover:text-red-900
                            dark:text-red-400 dark:hover:text-red-300
                            disabled:opacity-50 disabled:cursor-not-allowed"
                          title="Remove member"
                        >
                          <FiUserMinus className="w-5 h-5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                {members.length === 0 && (
                  <div className="text-center py-8 text-gray-500
                    dark:text-gray-400">
                    No members yet
                  </div>
                )}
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

export default CommunityMembersModal;

