import { useState } from 'react';
import Modal from '../shared/Modal';
import Button from '../shared/Button';

const VisibilityToggle = ({ value, onChange, disabled = false }) => {
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [pendingValue, setPendingValue] = useState(null);

  const handleChange = (newValue) => {
    // If changing from public to private, show confirmation
    if (value === false && newValue === true) {
      setPendingValue(newValue);
      setShowConfirmation(true);
    } else {
      onChange(newValue);
    }
  };

  const handleConfirm = () => {
    onChange(pendingValue);
    setShowConfirmation(false);
    setPendingValue(null);
  };

  const handleCancel = () => {
    setShowConfirmation(false);
    setPendingValue(null);
  };

  return (
    <>
      <div className="space-y-3">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
          Community Visibility
        </label>
        
        <div className="space-y-2">
          {/* Public Option */}
          <button
            type="button"
            onClick={() => handleChange(false)}
            disabled={disabled}
            className={`w-full flex items-start gap-3 p-4 rounded-lg border-2 transition-all ${
              value === false
                ? 'border-primary-600 bg-primary-50 dark:bg-primary-900/20 dark:border-primary-400'
                : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
            } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
          >
            <div className="flex-shrink-0 mt-0.5">
              <svg
                className={`w-6 h-6 ${
                  value === false
                    ? 'text-primary-600 dark:text-primary-400'
                    : 'text-gray-400 dark:text-gray-500'
                }`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <div className="flex-1 text-left">
              <div className="flex items-center gap-2">
                <span className="font-medium text-gray-900 dark:text-white">
                  Public
                </span>
                {value === false && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-primary-100 text-primary-800 dark:bg-primary-900/40 dark:text-primary-300">
                    Selected
                  </span>
                )}
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                Anyone can discover and join this community. It will appear in search results and recommendations.
              </p>
            </div>
          </button>

          {/* Private Option */}
          <button
            type="button"
            onClick={() => handleChange(true)}
            disabled={disabled}
            className={`w-full flex items-start gap-3 p-4 rounded-lg border-2 transition-all ${
              value === true
                ? 'border-primary-600 bg-primary-50 dark:bg-primary-900/20 dark:border-primary-400'
                : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
            } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
          >
            <div className="flex-shrink-0 mt-0.5">
              <svg
                className={`w-6 h-6 ${
                  value === true
                    ? 'text-primary-600 dark:text-primary-400'
                    : 'text-gray-400 dark:text-gray-500'
                }`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                />
              </svg>
            </div>
            <div className="flex-1 text-left">
              <div className="flex items-center gap-2">
                <span className="font-medium text-gray-900 dark:text-white">
                  Private
                </span>
                {value === true && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-primary-100 text-primary-800 dark:bg-primary-900/40 dark:text-primary-300">
                    Selected
                  </span>
                )}
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                Users must request to join and be approved. The community won't appear in public search results.
              </p>
            </div>
          </button>
        </div>
      </div>

      {/* Confirmation Modal */}
      <Modal
        isOpen={showConfirmation}
        onClose={handleCancel}
        title="Change to Private Community?"
        size="sm"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800">
            <svg
              className="w-6 h-6 text-yellow-600 dark:text-yellow-500 flex-shrink-0 mt-0.5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
            <div className="flex-1">
              <h4 className="text-sm font-medium text-yellow-800 dark:text-yellow-300">
                Impact on Discoverability
              </h4>
              <p className="text-sm text-yellow-700 dark:text-yellow-400 mt-1">
                Making this community private will remove it from public search results and recommendations. Only members will be able to see it.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
            <svg
              className="w-6 h-6 text-blue-600 dark:text-blue-500 flex-shrink-0 mt-0.5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <div className="flex-1">
              <h4 className="text-sm font-medium text-blue-800 dark:text-blue-300">
                Existing Members
              </h4>
              <p className="text-sm text-blue-700 dark:text-blue-400 mt-1">
                All current members will retain their access. New users will need to request to join and be approved by you.
              </p>
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <Button
              variant="secondary"
              onClick={handleCancel}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={handleConfirm}
              className="flex-1"
            >
              Make Private
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
};

export default VisibilityToggle;
