import { useState } from 'react';
import DashboardLayout from '../components/layout/DashboardLayout';
import FeedbackForm from '../components/feedback/FeedbackForm';
import FeedbackHistory from '../components/feedback/FeedbackHistory';
import usePageTitle from '../hooks/usePageTitle';
import { useAuth } from '../contexts/AuthContext';

const FeedbackPage = () => {
  usePageTitle('Feedback');
  const { isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState('submit');

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Feedback & Support
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            We value your feedback! Help us improve The Arena Hive by sharing your thoughts, reporting bugs, or suggesting new features.
          </p>
        </div>

        {/* Tabs */}
        <div className="mb-6 border-b border-gray-200 dark:border-gray-700">
          <nav className="flex gap-8">
            <button
              onClick={() => setActiveTab('submit')}
              className={`pb-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'submit'
                  ? 'border-primary-600 text-primary-600 dark:border-primary-400 dark:text-primary-400'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
              }`}
            >
              Submit Feedback
            </button>
            {isAuthenticated && (
              <button
                onClick={() => setActiveTab('history')}
                className={`pb-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === 'history'
                    ? 'border-primary-600 text-primary-600 dark:border-primary-400 dark:text-primary-400'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                }`}
              >
                My Feedback
              </button>
            )}
          </nav>
        </div>

        {/* Content */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6">
          {activeTab === 'submit' ? (
            <div>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                Submit New Feedback
              </h2>
              <FeedbackForm 
                onSubmitSuccess={() => {
                  if (isAuthenticated) {
                    setActiveTab('history');
                  }
                }} 
              />
            </div>
          ) : (
            <div>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                Your Feedback History
              </h2>
              <FeedbackHistory />
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default FeedbackPage;
