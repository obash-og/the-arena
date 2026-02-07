import { useState, useEffect } from 'react';
import { FiX, FiCheck, FiAlertCircle } from '../shared/Icons';

/**
 * APIConfigurationForm component
 * Form to configure external API providers for match result fetching
 * Includes test connection functionality
 */
const APIConfigurationForm = ({ config, onSubmit, onCancel, onTestConnection }) => {
  const [formData, setFormData] = useState({
    provider: '',
    api_key: '',
    base_url: '',
    rate_limit_per_minute: 10,
    is_active: true,
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [testStatus, setTestStatus] = useState(null); // null, 'testing', 'success', 'error'
  const [testMessage, setTestMessage] = useState('');

  const providers = [
    { value: 'api_football', label: 'API-Football', defaultUrl: 'https://api-football-v1.p.rapidapi.com/v3' },
    { value: 'football_data', label: 'Football-Data.org', defaultUrl: 'https://api.football-data.org/v4' },
  ];

  useEffect(() => {
    if (config) {
      setFormData({
        provider: config.provider || '',
        api_key: config.api_key || '',
        base_url: config.base_url || '',
        rate_limit_per_minute: config.rate_limit_per_minute || 10,
        is_active: config.is_active !== undefined ? config.is_active : true,
      });
    }
  }, [config]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    const newValue = type === 'checkbox' ? checked : value;

    setFormData((prev) => ({ ...prev, [name]: newValue }));

    // Auto-fill base URL when provider changes
    if (name === 'provider') {
      const provider = providers.find((p) => p.value === value);
      if (provider && !formData.base_url) {
        setFormData((prev) => ({ ...prev, base_url: provider.defaultUrl }));
      }
    }

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: null }));
    }
    setTestStatus(null);
  };

  const validate = () => {
    const newErrors = {};

    if (!formData.provider) {
      newErrors.provider = 'Provider is required';
    }

    if (!formData.api_key?.trim()) {
      newErrors.api_key = 'API key is required';
    }

    if (!formData.base_url?.trim()) {
      newErrors.base_url = 'Base URL is required';
    } else {
      try {
        new URL(formData.base_url);
      } catch {
        newErrors.base_url = 'Invalid URL format';
      }
    }

    if (!formData.rate_limit_per_minute || formData.rate_limit_per_minute < 1) {
      newErrors.rate_limit_per_minute = 'Rate limit must be at least 1';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleTestConnection = async () => {
    if (!validate()) {
      return;
    }

    setTestStatus('testing');
    setTestMessage('');

    try {
      const result = await onTestConnection(formData);
      if (result.success) {
        setTestStatus('success');
        setTestMessage(result.message || 'Connection successful!');
      } else {
        setTestStatus('error');
        setTestMessage(result.message || 'Connection failed');
      }
    } catch (error) {
      setTestStatus('error');
      setTestMessage(error.message || 'Failed to test connection');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validate()) {
      return;
    }

    setLoading(true);
    try {
      await onSubmit(formData);
    } catch (error) {
      console.error('Form submission error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
        <div
          className="fixed inset-0 transition-opacity bg-gray-500 bg-opacity-75 dark:bg-gray-900 dark:bg-opacity-75"
          onClick={onCancel}
        />

        <div className="inline-block align-bottom bg-white dark:bg-gray-800 rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-2xl sm:w-full">
          <div className="bg-white dark:bg-gray-800 px-6 pt-6 pb-4">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                {config ? 'Edit API Configuration' : 'Add API Configuration'}
              </h3>
              <button
                onClick={onCancel}
                className="text-gray-400 hover:text-gray-500 dark:hover:text-gray-300"
              >
                <FiX className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Provider Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  API Provider *
                </label>
                <select
                  name="provider"
                  value={formData.provider}
                  onChange={handleChange}
                  disabled={!!config}
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <option value="">Select a provider</option>
                  {providers.map((provider) => (
                    <option key={provider.value} value={provider.value}>
                      {provider.label}
                    </option>
                  ))}
                </select>
                {errors.provider && (
                  <p className="mt-2 text-sm text-red-600 dark:text-red-400">
                    {errors.provider}
                  </p>
                )}
                {config && (
                  <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                    Provider cannot be changed after creation
                  </p>
                )}
              </div>

              {/* API Key */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  API Key *
                </label>
                <input
                  type="password"
                  name="api_key"
                  value={formData.api_key}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:text-white"
                  placeholder="Enter your API key"
                />
                {errors.api_key && (
                  <p className="mt-2 text-sm text-red-600 dark:text-red-400">
                    {errors.api_key}
                  </p>
                )}
                <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                  Your API key will be stored securely
                </p>
              </div>

              {/* Base URL */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Base URL *
                </label>
                <input
                  type="url"
                  name="base_url"
                  value={formData.base_url}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:text-white"
                  placeholder="https://api.example.com/v1"
                />
                {errors.base_url && (
                  <p className="mt-2 text-sm text-red-600 dark:text-red-400">
                    {errors.base_url}
                  </p>
                )}
              </div>

              {/* Rate Limit */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Rate Limit (requests per minute) *
                </label>
                <input
                  type="number"
                  name="rate_limit_per_minute"
                  value={formData.rate_limit_per_minute}
                  onChange={handleChange}
                  min="1"
                  max="100"
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:text-white"
                />
                {errors.rate_limit_per_minute && (
                  <p className="mt-2 text-sm text-red-600 dark:text-red-400">
                    {errors.rate_limit_per_minute}
                  </p>
                )}
                <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                  Maximum number of API requests allowed per minute
                </p>
              </div>

              {/* Active Status */}
              <div className="flex items-center">
                <input
                  type="checkbox"
                  name="is_active"
                  checked={formData.is_active}
                  onChange={handleChange}
                  className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                />
                <label className="ml-2 block text-sm text-gray-700 dark:text-gray-300">
                  Enable this API provider
                </label>
              </div>

              {/* Test Connection Status */}
              {testStatus && (
                <div
                  className={`p-4 rounded-lg flex items-start space-x-3 ${
                    testStatus === 'success'
                      ? 'bg-green-50 dark:bg-green-900/20'
                      : testStatus === 'error'
                      ? 'bg-red-50 dark:bg-red-900/20'
                      : 'bg-blue-50 dark:bg-blue-900/20'
                  }`}
                >
                  {testStatus === 'success' ? (
                    <FiCheck className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
                  ) : testStatus === 'error' ? (
                    <FiAlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                  ) : (
                    <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin flex-shrink-0 mt-0.5" />
                  )}
                  <div>
                    <p
                      className={`text-sm font-medium ${
                        testStatus === 'success'
                          ? 'text-green-800 dark:text-green-300'
                          : testStatus === 'error'
                          ? 'text-red-800 dark:text-red-300'
                          : 'text-blue-800 dark:text-blue-300'
                      }`}
                    >
                      {testStatus === 'testing'
                        ? 'Testing connection...'
                        : testStatus === 'success'
                        ? 'Connection successful'
                        : 'Connection failed'}
                    </p>
                    {testMessage && (
                      <p
                        className={`text-sm mt-1 ${
                          testStatus === 'success'
                            ? 'text-green-700 dark:text-green-400'
                            : testStatus === 'error'
                            ? 'text-red-700 dark:text-red-400'
                            : 'text-blue-700 dark:text-blue-400'
                        }`}
                      >
                        {testMessage}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </form>
          </div>

          {/* Actions */}
          <div className="bg-gray-50 dark:bg-gray-900 px-6 py-4 flex justify-between">
            <button
              type="button"
              onClick={handleTestConnection}
              disabled={testStatus === 'testing'}
              className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-600 disabled:opacity-50"
            >
              {testStatus === 'testing' ? 'Testing...' : 'Test Connection'}
            </button>
            <div className="flex space-x-3">
              <button
                type="button"
                onClick={onCancel}
                className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                onClick={handleSubmit}
                disabled={loading}
                className="px-4 py-2 text-sm font-medium text-white bg-primary-600 border border-transparent rounded-lg hover:bg-primary-700 disabled:opacity-50"
              >
                {loading ? 'Saving...' : config ? 'Update Configuration' : 'Add Configuration'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default APIConfigurationForm;
