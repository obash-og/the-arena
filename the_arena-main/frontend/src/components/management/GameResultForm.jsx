import { useState } from 'react';
import { FiX } from '../shared/Icons';

/**
 * GameResultForm component
 * Form for updating game results
 */
const GameResultForm = ({ game, onSubmit, onCancel }) => {
  const [formData, setFormData] = useState({
    home_score: game?.home_score ?? '',
    away_score: game?.away_score ?? '',
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: null }));
    }
  };

  const validate = () => {
    const newErrors = {};

    if (formData.home_score === '') {
      newErrors.home_score = 'Home score is required';
    } else if (parseInt(formData.home_score, 10) < 0) {
      newErrors.home_score = 'Score cannot be negative';
    }

    if (formData.away_score === '') {
      newErrors.away_score = 'Away score is required';
    } else if (parseInt(formData.away_score, 10) < 0) {
      newErrors.away_score = 'Score cannot be negative';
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
      await onSubmit({
        home_score: parseInt(formData.home_score, 10),
        away_score: parseInt(formData.away_score, 10),
      });
    } catch (error) {
      console.error('Form submission error:', error);
    } finally {
      setLoading(false);
    }
  };

  const getResult = () => {
    if (formData.home_score === '' || formData.away_score === '') {
      return null;
    }
    const home = parseInt(formData.home_score, 10);
    const away = parseInt(formData.away_score, 10);
    if (home > away) return '1 (Home Win)';
    if (away > home) return '2 (Away Win)';
    return 'X (Draw)';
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
          transition-all sm:my-8 sm:align-middle sm:max-w-md sm:w-full">
          <div className="bg-white dark:bg-gray-800 px-4 pt-5 pb-4
            sm:p-6 sm:pb-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium text-gray-900
                dark:text-white">
                Update Result
              </h3>
              <button
                onClick={onCancel}
                className="text-gray-400 hover:text-gray-500
                  dark:hover:text-gray-300"
              >
                <FiX className="w-6 h-6" />
              </button>
            </div>

            <div className="mb-4 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <p className="text-sm text-gray-700 dark:text-gray-300">
                <span className="font-medium">{game.home_team}</span>
                {' vs '}
                <span className="font-medium">{game.away_team}</span>
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                {game.league?.name} •{' '}
                {new Date(game.kickoff_time).toLocaleString()}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700
                    dark:text-gray-300 mb-1">
                    {game.home_team} Score *
                  </label>
                  <input
                    type="number"
                    name="home_score"
                    value={formData.home_score}
                    onChange={handleChange}
                    min="0"
                    className="w-full px-3 py-2 border border-gray-300
                      dark:border-gray-600 rounded-md shadow-sm
                      focus:outline-none focus:ring-primary-500
                      focus:border-primary-500 dark:bg-gray-700
                      dark:text-white text-center text-2xl font-bold"
                    placeholder="0"
                  />
                  {errors.home_score && (
                    <p className="mt-1 text-sm text-red-600
                      dark:text-red-400">
                      {errors.home_score}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700
                    dark:text-gray-300 mb-1">
                    {game.away_team} Score *
                  </label>
                  <input
                    type="number"
                    name="away_score"
                    value={formData.away_score}
                    onChange={handleChange}
                    min="0"
                    className="w-full px-3 py-2 border border-gray-300
                      dark:border-gray-600 rounded-md shadow-sm
                      focus:outline-none focus:ring-primary-500
                      focus:border-primary-500 dark:bg-gray-700
                      dark:text-white text-center text-2xl font-bold"
                    placeholder="0"
                  />
                  {errors.away_score && (
                    <p className="mt-1 text-sm text-red-600
                      dark:text-red-400">
                      {errors.away_score}
                    </p>
                  )}
                </div>
              </div>

              {getResult() && (
                <div className="p-3 bg-primary-50 dark:bg-primary-900
                  rounded-lg">
                  <p className="text-sm text-primary-900 dark:text-primary-100">
                    <span className="font-medium">Result:</span>{' '}
                    {getResult()}
                  </p>
                </div>
              )}

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={onCancel}
                  className="px-4 py-2 text-sm font-medium text-gray-700
                    dark:text-gray-300 bg-white dark:bg-gray-700 border
                    border-gray-300 dark:border-gray-600 rounded-md
                    hover:bg-gray-50 dark:hover:bg-gray-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 text-sm font-medium text-white
                    bg-primary-600 border border-transparent rounded-md
                    hover:bg-primary-700 disabled:opacity-50"
                >
                  {loading ? 'Updating...' : 'Update Result'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GameResultForm;

