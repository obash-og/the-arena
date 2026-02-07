import { useState, useEffect } from 'react';
import { FiX } from '../shared/Icons';

/**
 * GameForm component
 * Form for adding games to game weeks
 */
const GameForm = ({ gameWeek, leagues, onSubmit, onCancel }) => {
  const [formData, setFormData] = useState({
    game_week: gameWeek?.id || '',
    league_id: '',
    home_team: '',
    away_team: '',
    kickoff_time: '',
    venue: '',
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (gameWeek) {
      setFormData((prev) => ({ ...prev, game_week: gameWeek.id }));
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

    if (!formData.league_id) {
      newErrors.league_id = 'League is required';
    }

    if (!formData.home_team.trim()) {
      newErrors.home_team = 'Home team is required';
    }

    if (!formData.away_team.trim()) {
      newErrors.away_team = 'Away team is required';
    }

    if (!formData.kickoff_time) {
      newErrors.kickoff_time = 'Kickoff time is required';
    }

    if (!formData.venue.trim()) {
      newErrors.venue = 'Venue is required';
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
      await onSubmit(formData);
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
                Add Game to Week {gameWeek?.week_number}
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
              <div>
                <label className="block text-sm font-medium text-gray-700
                  dark:text-gray-300 mb-1">
                  League *
                </label>
                <select
                  name="league_id"
                  value={formData.league_id}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300
                    dark:border-gray-600 rounded-md shadow-sm
                    focus:outline-none focus:ring-primary-500
                    focus:border-primary-500 dark:bg-gray-700
                    dark:text-white"
                >
                  <option value="">Select a league</option>
                  {leagues.map((league) => (
                    <option key={league.id} value={league.id}>
                      {league.name}
                    </option>
                  ))}
                </select>
                {errors.league_id && (
                  <p className="mt-1 text-sm text-red-600
                    dark:text-red-400">
                    {errors.league_id}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700
                    dark:text-gray-300 mb-1">
                    Home Team *
                  </label>
                  <input
                    type="text"
                    name="home_team"
                    value={formData.home_team}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300
                      dark:border-gray-600 rounded-md shadow-sm
                      focus:outline-none focus:ring-primary-500
                      focus:border-primary-500 dark:bg-gray-700
                      dark:text-white"
                    placeholder="Team name"
                  />
                  {errors.home_team && (
                    <p className="mt-1 text-sm text-red-600
                      dark:text-red-400">
                      {errors.home_team}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700
                    dark:text-gray-300 mb-1">
                    Away Team *
                  </label>
                  <input
                    type="text"
                    name="away_team"
                    value={formData.away_team}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300
                      dark:border-gray-600 rounded-md shadow-sm
                      focus:outline-none focus:ring-primary-500
                      focus:border-primary-500 dark:bg-gray-700
                      dark:text-white"
                    placeholder="Team name"
                  />
                  {errors.away_team && (
                    <p className="mt-1 text-sm text-red-600
                      dark:text-red-400">
                      {errors.away_team}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700
                  dark:text-gray-300 mb-1">
                  Kickoff Time *
                </label>
                <input
                  type="datetime-local"
                  name="kickoff_time"
                  value={formData.kickoff_time}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300
                    dark:border-gray-600 rounded-md shadow-sm
                    focus:outline-none focus:ring-primary-500
                    focus:border-primary-500 dark:bg-gray-700
                    dark:text-white"
                />
                {errors.kickoff_time && (
                  <p className="mt-1 text-sm text-red-600
                    dark:text-red-400">
                    {errors.kickoff_time}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700
                  dark:text-gray-300 mb-1">
                  Venue *
                </label>
                <input
                  type="text"
                  name="venue"
                  value={formData.venue}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300
                    dark:border-gray-600 rounded-md shadow-sm
                    focus:outline-none focus:ring-primary-500
                    focus:border-primary-500 dark:bg-gray-700
                    dark:text-white"
                  placeholder="Stadium name"
                />
                {errors.venue && (
                  <p className="mt-1 text-sm text-red-600
                    dark:text-red-400">
                    {errors.venue}
                  </p>
                )}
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
                  {loading ? 'Adding...' : 'Add Game'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GameForm;

