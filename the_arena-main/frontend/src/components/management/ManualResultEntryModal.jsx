import { useState, useEffect } from 'react';
import { FiX, FiAlertCircle } from '../shared/Icons';

/**
 * ManualResultEntryModal component
 * Form to manually enter game results when API fetch fails
 * Validates score inputs and updates game and fetch status
 */
const ManualResultEntryModal = ({ game, onSubmit, onCancel, loading = false }) => {
  const [formData, setFormData] = useState({
    home_score: '',
    away_score: '',
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (game) {
      setFormData({
        home_score: game.home_score !== null ? game.home_score : '',
        away_score: game.away_score !== null ? game.away_score : '',
      });
    }
  }, [game]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    // Only allow non-negative integers
    const numValue = value === '' ? '' : parseInt(value, 10);
    if (value !== '' && (isNaN(numValue) || numValue < 0)) {
      return;
    }

    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: null }));
    }
  };

  const validate = () => {
    const newErrors = {};

    if (formData.home_score === '') {
      newErrors.home_score = 'Home score is required';
    } else {
      const score = parseInt(formData.home_score, 10);
      if (isNaN(score) || score < 0) {
        newErrors.home_score = 'Score must be a non-negative number';
      }
    }

    if (formData.away_score === '') {
      newErrors.away_score = 'Away score is required';
    } else {
      const score = parseInt(formData.away_score, 10);
      if (isNaN(score) || score < 0) {
        newErrors.away_score = 'Score must be a non-negative number';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const calculateResult = () => {
    const homeScore = parseInt(formData.home_score, 10);
    const awayScore = parseInt(formData.away_score, 10);

    if (homeScore > awayScore) return '1';
    if (homeScore < awayScore) return '2';
    return 'X';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validate()) {
      return;
    }

    const result = calculateResult();

    try {
      await onSubmit({
        home_score: parseInt(formData.home_score, 10),
        away_score: parseInt(formData.away_score, 10),
        result,
      });
    } catch (error) {
      console.error('Form submission error:', error);
    }
  };

  if (!game) return null;

  const previewResult = formData.home_score !== '' && formData.away_score !== ''
    ? calculateResult()
    : null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
        <div
          className="fixed inset-0 transition-opacity bg-gray-500 bg-opacity-75 dark:bg-gray-900 dark:bg-opacity-75"
          onClick={onCancel}
        />

        <div className="inline-block align-bottom bg-white dark:bg-gray-800 rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
          <div className="bg-white dark:bg-gray-800 px-6 pt-6 pb-4">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                Manual Result Entry
              </h3>
              <button
                onClick={onCancel}
                className="text-gray-400 hover:text-gray-500 dark:hover:text-gray-300"
              >
                <FiX className="w-6 h-6" />
              </button>
            </div>

            {/* Game Info */}
            <div className="mb-6 p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
              <div className="text-center">
                <p className="text-lg font-semibold text-gray-900 dark:text-white">
                  {game.home_team} vs {game.away_team}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  {game.league?.name} • {game.venue}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                  {new Date(game.kickoff_time).toLocaleString()}
                </p>
              </div>
            </div>

            {/* Warning Message */}
            <div className="mb-6 p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg flex items-start space-x-3">
              <FiAlertCircle className="w-5 h-5 text-yellow-600 dark:text-yellow-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-yellow-800 dark:text-yellow-300">
                  Manual Entry
                </p>
                <p className="text-sm text-yellow-700 dark:text-yellow-400 mt-1">
                  This will mark the result as manually entered and update all
                  user predictions accordingly. Make sure the scores are correct.
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Score Inputs */}
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 text-center">
                    {game.home_team}
                  </label>
                  <input
                    type="number"
                    name="home_score"
                    value={formData.home_score}
                    onChange={handleChange}
                    min="0"
                    className="w-full px-4 py-3 text-center text-2xl font-bold border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:text-white"
                    placeholder="0"
                  />
                  {errors.home_score && (
                    <p className="mt-2 text-sm text-red-600 dark:text-red-400 text-center">
                      {errors.home_score}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 text-center">
                    {game.away_team}
                  </label>
                  <input
                    type="number"
                    name="away_score"
                    value={formData.away_score}
                    onChange={handleChange}
                    min="0"
                    className="w-full px-4 py-3 text-center text-2xl font-bold border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:text-white"
                    placeholder="0"
                  />
                  {errors.away_score && (
                    <p className="mt-2 text-sm text-red-600 dark:text-red-400 text-center">
                      {errors.away_score}
                    </p>
                  )}
                </div>
              </div>

              {/* Result Preview */}
              {previewResult && (
                <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                  <div className="text-center">
                    <p className="text-sm text-blue-700 dark:text-blue-400 mb-2">
                      Result Preview
                    </p>
                    <div className="flex items-center justify-center space-x-4">
                      <span className="text-3xl font-bold text-gray-900 dark:text-white">
                        {formData.home_score}
                      </span>
                      <span className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                        -
                      </span>
                      <span className="text-3xl font-bold text-gray-900 dark:text-white">
                        {formData.away_score}
                      </span>
                    </div>
                    <p className="text-sm text-blue-700 dark:text-blue-400 mt-2">
                      Outcome:{' '}
                      <span className="font-semibold">
                        {previewResult === '1'
                          ? 'Home Win'
                          : previewResult === 'X'
                          ? 'Draw'
                          : 'Away Win'}
                      </span>
                    </p>
                  </div>
                </div>
              )}
            </form>
          </div>

          {/* Actions */}
          <div className="bg-gray-50 dark:bg-gray-900 px-6 py-4 flex justify-end space-x-3">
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
              {loading ? 'Saving...' : 'Save Result'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ManualResultEntryModal;
