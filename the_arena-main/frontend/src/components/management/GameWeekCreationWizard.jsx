import { useState, useEffect } from 'react';
import { FiX, FiChevronRight, FiChevronLeft } from '../shared/Icons';

/**
 * GameWeekCreationWizard component
 * Step-by-step wizard for creating game weeks with validation at each step
 */
const GameWeekCreationWizard = ({ gameWeek, onSubmit, onCancel }) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    week_number: '',
    season: '',
    start_date: '',
    end_date: '',
    prediction_deadline: '',
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const totalSteps = 3;

  useEffect(() => {
    if (gameWeek) {
      // Format prediction_deadline for datetime-local input
      let predictionDeadline = '';
      if (gameWeek.prediction_deadline) {
        const date = new Date(gameWeek.prediction_deadline);
        predictionDeadline = date.toISOString().slice(0, 16);
      }

      setFormData({
        week_number: gameWeek.week_number || '',
        season: gameWeek.season || '',
        start_date: gameWeek.start_date || '',
        end_date: gameWeek.end_date || '',
        prediction_deadline: predictionDeadline,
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

  const validateStep = (step) => {
    const newErrors = {};

    if (step === 1) {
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
    }

    if (step === 2) {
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

      if (formData.prediction_deadline) {
        const deadlineDate = new Date(formData.prediction_deadline);
        const startDate = new Date(formData.start_date);
        const endDate = new Date(formData.end_date + 'T23:59:59');

        if (formData.start_date && deadlineDate < startDate) {
          newErrors.prediction_deadline = 'Prediction deadline must be after start date';
        }

        if (formData.end_date && deadlineDate > endDate) {
          newErrors.prediction_deadline = 'Prediction deadline must be before end date';
        }
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep((prev) => Math.min(prev + 1, totalSteps));
    }
  };

  const handleBack = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 1));
  };

  const handleSubmit = async () => {
    if (!validateStep(currentStep)) {
      return;
    }

    setLoading(true);
    try {
      const submitData = {
        ...formData,
        week_number: parseInt(formData.week_number, 10),
      };

      // Convert prediction_deadline to ISO format if provided
      if (formData.prediction_deadline) {
        submitData.prediction_deadline = new Date(formData.prediction_deadline).toISOString();
      } else {
        // Remove the field if empty so backend can use default
        delete submitData.prediction_deadline;
      }

      await onSubmit(submitData);
    } catch (error) {
      console.error('Form submission error:', error);
    } finally {
      setLoading(false);
    }
  };

  const renderStepIndicator = () => (
    <div className="flex items-center justify-center mb-8">
      {[1, 2, 3].map((step) => (
        <div key={step} className="flex items-center">
          <div
            className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold ${
              step === currentStep
                ? 'bg-primary-600 text-white'
                : step < currentStep
                ? 'bg-green-500 text-white'
                : 'bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400'
            }`}
          >
            {step}
          </div>
          {step < totalSteps && (
            <div
              className={`w-16 h-1 mx-2 ${
                step < currentStep
                  ? 'bg-green-500'
                  : 'bg-gray-200 dark:bg-gray-700'
              }`}
            />
          )}
        </div>
      ))}
    </div>
  );

  const renderStep1 = () => (
    <div className="space-y-6">
      <div>
        <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
          Basic Information
        </h4>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Enter the week number and season for this game week
        </p>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Week Number *
        </label>
        <input
          type="number"
          name="week_number"
          value={formData.week_number}
          onChange={handleChange}
          min="1"
          className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white"
          placeholder="e.g., 1"
        />
        {errors.week_number && (
          <p className="mt-2 text-sm text-red-600 dark:text-red-400">
            {errors.week_number}
          </p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Season *
        </label>
        <input
          type="text"
          name="season"
          value={formData.season}
          onChange={handleChange}
          className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white"
          placeholder="e.g., 2024-2025"
        />
        {errors.season && (
          <p className="mt-2 text-sm text-red-600 dark:text-red-400">
            {errors.season}
          </p>
        )}
        <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
          Format: YYYY-YYYY (e.g., 2024-2025)
        </p>
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="space-y-6">
      <div>
        <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
          Date Range
        </h4>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Set the start and end dates for this game week
        </p>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Start Date *
        </label>
        <input
          type="date"
          name="start_date"
          value={formData.start_date}
          onChange={handleChange}
          className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white"
        />
        {errors.start_date && (
          <p className="mt-2 text-sm text-red-600 dark:text-red-400">
            {errors.start_date}
          </p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          End Date *
        </label>
        <input
          type="date"
          name="end_date"
          value={formData.end_date}
          onChange={handleChange}
          className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white"
        />
        {errors.end_date && (
          <p className="mt-2 text-sm text-red-600 dark:text-red-400">
            {errors.end_date}
          </p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Prediction Deadline (Optional)
        </label>
        <input
          type="datetime-local"
          name="prediction_deadline"
          value={formData.prediction_deadline}
          onChange={handleChange}
          className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white"
        />
        {errors.prediction_deadline && (
          <p className="mt-2 text-sm text-red-600 dark:text-red-400">
            {errors.prediction_deadline}
          </p>
        )}
        <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
          If not set, it will default to the kickoff time of the first game when published
        </p>
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="space-y-6">
      <div>
        <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
          Review & Confirm
        </h4>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Please review the information before creating the game week
        </p>
      </div>

      <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-6 space-y-4">
        <div className="flex justify-between items-center">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Week Number:
          </span>
          <span className="text-sm text-gray-900 dark:text-white font-semibold">
            {formData.week_number}
          </span>
        </div>

        <div className="flex justify-between items-center">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Season:
          </span>
          <span className="text-sm text-gray-900 dark:text-white font-semibold">
            {formData.season}
          </span>
        </div>

        <div className="flex justify-between items-center">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Start Date:
          </span>
          <span className="text-sm text-gray-900 dark:text-white font-semibold">
            {formData.start_date
              ? new Date(formData.start_date).toLocaleDateString()
              : '-'}
          </span>
        </div>

        <div className="flex justify-between items-center">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
            End Date:
          </span>
          <span className="text-sm text-gray-900 dark:text-white font-semibold">
            {formData.end_date
              ? new Date(formData.end_date).toLocaleDateString()
              : '-'}
          </span>
        </div>

        <div className="flex justify-between items-center">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Prediction Deadline:
          </span>
          <span className="text-sm text-gray-900 dark:text-white font-semibold">
            {formData.prediction_deadline
              ? new Date(formData.prediction_deadline).toLocaleString()
              : 'Auto (first game kickoff)'}
          </span>
        </div>
      </div>

      <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
        <p className="text-sm text-blue-800 dark:text-blue-300">
          After creating the game week, you'll need to add 15 games (3 per
          league) before you can publish it.
        </p>
      </div>
    </div>
  );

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
                {gameWeek ? 'Edit Game Week' : 'Create New Game Week'}
              </h3>
              <button
                onClick={onCancel}
                className="text-gray-400 hover:text-gray-500 dark:hover:text-gray-300"
              >
                <FiX className="w-6 h-6" />
              </button>
            </div>

            {renderStepIndicator()}

            <div className="min-h-[300px]">
              {currentStep === 1 && renderStep1()}
              {currentStep === 2 && renderStep2()}
              {currentStep === 3 && renderStep3()}
            </div>
          </div>

          <div className="bg-gray-50 dark:bg-gray-900 px-6 py-4 flex justify-between">
            <button
              type="button"
              onClick={currentStep === 1 ? onCancel : handleBack}
              className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-600 flex items-center"
            >
              <FiChevronLeft className="w-4 h-4 mr-1" />
              {currentStep === 1 ? 'Cancel' : 'Back'}
            </button>

            {currentStep < totalSteps ? (
              <button
                type="button"
                onClick={handleNext}
                className="px-4 py-2 text-sm font-medium text-white bg-primary-600 border border-transparent rounded-lg hover:bg-primary-700 flex items-center"
              >
                Next
                <FiChevronRight className="w-4 h-4 ml-1" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={loading}
                className="px-4 py-2 text-sm font-medium text-white bg-primary-600 border border-transparent rounded-lg hover:bg-primary-700 disabled:opacity-50"
              >
                {loading
                  ? 'Creating...'
                  : gameWeek
                  ? 'Update Game Week'
                  : 'Create Game Week'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default GameWeekCreationWizard;
