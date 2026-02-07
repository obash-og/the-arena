import { useState, useEffect } from 'react';
import Loader from '../shared/Loader';
import { getFeedbackHistory } from '../../services/apiHelpers';

const FeedbackHistory = () => {
  const [feedbackList, setFeedbackList] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchFeedbackHistory();
  }, []);

  const fetchFeedbackHistory = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const data = await getFeedbackHistory();
      setFeedbackList(data.results || data);
    } catch (err) {
      setError(err.message || 'Failed to load feedback history');
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      new: {
        label: 'New',
        className: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
      },
      in_review: {
        label: 'In Review',
        className: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300',
      },
      resolved: {
        label: 'Resolved',
        className: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
      },
      closed: {
        label: 'Closed',
        className: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
      },
    };

    const config = statusConfig[status] || statusConfig.new;

    return (
      <span className={`px-2 py-1 text-xs font-medium rounded-full ${config.className}`}>
        {config.label}
      </span>
    );
  };

  const getTypeBadge = (type) => {
    const typeConfig = {
      bug: { label: 'Bug Report', icon: '🐛' },
      feature: { label: 'Feature Request', icon: '✨' },
      general: { label: 'General Feedback', icon: '💬' },
      complaint: { label: 'Complaint', icon: '⚠️' },
    };

    const config = typeConfig[type] || typeConfig.general;

    return (
      <span className="text-sm text-gray-600 dark:text-gray-400">
        {config.icon} {config.label}
      </span>
    );
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-12">
        <Loader />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
        <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
      </div>
    );
  }

  if (feedbackList.length === 0) {
    return (
      <div className="text-center py-12">
        <svg
          className="mx-auto h-12 w-12 text-gray-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"
          />
        </svg>
        <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">
          No feedback submitted yet
        </h3>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Get started by submitting your first feedback.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {feedbackList.map((feedback) => (
        <div
          key={feedback.id}
          className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:shadow-md transition-shadow"
        >
          {/* Header */}
          <div className="flex items-start justify-between mb-3">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                {getTypeBadge(feedback.feedback_type)}
                {getStatusBadge(feedback.status)}
              </div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                {feedback.subject}
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                Submitted on {formatDate(feedback.created_at)}
              </p>
            </div>
          </div>

          {/* Message */}
          <div className="mb-3">
            <p className="text-gray-700 dark:text-gray-300 text-sm">
              {feedback.message.length > 200
                ? `${feedback.message.substring(0, 200)}...`
                : feedback.message}
            </p>
          </div>

          {/* Admin Response */}
          {feedback.admin_response && (
            <div className="mt-3 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
              <div className="flex items-start gap-2">
                <svg
                  className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                  />
                </svg>
                <div className="flex-1">
                  <p className="text-sm font-medium text-blue-900 dark:text-blue-200 mb-1">
                    Admin Response
                  </p>
                  <p className="text-sm text-blue-800 dark:text-blue-300">
                    {feedback.admin_response}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export default FeedbackHistory;
