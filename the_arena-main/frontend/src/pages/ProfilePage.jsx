import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import DashboardLayout from '../components/layout/DashboardLayout';
import ProfileHeader from '../components/profile/ProfileHeader';
import ProfileTabs from '../components/profile/ProfileTabs';
import ProfileMiniLeagues from '../components/profile/ProfileMiniLeagues';
import PostCard from '../components/posts/PostCard';
import SeasonalAchievementsList from '../components/stats/SeasonalAchievementsList';
import Loader from '../components/shared/Loader';
import api from '../services/api';
import usePageTitle from '../hooks/usePageTitle';

const ProfilePage = () => {
  usePageTitle('Profile');
  const { userId } = useParams();
  const { user: currentUser } = useAuth();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('posts');
  const [tabContent, setTabContent] = useState([]);
  const [tabLoading, setTabLoading] = useState(false);
  const [achievementCount, setAchievementCount] = useState(0);

  // Determine if viewing own profile
  const isOwnProfile = !userId || userId === currentUser?.id?.toString();
  const profileUserId = isOwnProfile ? currentUser?.id : userId;

  // Fetch user profile
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true);
        setError(null);

        if (isOwnProfile) {
          // Fetch own profile to get computed fields like follower_count, posts_count, etc.
          const response = await api.get('/users/profile/');
          setUser(response.data);
        } else {
          // Fetch other user's profile
          const response = await api.get(`/users/${profileUserId}/`);
          setUser(response.data);
        }

        // Fetch achievement count
        try {
          const achievementsResponse = await api.get(`/gamification/achievements/?user_id=${profileUserId}`);
          const achievements = achievementsResponse.data.results || achievementsResponse.data || [];
          setAchievementCount(achievements.length);
        } catch (err) {
          console.error('Failed to load achievements count:', err);
          setAchievementCount(0);
        }
      } catch (err) {
        setError(err.message || 'Failed to load profile');
      } finally {
        setLoading(false);
      }
    };

    if (profileUserId) {
      fetchProfile();
    }
  }, [profileUserId, isOwnProfile]);

  // Fetch tab content
  useEffect(() => {
    const fetchTabContent = async () => {
      if (!profileUserId) return;

      try {
        setTabLoading(true);
        let response;

        switch (activeTab) {
          case 'posts':
            response = await api.get(`/posts/?author=${profileUserId}`);
            setTabContent(response.data.results || response.data);
            break;

          case 'predictions':
            // Use the user stats endpoint which provides predictions for any user
            response = await api.get(`/gamification/users/stats/${profileUserId}/`);
            setTabContent(response.data.recent_predictions || []);
            break;

          case 'saved':
            if (isOwnProfile) {
              response = await api.get('/posts/saved/');
              setTabContent(response.data.results || response.data);
            } else {
              setTabContent([]);
            }
            break;

          case 'achievements':
            // Achievements are handled separately, no need to fetch here
            setTabContent([]);
            break;

          case 'mini-leagues':
            // Mini-leagues are handled separately, no need to fetch here
            setTabContent([]);
            break;

          default:
            setTabContent([]);
        }
      } catch (err) {
        console.error('Failed to load tab content:', err);
        setTabContent([]);
      } finally {
        setTabLoading(false);
      }
    };

    fetchTabContent();
  }, [activeTab, profileUserId, isOwnProfile]);



  // Filter tabs for non-own profiles
  const tabs = isOwnProfile
    ? [
        { id: 'posts', label: 'Posts' },
        { id: 'predictions', label: 'Predictions' },
        { id: 'achievements', label: 'Achievements' },
        { id: 'mini-leagues', label: 'Mini-Leagues' },
        { id: 'saved', label: 'Saved' },
      ]
    : [
        { id: 'posts', label: 'Posts' },
        { id: 'predictions', label: 'Predictions' },
        { id: 'achievements', label: 'Achievements' },
        { id: 'mini-leagues', label: 'Mini-Leagues' },
      ];

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <Loader />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 dark:text-red-400 mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="text-blue-600 dark:text-blue-400 hover:underline"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto">
        {/* Profile Header */}
        <ProfileHeader
          user={user}
          isOwnProfile={isOwnProfile}
          achievementCount={achievementCount}
        />

        {/* Profile Tabs */}
        <ProfileTabs
          activeTab={activeTab}
          onTabChange={setActiveTab}
          tabs={tabs}
        />

        {/* Tab Content */}
        <div className="space-y-4">
          {activeTab === 'achievements' ? (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
              <SeasonalAchievementsList userId={profileUserId} />
            </div>
          ) : activeTab === 'mini-leagues' ? (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Mini-Leagues
              </h3>
              <ProfileMiniLeagues userId={profileUserId} />
            </div>
          ) : tabLoading ? (
            <div className="flex justify-center py-8">
              <Loader />
            </div>
          ) : tabContent.length === 0 ? (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-8 text-center">
              <p className="text-gray-600 dark:text-gray-400">
                {activeTab === 'posts' && 'No posts yet'}
                {activeTab === 'predictions' && 'No predictions yet'}
                {activeTab === 'mini-leagues' && 'No mini-leagues yet'}
                {activeTab === 'saved' && 'No saved posts yet'}
              </p>
            </div>
          ) : (
            <>
              {activeTab === 'posts' &&
                tabContent.map((post) => (
                  <PostCard key={post.id} post={post} />
                ))}

              {activeTab === 'predictions' && (
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                    Prediction History
                  </h3>
                  <div className="space-y-3">
                    {tabContent.map((prediction) => (
                      <div
                        key={prediction.id}
                        className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded"
                      >
                        <div className="flex-1">
                          <p className="text-sm font-medium text-gray-900 dark:text-white">
                            {prediction.game?.home_team} vs {prediction.game?.away_team}
                          </p>
                          <p className="text-xs text-gray-600 dark:text-gray-400">
                            Predicted: {prediction.predicted_result}
                          </p>
                        </div>
                        {prediction.is_correct !== null && (
                          <div
                            className={`px-3 py-1 rounded text-sm font-medium ${
                              prediction.is_correct
                                ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                                : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                            }`}
                          >
                            {prediction.is_correct ? '✓ Correct' : '✗ Wrong'}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'saved' &&
                tabContent.map((post) => (
                  <PostCard key={post.id} post={post} />
                ))}
            </>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default ProfilePage;
