import { useState, useEffect } from 'react';
import { FiX, FiTrash2 } from '../shared/Icons';
import {
  getCommunityPosts,
  deleteCommunityPost,
} from '../../services/managementApi';
import Loader from '../shared/Loader';
import toast from '../../utils/toast';

/**
 * CommunityPostsModal component
 * Displays and moderates community posts
 */
const CommunityPostsModal = ({ community, onClose }) => {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  useEffect(() => {
    fetchPosts();
  }, [community]);

  const fetchPosts = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getCommunityPosts(community.slug);
      // Handle paginated response
      const postsList = data.results || data;
      setPosts(postsList);
    } catch (err) {
      setError(err.message || 'Failed to fetch posts');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (post) => {
    if (deleteConfirm === post.id) {
      try {
        await deleteCommunityPost(community.slug, post.id);
        setPosts((prev) => prev.filter((p) => p.id !== post.id));
        setDeleteConfirm(null);
      } catch (err) {
        toast.error(err.message || 'Failed to delete post');
      }
    } else {
      setDeleteConfirm(post.id);
      setTimeout(() => setDeleteConfirm(null), 3000);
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
          transition-all sm:my-8 sm:align-middle sm:max-w-4xl sm:w-full">
          <div className="bg-white dark:bg-gray-800 px-4 pt-5 pb-4
            sm:p-6 sm:pb-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium text-gray-900
                dark:text-white">
                Posts in {community.name}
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
                <div className="space-y-4">
                  {posts.map((post) => (
                    <div
                      key={post.id}
                      className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg"
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-2">
                            <span className="text-sm font-medium
                              text-gray-900 dark:text-white">
                              {post.author.username}
                            </span>
                            <span className="text-xs text-gray-500
                              dark:text-gray-400">
                              {new Date(
                                post.created_at
                              ).toLocaleDateString()}
                            </span>
                          </div>
                          <p className="text-sm text-gray-700
                            dark:text-gray-300 mb-2">
                            {post.content}
                          </p>
                          {post.media_url && (
                            <div className="mt-2">
                              {post.post_type === 'image' ? (
                                <img
                                  src={post.media_url}
                                  alt="Post media"
                                  className="max-w-xs rounded-lg"
                                />
                              ) : post.post_type === 'video' ? (
                                <video
                                  src={post.media_url}
                                  controls
                                  className="max-w-xs rounded-lg"
                                />
                              ) : null}
                            </div>
                          )}
                          <div className="mt-2 flex items-center space-x-4
                            text-xs text-gray-500 dark:text-gray-400">
                            <span>{post.like_count} likes</span>
                            <span>{post.comment_count} comments</span>
                          </div>
                        </div>
                        <button
                          onClick={() => handleDelete(post)}
                          className={`ml-4 ${
                            deleteConfirm === post.id
                              ? 'text-red-900 dark:text-red-300'
                              : 'text-red-600 dark:text-red-400'
                          } hover:text-red-900 dark:hover:text-red-300`}
                          title={
                            deleteConfirm === post.id
                              ? 'Click again to confirm'
                              : 'Delete post'
                          }
                        >
                          <FiTrash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                {posts.length === 0 && (
                  <div className="text-center py-8 text-gray-500
                    dark:text-gray-400">
                    No posts yet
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

export default CommunityPostsModal;

