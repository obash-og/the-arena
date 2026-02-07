import { useState, useEffect } from 'react';
import { FiX, FiUpload } from '../shared/Icons';
import VisibilityToggle from '../communities/VisibilityToggle';
import api from '../../services/api';

/**
 * CommunityForm component
 * Form for creating or editing communities
 */
const CommunityForm = ({ community, onSubmit, onCancel }) => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    league_id: '',
    logo: null,
    is_private: false,
  });
  const [imagePreview, setImagePreview] = useState(null);
  const [leagues, setLeagues] = useState([]);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [loadingLeagues, setLoadingLeagues] = useState(true);

  useEffect(() => {
    fetchLeagues();
  }, []);

  useEffect(() => {
    if (community) {
      setFormData({
        name: community.name || '',
        description: community.description || '',
        league_id: community.league?.id || '',
        logo: null,
        is_private: community.is_private || false,
      });
      if (community.logo) {
        setImagePreview(community.logo);
      }
    }
  }, [community]);

  const fetchLeagues = async () => {
    try {
      setLoadingLeagues(true);
      const response = await api.get('/communities/leagues/');
      // Handle both paginated and non-paginated responses
      const leaguesData = response.data?.results || response.data || [];
      console.log('Fetched leagues:', leaguesData);
      setLeagues(leaguesData);
    } catch (error) {
      console.error('Failed to fetch leagues:', error);
      setLeagues([]);
    } finally {
      setLoadingLeagues(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    // Clear error for this field
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: null }));
    }
  };

  const handleVisibilityChange = (isPrivate) => {
    setFormData((prev) => ({ ...prev, is_private: isPrivate }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        setErrors((prev) => ({ ...prev, logo: 'Please select an image file' }));
        return;
      }
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        setErrors((prev) => ({ ...prev, logo: 'Image must be less than 5MB' }));
        return;
      }
      setFormData((prev) => ({ ...prev, logo: file }));
      setImagePreview(URL.createObjectURL(file));
      if (errors.logo) {
        setErrors((prev) => ({ ...prev, logo: null }));
      }
    }
  };

  const removeImage = () => {
    setFormData((prev) => ({ ...prev, logo: null }));
    setImagePreview(community?.logo || null);
  };

  const validate = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Community name is required';
    }

    if (!formData.description.trim()) {
      newErrors.description = 'Description is required';
    } else if (formData.description.length > 1000) {
      newErrors.description = 'Description must be 1000 characters or less';
    }

    if (!formData.league_id) {
      newErrors.league_id = 'League is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validate()) {
      return;
    }

    setLoading(true);
    try {
      // Create FormData for file upload
      const submitData = new FormData();
      submitData.append('name', formData.name);
      submitData.append('description', formData.description);
      submitData.append('league_id', formData.league_id);
      submitData.append('is_private', formData.is_private);
      if (formData.logo) {
        submitData.append('logo', formData.logo);
      }
      await onSubmit(submitData);
    } catch (error) {
      console.error('Form submission error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4
        pt-4 pb-20 text-center sm:block sm:p-0">
        <div
          className="fixed inset-0 transition-opacity bg-gray-500
            bg-opacity-75 dark:bg-gray-900 dark:bg-opacity-75"
          onClick={onCancel}
        />

        <div className="inline-block align-bottom bg-white dark:bg-gray-800
          rounded-lg text-left overflow-hidden shadow-xl transform
          transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
          <div className="bg-white dark:bg-gray-800 px-4 pt-5 pb-4
            sm:p-6 sm:pb-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium text-gray-900
                dark:text-white">
                {community ? 'Edit Community' : 'Create Community'}
              </h3>
              <button
                onClick={onCancel}
                className="text-gray-400 hover:text-gray-500
                  dark:hover:text-gray-300"
              >
                <FiX className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700
                  dark:text-gray-300 mb-1">
                  Community Name *
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300
                    dark:border-gray-600 rounded-md shadow-sm
                    focus:outline-none focus:ring-primary-500
                    focus:border-primary-500 dark:bg-gray-700
                    dark:text-white"
                  placeholder="Enter community name"
                />
                {errors.name && (
                  <p className="mt-1 text-sm text-red-600
                    dark:text-red-400">
                    {errors.name}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700
                  dark:text-gray-300 mb-1">
                  League *
                </label>
                <select
                  name="league_id"
                  value={formData.league_id}
                  onChange={handleChange}
                  disabled={loadingLeagues}
                  className="w-full px-3 py-2 border border-gray-300
                    dark:border-gray-600 rounded-md shadow-sm
                    focus:outline-none focus:ring-primary-500
                    focus:border-primary-500 dark:bg-gray-700
                    dark:text-white disabled:opacity-50"
                >
                  <option value="">
                    {loadingLeagues ? 'Loading leagues...' : 'Select a league'}
                  </option>
                  {Array.isArray(leagues) && leagues.map((league) => (
                    <option key={league.id} value={league.id}>
                      {league.name}
                    </option>
                  ))}
                </select>
                {errors.league_id && (
                  <p className="mt-1 text-sm text-red-600
                    dark:text-red-400">
                    {errors.league_id}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700
                  dark:text-gray-300 mb-1">
                  Community Image
                </label>
                <div className="mt-1 flex items-center space-x-4">
                  {imagePreview && (
                    <div className="relative">
                      <img
                        src={imagePreview}
                        alt="Preview"
                        className="h-20 w-20 rounded-lg object-cover"
                      />
                      {formData.logo && (
                        <button
                          type="button"
                          onClick={removeImage}
                          className="absolute -top-2 -right-2 bg-red-500
                            text-white rounded-full p-1 hover:bg-red-600"
                        >
                          <FiX className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  )}
                  <label className="cursor-pointer inline-flex items-center
                    px-4 py-2 border border-gray-300 dark:border-gray-600
                    rounded-md shadow-sm text-sm font-medium text-gray-700
                    dark:text-gray-300 bg-white dark:bg-gray-700
                    hover:bg-gray-50 dark:hover:bg-gray-600
                    focus:outline-none focus:ring-2 focus:ring-offset-2
                    focus:ring-primary-500">
                    <FiUpload className="w-5 h-5 mr-2" />
                    {imagePreview ? 'Change Image' : 'Upload Image'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageChange}
                      className="sr-only"
                    />
                  </label>
                </div>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  PNG, JPG, GIF up to 5MB
                </p>
                {errors.logo && (
                  <p className="mt-1 text-sm text-red-600
                    dark:text-red-400">
                    {errors.logo}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700
                  dark:text-gray-300 mb-1">
                  Description *
                </label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300
                    dark:border-gray-600 rounded-md shadow-sm
                    focus:outline-none focus:ring-primary-500
                    focus:border-primary-500 dark:bg-gray-700
                    dark:text-white"
                  placeholder="Enter community description"
                />
                <p className="mt-1 text-sm text-gray-500
                  dark:text-gray-400">
                  {formData.description.length}/1000 characters
                </p>
                {errors.description && (
                  <p className="mt-1 text-sm text-red-600
                    dark:text-red-400">
                    {errors.description}
                  </p>
                )}
              </div>

              {/* Visibility Toggle */}
              <div>
                <VisibilityToggle
                  value={formData.is_private}
                  onChange={handleVisibilityChange}
                  disabled={loading}
                />
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={onCancel}
                  className="px-4 py-2 text-sm font-medium text-gray-700
                    dark:text-gray-300 bg-white dark:bg-gray-700 border
                    border-gray-300 dark:border-gray-600 rounded-md
                    hover:bg-gray-50 dark:hover:bg-gray-600
                    focus:outline-none focus:ring-2 focus:ring-offset-2
                    focus:ring-primary-500"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 text-sm font-medium text-white
                    bg-primary-600 border border-transparent rounded-md
                    hover:bg-primary-700 focus:outline-none focus:ring-2
                    focus:ring-offset-2 focus:ring-primary-500
                    disabled:opacity-50"
                >
                  {loading
                    ? 'Saving...'
                    : community
                    ? 'Update Community'
                    : 'Create Community'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CommunityForm;

