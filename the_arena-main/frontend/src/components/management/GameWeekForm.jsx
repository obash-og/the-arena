import { useState, useEffect } from 'react';
import { FiX } from '../shared/Icons';

/**
 * GameWeekForm component
 * Form for creating or editing game weeks
 */
const GameWeekForm = ({ gameWeek, onSubmit, onCancel }) => {
  const [formData, setFormData] = useState({
    week_number: '',
    season: '',
    start_date: '',
    end_date: '',
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (gameWeek) {
      setFormData({
        week_number: gameWeek.week_number || '',
        season: gameWeek.season || '',
        start_date: gameWeek.start_date || '',
        end_date: gameWeek.end_date || '',
      });
    } else {
      // Set default season to current season
      const now = new Date();
      const year = now.getFullYear();
      const month = now.getMonth();
      const season =
        month >= 7 ? `${year}-${year + 1}` : `${year - 1}-${year}`;
      setFormData((prev) => ({ ...prev, season }));
    }
  }, [gameWeek]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: null }));
    }
  };

  const validate = () => {
    const newErrors = {};

    if (!formData.week_number) {
      newErrors.week_number = 'Week number is required';
    } else if (formData.week_number < 1) {
      newErrors.week_number = 'Week number must be positive';
    }

    if (!formData.season) {
      newErrors.season = 'Season is required';
    } else if (!/^\d{4}-\d{4}$/.test(formData.season)) {
      newErrors.season = 'Season format must be YYYY-YYYY (e.g., 2024-2025)';
    }

    if (!formData.start_date) {
      newErrors.start_date = 'Start date is required';
    }

    if (!formData.end_date) {
      newErrors.end_date = 'End date is required';
    }

    if (
      formData.start_date &&
      formData.end_date &&
      formData.start_date > formData.end_date
    ) {
      newErrors.end_date = 'End date must be after start date';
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
        ...formData,
        week_number: parseInt(formData.week_number, 10),
      });
    } catch (error) {
      console.error('Form submission error:', error);
    } finally {
      setLoading(false);
    }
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
          transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
          <div className="bg-white dark:bg-gray-800 px-4 pt-5 pb-4
            sm:p-6 sm:pb-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium text-gray-900
                dark:text-white">
                {gameWeek ? 'Edit Game Week' : 'Create Game Week'}
              </h3>
              <button
                onClick={onCancel}
                className="text-gray-400 hover:text-gray-500
                  dark:hover:text-gray-300"
              >
                <FiX className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700
                    dark:text-gray-300 mb-1">
                    Week Number *
                  </label>
                  <input
                    type="number"
                    name="week_number"
                    value={formData.week_number}
                    onChange={handleChange}
                    min="1"
                    className="w-full px-3 py-2 border border-gray-300
                      dark:border-gray-600 rounded-md shadow-sm
                      focus:outline-none focus:ring-primary-500
                      focus:border-primary-500 dark:bg-gray-700
                      dark:text-white"
                    placeholder="1"
                  />
                  {errors.week_number && (
                    <p className="mt-1 text-sm text-red-600
                      dark:text-red-400">
                      {errors.week_number}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700
                    dark:text-gray-300 mb-1">
                    Season *
                  </label>
                  <input
                    type="text"
                    name="season"
                    value={formData.season}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300
                      dark:border-gray-600 rounded-md shadow-sm
                      focus:outline-none focus:ring-primary-500
                      focus:border-primary-500 dark:bg-gray-700
                      dark:text-white"
                    placeholder="2024-2025"
                  />
                  {errors.season && (
                    <p className="mt-1 text-sm text-red-600
                      dark:text-red-400">
                      {errors.season}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700
                    dark:text-gray-300 mb-1">
                    Start Date *
                  </label>
                  <input
                    type="date"
                    name="start_date"
                    value={formData.start_date}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300
                      dark:border-gray-600 rounded-md shadow-sm
                      focus:outline-none focus:ring-primary-500
                      focus:border-primary-500 dark:bg-gray-700
                      dark:text-white"
                  />
                  {errors.start_date && (
                    <p className="mt-1 text-sm text-red-600
                      dark:text-red-400">
                      {errors.start_date}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700
                    dark:text-gray-300 mb-1">
                    End Date *
                  </label>
                  <input
                    type="date"
                    name="end_date"
                    value={formData.end_date}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300
                      dark:border-gray-600 rounded-md shadow-sm
                      focus:outline-none focus:ring-primary-500
                      focus:border-primary-500 dark:bg-gray-700
                      dark:text-white"
                  />
                  {errors.end_date && (
                    <p className="mt-1 text-sm text-red-600
                      dark:text-red-400">
                      {errors.end_date}
                    </p>
                  )}
                </div>
              </div>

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
                  {loading
                    ? 'Saving...'
                    : gameWeek
                    ? 'Update Game Week'
                    : 'Create Game Week'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GameWeekForm;

