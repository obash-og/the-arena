import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import DashboardLayout from '../components/layout/DashboardLayout';
import ProfileSettings from '../components/profile/ProfileSettings';
import Button from '../components/shared/Button';
import Input from '../components/shared/Input';
import api from '../services/api';
import usePageTitle from '../hooks/usePageTitle';
import useOnboarding from '../hooks/useOnboarding';

const SettingsPage = () => {
  usePageTitle('Settings');
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const { status: onboardingStatus, fetchStatus, loading: onboardingLoading } = useOnboarding();
  
  const [activeTab, setActiveTab] = useState('profile');
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordErrors, setPasswordErrors] = useState({});
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [incompleteSteps, setIncompleteSteps] = useState([]);

  const tabs = [
    { id: 'profile', label: 'Profile', icon: 'user' },
    { id: 'appearance', label: 'Appearance', icon: 'palette' },
    { id: 'security', label: 'Security', icon: 'lock' },
    { id: 'privacy', label: 'Privacy', icon: 'shield' },
    { id: 'notifications', label: 'Notifications', icon: 'bell' },
  ];

  // Fetch onboarding status on mount to check incomplete steps
  useEffect(() => {
    const loadOnboardingStatus = async () => {
      const result = await fetchStatus();
      if (result.success && result.data) {
        // Determine which steps are incomplete
        const incomplete = getIncompleteSteps(result.data);
        setIncompleteSteps(incomplete);
      }
    };

    loadOnboardingStatus();
  }, []);

  // Helper function to determine incomplete steps
  const getIncompleteSteps = (statusData) => {
    const incomplete = [];
    const completed = statusData.completed_steps || [];
    const userData = statusData.user_data || {};

    // Check username (step 1)
    if (!completed.includes('username') || !userData.username || userData.username.includes('@')) {
      incomplete.push({ step: 1, label: 'Username', description: 'Choose your unique username' });
    }

    // Check profile picture (step 2)
    if (!completed.includes('profile_picture') || !userData.profile_picture) {
      incomplete.push({ step: 2, label: 'Profile Picture', description: 'Upload a profile picture' });
    }

    // Check full name (step 3)
    if (!completed.includes('full_name') || (!userData.first_name && !userData.last_name)) {
      incomplete.push({ step: 3, label: 'Full Name', description: 'Add your first and last name' });
    }

    // Check leagues (step 4)
    if (!completed.includes('leagues')) {
      incomplete.push({ step: 4, label: 'Favorite Leagues', description: 'Select your favorite leagues' });
    }

    // Check teams (step 5)
    if (!completed.includes('teams')) {
      incomplete.push({ step: 5, label: 'Favorite Teams', description: 'Choose your favorite teams' });
    }

    return incomplete;
  };

  // Handle complete profile setup button click
  const handleCompleteProfile = () => {
    // Redirect to onboarding page
    navigate('/onboarding');
  };

  const handleProfileSuccess = () => {
    // Show success message or navigate
    navigate('/profile');
  };

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswordData(prev => ({ ...prev, [name]: value }));
    if (passwordErrors[name]) {
      setPasswordErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validatePasswordForm = () => {
    const errors = {};
    
    if (!passwordData.currentPassword) {
      errors.currentPassword = 'Current password is required';
    }
    
    if (!passwordData.newPassword) {
      errors.newPassword = 'New password is required';
    } else if (passwordData.newPassword.length < 8) {
      errors.newPassword = 'Password must be at least 8 characters';
    }
    
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }
    
    setPasswordErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordSuccess('');
    
    if (!validatePasswordForm()) {
      return;
    }
    
    try {
      setPasswordLoading(true);
      
      await api.post('/users/change-password/', {
        old_password: passwordData.currentPassword,
        new_password: passwordData.newPassword,
      });
      
      setPasswordSuccess('Password changed successfully!');
      setPasswordData({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
    } catch (err) {
      if (err.details) {
        setPasswordErrors(err.details);
      } else {
        setPasswordErrors({ general: err.message || 'Failed to change password' });
      }
    } finally {
      setPasswordLoading(false);
    }
  };

  const getIcon = (iconName) => {
    const icons = {
      user: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
        </svg>
      ),
      palette: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
        </svg>
      ),
      lock: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
        </svg>
      ),
      shield: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
        </svg>
      ),
      bell: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>
      ),
    };
    return icons[iconName];
  };

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => navigate(-1)}
            className="mb-4 flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back
          </button>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Settings
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Manage your account settings and preferences
          </p>
        </div>

        <div className="flex flex-col md:flex-row gap-6">
          {/* Sidebar Navigation */}
          <div className="md:w-64 flex-shrink-0">
            <nav className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-2 md:sticky md:top-20">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  data-tab={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`
                    w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors
                    ${
                      activeTab === tab.id
                        ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300'
                        : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
                    }
                  `}
                >
                  {getIcon(tab.icon)}
                  <span className="font-medium">{tab.label}</span>
                </button>
              ))}
            </nav>
          </div>

          {/* Main Content */}
          <div className="flex-1">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              {/* Profile Tab */}
              {activeTab === 'profile' && (
                <div>
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">
                    Profile Settings
                  </h2>

                  {/* Complete Profile Setup Section */}
                  {incompleteSteps.length > 0 && (
                    <div className="mb-8 p-6 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                      <div className="flex items-start gap-4">
                        <div className="flex-shrink-0">
                          <svg 
                            className="w-6 h-6 text-blue-600 dark:text-blue-400" 
                            fill="none" 
                            stroke="currentColor" 
                            viewBox="0 0 24 24"
                          >
                            <path 
                              strokeLinecap="round" 
                              strokeLinejoin="round" 
                              strokeWidth={2} 
                              d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" 
                            />
                          </svg>
                        </div>
                        <div className="flex-1">
                          <h3 className="text-lg font-semibold text-blue-900 dark:text-blue-100 mb-2">
                            Complete Your Profile
                          </h3>
                          <p className="text-blue-800 dark:text-blue-200 mb-4">
                            You have {incompleteSteps.length} incomplete profile {incompleteSteps.length === 1 ? 'step' : 'steps'}. 
                            Complete your profile to get the most out of The Arena Hive.
                          </p>
                          
                          {/* List of incomplete steps */}
                          <ul className="space-y-2 mb-4">
                            {incompleteSteps.map((item) => (
                              <li key={item.step} className="flex items-center gap-2 text-blue-700 dark:text-blue-300">
                                <svg 
                                  className="w-4 h-4 flex-shrink-0" 
                                  fill="none" 
                                  stroke="currentColor" 
                                  viewBox="0 0 24 24"
                                >
                                  <path 
                                    strokeLinecap="round" 
                                    strokeLinejoin="round" 
                                    strokeWidth={2} 
                                    d="M9 5l7 7-7 7" 
                                  />
                                </svg>
                                <span className="font-medium">{item.label}:</span>
                                <span className="text-sm">{item.description}</span>
                              </li>
                            ))}
                          </ul>

                          <Button
                            onClick={handleCompleteProfile}
                            variant="primary"
                            disabled={onboardingLoading}
                          >
                            {onboardingLoading ? 'Loading...' : 'Complete Profile Setup'}
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Show success message if profile is complete */}
                  {incompleteSteps.length === 0 && !onboardingLoading && (
                    <div className="mb-8 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                      <div className="flex items-center gap-3">
                        <svg 
                          className="w-5 h-5 text-green-600 dark:text-green-400" 
                          fill="none" 
                          stroke="currentColor" 
                          viewBox="0 0 24 24"
                        >
                          <path 
                            strokeLinecap="round" 
                            strokeLinejoin="round" 
                            strokeWidth={2} 
                            d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" 
                          />
                        </svg>
                        <p className="text-green-800 dark:text-green-200 font-medium">
                          Your profile is complete!
                        </p>
                      </div>
                    </div>
                  )}

                  <ProfileSettings />
                </div>
              )}

              {/* Appearance Tab */}
              {activeTab === 'appearance' && (
                <div>
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">
                    Appearance
                  </h2>
                  
                  <div className="space-y-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-4">
                        Theme
                      </label>
                      <div className="flex gap-4">
                        <button
                          onClick={() => theme === 'dark' && toggleTheme()}
                          className={`
                            flex-1 p-4 rounded-lg border-2 transition-all
                            ${
                              theme === 'light'
                                ? 'border-primary-600 bg-primary-50 dark:bg-primary-900/30'
                                : 'border-gray-300 dark:border-gray-600 hover:border-gray-400'
                            }
                          `}
                        >
                          <div className="flex items-center justify-center gap-2">
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                            </svg>
                            <span className="font-medium">Light</span>
                          </div>
                        </button>
                        
                        <button
                          onClick={() => theme === 'light' && toggleTheme()}
                          className={`
                            flex-1 p-4 rounded-lg border-2 transition-all
                            ${
                              theme === 'dark'
                                ? 'border-primary-600 bg-primary-50 dark:bg-primary-900/30'
                                : 'border-gray-300 dark:border-gray-600 hover:border-gray-400'
                            }
                          `}
                        >
                          <div className="flex items-center justify-center gap-2">
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                            </svg>
                            <span className="font-medium">Dark</span>
                          </div>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Security Tab */}
              {activeTab === 'security' && (
                <div>
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">
                    Security Settings
                  </h2>
                  
                  <form onSubmit={handlePasswordSubmit} className="space-y-6">
                    {passwordSuccess && (
                      <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                        <p className="text-green-800 dark:text-green-200">{passwordSuccess}</p>
                      </div>
                    )}
                    
                    {passwordErrors.general && (
                      <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                        <p className="text-red-800 dark:text-red-200">{passwordErrors.general}</p>
                      </div>
                    )}
                    
                    <Input
                      label="Current Password"
                      type="password"
                      name="currentPassword"
                      value={passwordData.currentPassword}
                      onChange={handlePasswordChange}
                      error={passwordErrors.currentPassword}
                      placeholder="Enter your current password"
                    />
                    
                    <Input
                      label="New Password"
                      type="password"
                      name="newPassword"
                      value={passwordData.newPassword}
                      onChange={handlePasswordChange}
                      error={passwordErrors.newPassword}
                      placeholder="Enter new password"
                      helpText="Must be at least 8 characters"
                    />
                    
                    <Input
                      label="Confirm New Password"
                      type="password"
                      name="confirmPassword"
                      value={passwordData.confirmPassword}
                      onChange={handlePasswordChange}
                      error={passwordErrors.confirmPassword}
                      placeholder="Confirm new password"
                    />
                    
                    <div className="flex justify-end">
                      <Button type="submit" variant="primary" disabled={passwordLoading}>
                        {passwordLoading ? 'Updating...' : 'Change Password'}
                      </Button>
                    </div>
                  </form>
                </div>
              )}

              {/* Privacy Tab */}
              {activeTab === 'privacy' && (
                <div>
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">
                    Privacy Settings
                  </h2>
                  
                  <div className="space-y-6">
                    <div className="py-4">
                      <h3 className="font-medium text-gray-900 dark:text-white mb-2">
                        Email Privacy
                      </h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Your email address is always hidden from other users for your security and privacy.
                      </p>
                      <div className="mt-3 p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                        <div className="flex items-center gap-2">
                          <svg 
                            className="w-4 h-4 text-green-600 dark:text-green-400 flex-shrink-0" 
                            fill="none" 
                            stroke="currentColor" 
                            viewBox="0 0 24 24"
                          >
                            <path 
                              strokeLinecap="round" 
                              strokeLinejoin="round" 
                              strokeWidth={2} 
                              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" 
                            />
                          </svg>
                          <p className="text-sm text-green-800 dark:text-green-200">
                            Email privacy is enabled by default
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Notifications Tab */}
              {activeTab === 'notifications' && (
                <div>
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">
                    Notification Preferences
                  </h2>
                  
                  <div className="space-y-6">
                    {/* General Notifications */}
                    <div>
                      <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
                        General
                      </h3>
                      
                      <div className="space-y-4">
                        <div className="flex items-center justify-between py-4 border-b border-gray-200 dark:border-gray-700">
                          <div>
                            <h4 className="font-medium text-gray-900 dark:text-white">
                              Post Engagement
                            </h4>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              Get notified when someone likes or comments on your posts
                            </p>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input type="checkbox" defaultChecked className="sr-only peer" />
                            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 dark:peer-focus:ring-primary-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-primary-600"></div>
                          </label>
                        </div>
                        
                        <div className="flex items-center justify-between py-4 border-b border-gray-200 dark:border-gray-700">
                          <div>
                            <h4 className="font-medium text-gray-900 dark:text-white">
                              New Followers
                            </h4>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              Get notified when someone follows you
                            </p>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input type="checkbox" defaultChecked className="sr-only peer" />
                            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 dark:peer-focus:ring-primary-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-primary-600"></div>
                          </label>
                        </div>
                        
                        <div className="flex items-center justify-between py-4 border-b border-gray-200 dark:border-gray-700">
                          <div>
                            <h4 className="font-medium text-gray-900 dark:text-white">
                              Community Updates
                            </h4>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              Get notified about updates from communities you joined
                            </p>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input type="checkbox" defaultChecked className="sr-only peer" />
                            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 dark:peer-focus:ring-primary-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-primary-600"></div>
                          </label>
                        </div>
                      </div>
                    </div>

                    {/* Mini-League Notifications */}
                    <div className="pt-6">
                      <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
                        Mini-League Notifications
                      </h3>
                      
                      <div className="space-y-4">
                        <div className="flex items-center justify-between py-4 border-b border-gray-200 dark:border-gray-700">
                          <div>
                            <h4 className="font-medium text-gray-900 dark:text-white">
                              New Member Joins
                            </h4>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              Get notified when someone joins your mini-league
                            </p>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input 
                              type="checkbox" 
                              checked={user?.notify_mini_league_member_join ?? true}
                              onChange={(e) => {
                                // Update user preferences via API
                                api.patch('/users/me/', {
                                  notify_mini_league_member_join: e.target.checked
                                }).catch(err => console.error('Failed to update preference:', err));
                              }}
                              className="sr-only peer" 
                            />
                            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 dark:peer-focus:ring-primary-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-primary-600"></div>
                          </label>
                        </div>
                        
                        <div className="flex items-center justify-between py-4 border-b border-gray-200 dark:border-gray-700">
                          <div>
                            <h4 className="font-medium text-gray-900 dark:text-white">
                              Game Week Results
                            </h4>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              Get notified when game week results are available
                            </p>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input 
                              type="checkbox" 
                              checked={user?.notify_mini_league_results ?? true}
                              onChange={(e) => {
                                api.patch('/users/me/', {
                                  notify_mini_league_results: e.target.checked
                                }).catch(err => console.error('Failed to update preference:', err));
                              }}
                              className="sr-only peer" 
                            />
                            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 dark:peer-focus:ring-primary-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-primary-600"></div>
                          </label>
                        </div>
                        
                        <div className="flex items-center justify-between py-4 border-b border-gray-200 dark:border-gray-700">
                          <div>
                            <h4 className="font-medium text-gray-900 dark:text-white">
                              Rank Changes
                            </h4>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              Get notified when your rank changes significantly
                            </p>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input 
                              type="checkbox" 
                              checked={user?.notify_mini_league_rank_change ?? true}
                              onChange={(e) => {
                                api.patch('/users/me/', {
                                  notify_mini_league_rank_change: e.target.checked
                                }).catch(err => console.error('Failed to update preference:', err));
                              }}
                              className="sr-only peer" 
                            />
                            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 dark:peer-focus:ring-primary-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-primary-600"></div>
                          </label>
                        </div>
                        
                        <div className="flex items-center justify-between py-4">
                          <div>
                            <h4 className="font-medium text-gray-900 dark:text-white">
                              Admin Actions
                            </h4>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              Get notified about removals and league deletions
                            </p>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input 
                              type="checkbox" 
                              checked={user?.notify_mini_league_admin_actions ?? true}
                              onChange={(e) => {
                                api.patch('/users/me/', {
                                  notify_mini_league_admin_actions: e.target.checked
                                }).catch(err => console.error('Failed to update preference:', err));
                              }}
                              className="sr-only peer" 
                            />
                            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 dark:peer-focus:ring-primary-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-primary-600"></div>
                          </label>
                        </div>
                      </div>
                    </div>
                    
                    <div className="pt-4">
                      <p className="text-sm text-gray-500 dark:text-gray-400 italic">
                        Note: Notification preferences are saved automatically when toggled
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default SettingsPage;

