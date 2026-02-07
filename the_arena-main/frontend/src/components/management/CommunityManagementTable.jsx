import { useState } from 'react';
import { FiEdit2, FiTrash2, FiUsers, FiMessageSquare, FiUserPlus, FiMail, FiLink } from '../shared/Icons';

/**
 * CommunityManagementTable component
 * Displays communities in a table with management actions
 */
const CommunityManagementTable = ({
  communities,
  onEdit,
  onDelete,
  onViewMembers,
  onViewPosts,
  onViewJoinRequests,
  onInviteMembers,
  onManageJoinLink,
}) => {
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const handleDelete = (community) => {
    if (deleteConfirm === community.id) {
      onDelete(community);
      setDeleteConfirm(null);
    } else {
      setDeleteConfirm(community.id);
      setTimeout(() => setDeleteConfirm(null), 3000);
    }
  };

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
        <thead className="bg-gray-50 dark:bg-gray-800">
          <tr>
            <th className="px-6 py-3 text-left text-xs font-medium
              text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Community
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium
              text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              League
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium
              text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Members
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium
              text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Created
            </th>
            <th className="px-6 py-3 text-right text-xs font-medium
              text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Actions
            </th>
          </tr>
        </thead>
        <tbody className="bg-white dark:bg-gray-900 divide-y
          divide-gray-200 dark:divide-gray-700">
          {communities.map((community) => (
            <tr key={community.id} className="hover:bg-gray-50
              dark:hover:bg-gray-800">
              <td className="px-6 py-4 whitespace-nowrap">
                <div className="flex items-center">
                  {community.logo && (
                    <img
                      src={community.logo}
                      alt={community.name}
                      className="h-10 w-10 rounded-full mr-3"
                    />
                  )}
                  <div>
                    <div className="flex items-center gap-2">
                      <div className="text-sm font-medium text-gray-900
                        dark:text-white">
                        {community.name}
                      </div>
                      {community.is_private && (
                        <span className="inline-flex items-center px-2 py-0.5
                          rounded text-xs font-medium bg-purple-100
                          text-purple-800 dark:bg-purple-900/40
                          dark:text-purple-300">
                          Private
                        </span>
                      )}
                    </div>
                    <div className="text-sm text-gray-500
                      dark:text-gray-400">
                      {community.slug}
                    </div>
                  </div>
                </div>
              </td>
              <td className="px-6 py-4 whitespace-nowrap">
                <span className="text-sm text-gray-900 dark:text-white">
                  {community.league?.name}
                </span>
              </td>
              <td className="px-6 py-4 whitespace-nowrap">
                <span className="text-sm text-gray-900 dark:text-white">
                  {community.member_count}
                </span>
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm
                text-gray-500 dark:text-gray-400">
                {new Date(community.created_at).toLocaleDateString()}
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-right
                text-sm font-medium">
                <div className="flex justify-end space-x-2">
                  {community.is_private && community.is_creator && (
                    <>
                      {onViewJoinRequests && (
                        <button
                          onClick={() => onViewJoinRequests(community)}
                          className="text-green-600 hover:text-green-900
                            dark:text-green-400 dark:hover:text-green-300"
                          title="View Join Requests"
                        >
                          <FiUserPlus className="w-5 h-5" />
                        </button>
                      )}
                      {onInviteMembers && (
                        <button
                          onClick={() => onInviteMembers(community)}
                          className="text-cyan-600 hover:text-cyan-900
                            dark:text-cyan-400 dark:hover:text-cyan-300"
                          title="Invite Members"
                        >
                          <FiMail className="w-5 h-5" />
                        </button>
                      )}
                      {onManageJoinLink && (
                        <button
                          onClick={() => onManageJoinLink(community)}
                          className="text-orange-600 hover:text-orange-900
                            dark:text-orange-400 dark:hover:text-orange-300"
                          title="Manage Join Link"
                        >
                          <FiLink className="w-5 h-5" />
                        </button>
                      )}
                    </>
                  )}
                  <button
                    onClick={() => onViewMembers(community)}
                    className="text-blue-600 hover:text-blue-900
                      dark:text-blue-400 dark:hover:text-blue-300"
                    title="View Members"
                  >
                    <FiUsers className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => onViewPosts(community)}
                    className="text-purple-600 hover:text-purple-900
                      dark:text-purple-400 dark:hover:text-purple-300"
                    title="View Posts"
                  >
                    <FiMessageSquare className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => onEdit(community)}
                    className="text-indigo-600 hover:text-indigo-900
                      dark:text-indigo-400 dark:hover:text-indigo-300"
                    title="Edit"
                  >
                    <FiEdit2 className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => handleDelete(community)}
                    className={`${
                      deleteConfirm === community.id
                        ? 'text-red-900 dark:text-red-300'
                        : 'text-red-600 dark:text-red-400'
                    } hover:text-red-900 dark:hover:text-red-300`}
                    title={deleteConfirm === community.id
                      ? 'Click again to confirm'
                      : 'Delete'}
                  >
                    <FiTrash2 className="w-5 h-5" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {communities.length === 0 && (
        <div className="text-center py-12 text-gray-500
          dark:text-gray-400">
          No communities found
        </div>
      )}
    </div>
  );
};

export default CommunityManagementTable;

