import { useState, useEffect } from 'react';
import { api } from '../../services/api';

const PlatformAnnouncements = () => {
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  const fetchAnnouncements = async () => {
    try {
      // This endpoint would need to be implemented in the backend
      const response = await api.get('/announcements/');
      setAnnouncements(response.data.results || response.data);
    } catch (error) {
      console.error('Failed to fetch announcements:', error);
      // Set default announcements on error
      setAnnouncements([
        {
          id: 1,
          title: 'Welcome to The Arena Hive!',
          message: 'Start making predictions and earn badges.',
          created_at: new Date().toISOString(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now - date) / (1000 * 60 * 60));

    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${diffInHours}h ago`;
    if (diffInHours < 48) return 'Yesterday';
    return date.toLocaleDateString();
  };

  return (
    <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-800">
        <h3 className="font-semibold text-gray-900 dark:text-white">Platform Announcements</h3>
      </div>

      <div className="p-4">
        {loading ? (
          <div className="text-center text-sm text-gray-500 dark:text-gray-400">
            Loading...
          </div>
        ) : announcements.length === 0 ? (
          <div className="text-center text-sm text-gray-500 dark:text-gray-400">
            No announcements
          </div>
        ) : (
          <div className="space-y-3">
            {announcements.slice(0, 3).map((announcement) => (
              <div
                key={announcement.id}
                className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800"
              >
                <div className="flex items-start gap-2">
                  <svg className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z" />
                  </svg>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-1">
                      {announcement.title}
                    </h4>
                    <p className="text-xs text-gray-700 dark:text-gray-300 mb-1">
                      {announcement.message}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {formatDate(announcement.created_at)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default PlatformAnnouncements;
