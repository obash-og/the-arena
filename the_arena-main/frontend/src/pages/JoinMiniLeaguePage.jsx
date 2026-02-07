import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import BasicLayout from '../components/layout/BasicLayout';
import Button from '../components/shared/Button';
import useMiniLeagues from '../hooks/useMiniLeagues';
import usePageTitle from '../hooks/usePageTitle';
import toast from '../utils/toast';

/**
 * JoinMiniLeaguePage Component
 * 
 * Allows users to join an existing mini-league using an invitation code.
 * Handles validation, loading states, and error messages.
 * Redirects to league detail page on successful join.
 * 
 * Requirements: 3.1, 3.2, 3.3, 3.4, 5.1
 */
const JoinMiniLeaguePage = () => {
  usePageTitle('Join Mini-League');

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { joinLeague, isLoading } = useMiniLeagues();

  // Form state
  const [leagueCode, setLeagueCode] = useState('');
  const [error, setError] = useState(null);

  // Pre-fill code from URL if present
  useEffect(() => {
    const codeFromUrl = searchParams.get('code');
    if (codeFromUrl) {
      setLeagueCode(codeFromUrl.toUpperCase());
    }
  }, [searchParams]);

  const handleCodeChange = (e) => {
    // Convert to uppercase and remove spaces, only allow alphanumeric
    const value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    setLeagueCode(value);
    
    // Clear error when user types
    if (error) {
      setError(null);
    }
  };

  const validateCode = () => {
    if (!leagueCode.trim()) {
      setError('Please enter a league code');
      return false;
    }

    if (leagueCode.length !== 8) {
      setError('League code must be exactly 8 characters');
      return false;
    }

    // Validate alphanumeric only
    if (!/^[A-Z0-9]{8}$/.test(leagueCode)) {
      setError('League code must contain only letters and numbers');
      return false;
    }

    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateCode()) {
      toast.error('Please enter a valid league code');
      return;
    }

    const result = await joinLeague(leagueCode);

    if (result.success) {
      toast.success(`Successfully joined "${result.data.name}"!`);
      // Redirect to league detail page
      navigate(`/mini-leagues/${result.data.id}`);
    } else {
      // Use the error message from the hook (already formatted)
      setError(result.error);
      
      // Show toast for network errors with retry option
      if (result.isRetryable) {
        toast.error(result.error, {
          action: {
            label: 'Retry',
            onClick: () => handleSubmit(e)
          }
        });
      } else {
        // Show error toast for non-retryable errors
        toast.error(result.error);
      }
    }
  };

  return (
    <BasicLayout>
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="mb-8 text-center">
          <div className="w-20 h-20 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg
              className="w-10 h-10 text-primary-600 dark:text-primary-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 4v16m8-8H4"
              />
            </svg>
          </div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Join Mini-League
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Enter the invitation code to join a mini-league
          </p>
        </div>

        {/* Info Banner */}
        <div className="mb-6 bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800">
          <div className="flex items-start gap-3">
            <svg
              className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fillRule="evenodd"
                d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                clipRule="evenodd"
              />
            </svg>
            <div className="flex-1">
              <p className="text-sm text-blue-800 dark:text-blue-300">
                Ask the league creator for the 8-character invitation code. You can join up to 10 mini-leagues.
              </p>
            </div>
          </div>
        </div>

        {/* Join Form */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 mb-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* League Code Input */}
            <div>
              <label
                htmlFor="leagueCode"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
              >
                League Code <span className="text-red-500" aria-label="required">*</span>
              </label>
              <input
                type="text"
                id="leagueCode"
                value={leagueCode}
                onChange={handleCodeChange}
                placeholder="Enter 8-character code"
                className={`w-full px-4 py-3 min-h-[56px] rounded-lg border ${
                  error
                    ? 'border-red-500 dark:border-red-500'
                    : 'border-gray-300 dark:border-gray-600'
                } bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 text-center text-2xl font-bold tracking-wider uppercase`}
                maxLength={8}
                autoComplete="off"
                autoFocus
                disabled={isLoading}
                aria-invalid={error ? 'true' : 'false'}
                aria-describedby={error ? 'league-code-error' : 'league-code-help'}
              />
              {error && (
                <div 
                  id="league-code-error"
                  className="mt-3 bg-red-50 dark:bg-red-900/20 rounded-lg p-3 border border-red-200 dark:border-red-800"
                  role="alert"
                >
                  <div className="flex items-start gap-2">
                    <svg
                      className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                    <p className="text-sm text-red-600 dark:text-red-400">
                      {error}
                    </p>
                  </div>
                </div>
              )}
              <p 
                id="league-code-help"
                className="mt-2 text-xs text-gray-500 dark:text-gray-400 text-center"
                aria-live="polite"
              >
                {leagueCode.length}/8 characters
              </p>
            </div>

            {/* Submit Button */}
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Button
                type="submit"
                variant="primary"
                size="lg"
                loading={isLoading}
                disabled={isLoading || !leagueCode.trim()}
                className="flex-1 min-h-[48px]"
                aria-label={isLoading ? 'Joining league, please wait' : 'Join league'}
              >
                {isLoading ? 'Joining...' : 'Join League'}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => navigate('/mini-leagues')}
                disabled={isLoading}
                className="flex-1 min-h-[48px]"
              >
                Cancel
              </Button>
            </div>
          </form>
        </div>

        {/* Help Section */}
        <div className="bg-gray-50 dark:bg-gray-800/50 rounded-lg p-6 border border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            How to Join
          </h3>
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-8 h-8 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center">
                <span className="text-primary-600 dark:text-primary-400 font-bold text-sm">1</span>
              </div>
              <div>
                <h4 className="font-medium text-gray-900 dark:text-white mb-1">
                  Get the Code
                </h4>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Ask the league creator for the 8-character invitation code
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-8 h-8 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center">
                <span className="text-primary-600 dark:text-primary-400 font-bold text-sm">2</span>
              </div>
              <div>
                <h4 className="font-medium text-gray-900 dark:text-white mb-1">
                  Enter the Code
                </h4>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Type or paste the code in the field above
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-8 h-8 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center">
                <span className="text-primary-600 dark:text-primary-400 font-bold text-sm">3</span>
              </div>
              <div>
                <h4 className="font-medium text-gray-900 dark:text-white mb-1">
                  Start Competing
                </h4>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Your predictions will automatically count toward the league
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Additional Info */}
        <div className="mt-6 text-center">
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
            Don't have a code?
          </p>
          <button
            onClick={() => navigate('/mini-leagues/create')}
            className="text-sm font-medium text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 transition-colors"
          >
            Create your own mini-league
          </button>
        </div>
      </div>
    </BasicLayout>
  );
};

export default JoinMiniLeaguePage;
