import { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import Button from '../shared/Button';
import Input from '../shared/Input';
import ProfilePictureUpload from './ProfilePictureUpload';
import api from '../../services/api';

const ProfileEditForm = ({ user, onSuccess, onCancel }) => {
  const { updateUser } = useAuth();
  const [formData, setFormData] = useState({
    username: user?.username || '',
    email: user?.email || '',
    bio: user?.bio || '',
  });
  const [profilePicture, setProfilePicture] = useState(null);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [generalError, setGeneralError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    // Clear error for this field
    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: '',
      }));
    }
  };

  const handleProfilePictureChange = (file) => {
    setProfilePicture(file);
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Invalid email format';
    }

    if (formData.bio.length > 500) {
      newErrors.bio = 'Bio must be less than 500 characters';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setGeneralError('');

    if (!validateForm()) {
      return;
    }

    try {
      setLoading(true);

      // Create FormData for multipart/form-data
      const submitData = new FormData();
      // Don't send username - it's auto-generated on backend
      submitData.append('email', formData.email);
      submitData.append('bio', formData.bio);

      if (profilePicture) {
        submitData.append('profile_picture', profilePicture);
      }

      const response = await api.put('/users/profile/', submitData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      // Update auth context with new user data
      updateUser(response.data);

      // Call success callback
      if (onSuccess) {
        onSuccess(response.data);
      }
    } catch (err) {
      if (err.details) {
        // Handle field-specific errors
        setErrors(err.details);
      } else {
        setGeneralError(err.message || 'Failed to update profile');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {generalError && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
          <p className="text-red-600 dark:text-red-400 text-sm">{generalError}</p>
        </div>
      )}

      {/* Profile Picture Upload */}
      <ProfilePictureUpload
        currentPicture={user?.profile_picture}
        onPictureChange={handleProfilePictureChange}
      />

      {/* Username (Read-only, auto-generated) */}
      <div>
        <label
          htmlFor="username"
          className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
        >
          Username (Auto-generated)
        </label>
        <Input
          id="username"
          name="username"
          type="text"
          value={formData.username}
          disabled
          placeholder="Auto-generated from email"
        />
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
          Username is automatically generated from your email and cannot be changed.
        </p>
      </div>

      {/* Email */}
      <div>
        <label
          htmlFor="email"
          className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
        >
          Email
        </label>
        <Input
          id="email"
          name="email"
          type="email"
          value={formData.email}
          onChange={handleChange}
          error={errors.email}
          placeholder="Enter your email"
        />
      </div>

      {/* Bio */}
      <div>
        <label
          htmlFor="bio"
          className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
        >
          Bio
        </label>
        <textarea
          id="bio"
          name="bio"
          value={formData.bio}
          onChange={handleChange}
          rows={4}
          maxLength={500}
          placeholder="Tell us about yourself..."
          className={`
            w-full px-4 py-2 rounded-lg border
            bg-white dark:bg-gray-700
            text-gray-900 dark:text-white
            placeholder-gray-400 dark:placeholder-gray-500
            focus:outline-none focus:ring-2 focus:ring-blue-500
            ${
              errors.bio
                ? 'border-red-500 dark:border-red-500'
                : 'border-gray-300 dark:border-gray-600'
            }
          `}
        />
        <div className="flex justify-between mt-1">
          {errors.bio && (
            <p className="text-red-600 dark:text-red-400 text-sm">{errors.bio}</p>
          )}
          <p className="text-gray-500 dark:text-gray-400 text-sm ml-auto">
            {formData.bio.length}/500
          </p>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-3 justify-end">
        <Button type="button" variant="secondary" onClick={onCancel} disabled={loading}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" disabled={loading}>
          {loading ? 'Saving...' : 'Save Changes'}
        </Button>
      </div>
    </form>
  );
};

export default ProfileEditForm;
