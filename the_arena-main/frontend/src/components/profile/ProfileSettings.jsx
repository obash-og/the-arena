import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import UsernameEditor from './UsernameEditor';
import EmailManagement from './EmailManagement';
import ProfilePictureUpload from './ProfilePictureUpload';
import Button from '../shared/Button';
import Input from '../shared/Input';
import api from '../../services/api';
import toast from '../../utils/toast';

/**
 * ProfileSettings Component
 * 
 * Organized profile settings with sections for Profile, Account, and Privacy.
 * Features:
 * - Username editing with validation and rate limiting
 * - Email display (only for self)
 * - Bio and profile picture editing
 * - Auto-save functionality
 * - Responsive layout
 */
const ProfileSettings = () => {
  const { user, updateUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [userData, setUserData] = useState(null);
  const [profilePicture, setProfilePicture] = useState(null);
  const [formData, setFormData] = useState({
    bio: '',
    first_name: '',
    last_name: '',
  });
  const [saving, setSaving] = useState({});
  const [errors, setErrors] = useState({});

  // Fetch user data with username change information
  useEffect(() => {
    const fetchUserData = async () => {
      try {
        setLoading(true);
        const response = await api.get('/users/me/');
        setUserData(response.data);
        setFormData({
          bio: response.data.bio || '',
          first_name: response.data.first_name || '',
          last_name: response.data.last_name || '',
        });
      } catch (err) {
        toast.error('Failed to load user data');
        console.error('Error fetching user data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchUserData();
  }, []);

  // Handle form field changes
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
    
    // Clear error for this field
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: '',
      }));
    }
  };

  // Handle profile picture change
  const handleProfilePictureChange = (file) => {
    setProfilePicture(file);
    // Auto-save profile picture
    saveProfilePicture(file);
  };

  // Save profile picture
  const saveProfilePicture = async (file) => {
    if (!file) return;

    try {
      setSaving(prev => ({ ...prev, profile_picture: true }));
      
      const formDataToSend = new FormData();
      formDataToSend.append('profile_picture', file);

      const response = await api.patch('/users/me/', formDataToSend, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      setUserData(response.data);
      updateUser(response.data);
      toast.success('Profile picture updated');
    } catch (err) {
      toast.error('Failed to update profile picture');
      console.error('Error updating profile picture:', err);
    } finally {
      setSaving(prev => ({ ...prev, profile_picture: false }));
    }
  };

  // Auto-save field on blur
  const handleBlur = async (fieldName) => {
    const value = formData[fieldName];
    const originalValue = userData?.[fieldName] || '';

    // Skip if value hasn't changed
    if (value === originalValue) {
      return;
    }

    // Validate field
    if (fieldName === 'bio' && value.length > 500) {
      setErrors(prev => ({
        ...prev,
        bio: 'Bio must be less than 500 characters',
      }));
      return;
    }

    try {
      setSaving(prev => ({ ...prev, [fieldName]: true }));
      
      const response = await api.patch('/users/me/', {
        [fieldName]: value,
      });

      setUserData(response.data);
      updateUser(response.data);
      toast.success('Changes saved');
    } catch (err) {
      if (err.details && err.details[fieldName]) {
        setErrors(prev => ({
          ...prev,
          [fieldName]: err.details[fieldName],
        }));
      } else {
        toast.error(`Failed to update ${fieldName}`);
      }
      console.error(`Error updating ${fieldName}:`, err);
    } finally {
      setSaving(prev => ({ ...prev, [fieldName]: false }));
    }
  };

  // Handle username update
  const handleUsernameUpdate = (updatedData) => {
    setUserData(updatedData);
    updateUser(updatedData);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8" role="main" aria-label="Profile settings">
      {/* Profile Section */}
      <section aria-labelledby="profile-section-heading">
        <div className="mb-6">
          <h3 id="profile-section-heading" className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
            Profile
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Manage your public profile information
          </p>
        </div>

        <div className="space-y-6">
          {/* Profile Picture */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
              Profile Picture
            </label>
            <ProfilePictureUpload
              currentPicture={userData?.profile_picture}
              onPictureChange={handleProfilePictureChange}
            />
            {saving.profile_picture && (
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 flex items-center gap-1">
                <svg className="animate-spin h-3 w-3" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Saving...
              </p>
            )}
          </div>

          {/* Username Editor */}
          <UsernameEditor
            currentUsername={userData?.username}
            canChange={userData?.can_change_username}
            nextChangeAvailable={userData?.next_username_change_available}
            usernameChangeCount={userData?.username_change_count}
            onUsernameUpdate={handleUsernameUpdate}
          />

          {/* First Name */}
          <div>
            <label 
              htmlFor="first_name" 
              className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
            >
              First Name
            </label>
            <div className="relative">
              <Input
                id="first_name"
                name="first_name"
                type="text"
                value={formData.first_name}
                onChange={handleChange}
                onBlur={() => handleBlur('first_name')}
                error={errors.first_name}
                placeholder="Enter your first name"
              />
              {saving.first_name && (
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                  <svg className="animate-spin h-4 w-4 text-gray-500" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                </div>
              )}
            </div>
          </div>

          {/* Last Name */}
          <div>
            <label 
              htmlFor="last_name" 
              className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
            >
              Last Name
            </label>
            <div className="relative">
              <Input
                id="last_name"
                name="last_name"
                type="text"
                value={formData.last_name}
                onChange={handleChange}
                onBlur={() => handleBlur('last_name')}
                error={errors.last_name}
                placeholder="Enter your last name"
              />
              {saving.last_name && (
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                  <svg className="animate-spin h-4 w-4 text-gray-500" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                </div>
              )}
            </div>
          </div>

          {/* Bio */}
          <div>
            <label 
              htmlFor="bio" 
              className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
            >
              Bio
            </label>
            <div className="relative">
              <textarea
                id="bio"
                name="bio"
                value={formData.bio}
                onChange={handleChange}
                onBlur={() => handleBlur('bio')}
                rows={4}
                maxLength={500}
                placeholder="Tell us about yourself..."
                aria-label="Biography"
                aria-describedby="bio-help"
                className={`
                  w-full px-4 py-2.5 rounded-lg border transition-colors duration-200
                  focus:outline-none focus:ring-2 focus:ring-offset-1
                  bg-white text-gray-900 dark:bg-gray-800 dark:text-white
                  placeholder-gray-400 dark:placeholder-gray-500
                  min-h-[44px] text-base
                  ${
                    errors.bio
                      ? 'border-error-light focus:border-error-light focus:ring-error-light dark:border-error-dark'
                      : 'border-gray-300 focus:border-primary-500 focus:ring-primary-500 dark:border-gray-600'
                  }
                `}
              />
              {saving.bio && (
                <div className="absolute right-3 top-3">
                  <svg className="animate-spin h-4 w-4 text-gray-500" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                </div>
              )}
            </div>
            <div className="flex justify-between mt-1">
              {errors.bio && (
                <p id="bio-error" className="text-sm text-error-light dark:text-error-dark" role="alert">
                  {errors.bio}
                </p>
              )}
              <p id="bio-help" className="text-xs text-gray-500 dark:text-gray-400 ml-auto" aria-label={`${formData.bio.length} of 500 characters used`}>
                {formData.bio.length}/500
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Divider */}
      <div className="border-t border-gray-200 dark:border-gray-700"></div>

      {/* Account Section */}
      <section aria-labelledby="account-section-heading">
        <div className="mb-6">
          <h3 id="account-section-heading" className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
            Account
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Manage your account credentials
          </p>
        </div>

        <div className="space-y-6">
          {/* Email Management */}
          <EmailManagement
            currentEmail={userData?.email}
          />

          {/* Password Change Link */}
          <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
            <div className="flex items-start justify-between">
              <div>
                <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-1">
                  Password
                </h4>
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  Change your password in the Security settings
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  // Scroll to security tab or navigate
                  const securityTab = document.querySelector('[data-tab="security"]');
                  if (securityTab) {
                    securityTab.click();
                  }
                }}
              >
                Change Password
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Divider */}
      <div className="border-t border-gray-200 dark:border-gray-700"></div>

      {/* Privacy Section */}
      <section aria-labelledby="privacy-section-heading">
        <div className="mb-6">
          <h3 id="privacy-section-heading" className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
            Privacy
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Control your privacy settings
          </p>
        </div>

        <div className="space-y-4">
          {/* Email Privacy Info */}
          <div className="bg-green-50 dark:bg-green-900/30 border-2 border-green-400 dark:border-green-600 rounded-lg p-4" role="status">
            <div className="flex items-start gap-3">
              <svg 
                className="h-6 w-6 text-green-700 dark:text-green-300 flex-shrink-0 mt-0.5" 
                fill="currentColor" 
                viewBox="0 0 20 20"
                aria-hidden="true"
              >
                <path 
                  fillRule="evenodd" 
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" 
                  clipRule="evenodd" 
                />
              </svg>
              <div>
                <h4 className="text-sm font-semibold text-green-900 dark:text-green-100 mb-1">
                  Email Privacy Enabled
                </h4>
                <p className="text-sm text-green-800 dark:text-green-200">
                  Your email address is always hidden from other users for your security and privacy.
                </p>
              </div>
            </div>
          </div>

          {/* Profile Visibility Info */}
          <div className="bg-blue-50 dark:bg-blue-900/30 border-2 border-blue-400 dark:border-blue-600 rounded-lg p-4" role="status">
            <div className="flex items-start gap-3">
              <svg 
                className="h-6 w-6 text-blue-700 dark:text-blue-300 flex-shrink-0 mt-0.5" 
                fill="currentColor" 
                viewBox="0 0 20 20"
                aria-hidden="true"
              >
                <path 
                  fillRule="evenodd" 
                  d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" 
                  clipRule="evenodd" 
                />
              </svg>
              <div>
                <h4 className="text-sm font-semibold text-blue-900 dark:text-blue-100 mb-1">
                  Public Profile
                </h4>
                <p className="text-sm text-blue-800 dark:text-blue-200">
                  Your username, profile picture, and bio are visible to all users on The Arena Hive.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Auto-save info */}
      <div className="text-center pt-4">
        <p className="text-xs text-gray-600 dark:text-gray-300 italic">
          Changes are saved automatically when you finish editing
        </p>
      </div>
    </div>
  );
};

export default ProfileSettings;
