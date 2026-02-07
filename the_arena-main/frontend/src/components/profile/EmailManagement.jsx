import Input from '../shared/Input';

/**
 * EmailManagement Component
 * 
 * Displays the user's email address as read-only.
 * Email addresses cannot be changed for security and account integrity.
 * Features:
 * - Display current email (only visible to self)
 * - Read-only field with explanation
 */
const EmailManagement = ({ currentEmail }) => {
  return (
    <div className="space-y-3">
      {/* Current Email Display */}
      <div>
        <label 
          htmlFor="current-email" 
          className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
        >
          Email Address
        </label>
        <Input
          id="current-email"
          type="email"
          value={currentEmail || ''}
          disabled
          placeholder="Your email address"
        />
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
          Your email is private and only visible to you. Email addresses cannot be changed.
        </p>
      </div>

      {/* Info Box */}
      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
        <div className="flex items-start gap-2">
          <svg 
            className="h-4 w-4 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" 
            fill="currentColor" 
            viewBox="0 0 20 20"
          >
            <path 
              fillRule="evenodd" 
              d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" 
              clipRule="evenodd" 
            />
          </svg>
          <p className="text-xs text-blue-800 dark:text-blue-200">
            For security reasons, email addresses are permanent and cannot be changed. 
            If you need to use a different email, please contact support.
          </p>
        </div>
      </div>
    </div>
  );
};

export default EmailManagement;
