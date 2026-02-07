import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import AuthLayout from '../components/auth/AuthLayout';
import usePageTitle from '../hooks/usePageTitle';
import { toast } from '../utils/toast';
import api from '../services/api';

const VerifyEmailCallback = () => {
  usePageTitle('Verifying Email');
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { updateUser } = useAuth();
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [errorCode, setErrorCode] = useState(null);
  const [nextSteps, setNextSteps] = useState(null);
  const [resendLoading, setResendLoading] = useState(false);
  const [resendEmail, setResendEmail] = useState(null);

  // Extract token from URL query parameter
  const token = searchParams.get('token');

  useEffect(() => {
    if (!token) {
      setError('No verification token provided');
      setErrorCode('TOKEN_INVALID');
      setNextSteps('Request a new verification email from the login page.');
      setLoading(false);
      return;
    }

    verifyEmail(token);
  }, [token]);

  const verifyEmail = async (verificationToken) => {
    try {
      setLoading(true);
      setError(null);

      // Call verification API endpoint
      const response = await api.get(`/auth/verify-email/${verificationToken}/`);

      // Store JWT tokens in localStorage on success
      if (response.data.success && response.data.tokens) {
        const { tokens, user, redirect_url } = response.data;
        
        localStorage.setItem('authToken', tokens.access);
        localStorage.setItem('refreshToken', tokens.refresh);
        localStorage.setItem('user', JSON.stringify(user));

        // Update auth context with user data
        updateUser(user);

        // Show success message
        toast.success('Email verified successfully!', 3000, {
          info: 'You are now logged in'
        });

        // Redirect to onboarding page or dashboard based on response
        setTimeout(() => {
          navigate(redirect_url || '/onboarding');
        }, 1000);
      }
    } catch (err) {
      // Handle all error cases
      setLoading(false);
      
      if (err.data?.error) {
        const errorData = err.data.error;
        setError(errorData.message || 'Verification failed');
        setErrorCode(errorData.code);
        setNextSteps(errorData.next_steps);
        
        // Extract email from error details if available
        if (errorData.details?.email) {
          setResendEmail(errorData.details.email);
        }
      } else {
        setError(err.message || 'An unexpected error occurred');
        setErrorCode('VERIFICATION_FAILED');
        setNextSteps('Please try again or contact support.');
      }

      // Show error toast
      toast.error(err.data?.error?.message || err.message || 'Verification failed');
    }
  };

  const handleResend = async () => {
    if (!resendEmail) {
      toast.error('Email address not available. Please try from the login page.');
      return;
    }

    setResendLoading(true);

    try {
      await api.post('/auth/resend-verification/', { email: resendEmail });
      
      toast.success('Verification email sent!', 3000, {
        info: 'Check your inbox for the new verification link'
      });

      // Navigate to email verification page
      navigate('/email-verification', { state: { email: resendEmail } });
    } catch (err) {
      if (err.status === 429) {
        toast.error('Too many requests', 3000, {
          info: 'Please wait a few minutes before requesting another email'
        });
      } else {
        toast.error(err.message || 'Failed to resend verification email');
      }
    } finally {
      setResendLoading(false);
    }
  };

  // Loading state
  if (loading) {
    return (
      <AuthLayout
        title="Verifying your email"
        subtitle="Please wait..."
      >
        <div className="flex flex-col items-center justify-center py-12">
          <div className="relative">
            {/* Animated spinner */}
            <svg
              className="animate-spin h-16 w-16 text-blue-600 dark:text-blue-400"
              viewBox="0 0 24 24"
              fill="none"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
          </div>
          <p className="mt-6 text-base text-gray-600 dark:text-gray-400">
            Verifying your email address...
          </p>
        </div>
      </AuthLayout>
    );
  }

  // Error state
  if (error) {
    return (
      <AuthLayout
        title="Verification Failed"
        subtitle="We couldn't verify your email"
      >
        <div className="space-y-6">
          {/* Error icon and message */}
          <div className="text-center">
            <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-red-100 dark:bg-red-900/30 mb-4">
              <svg
                className="h-8 w-8 text-red-600 dark:text-red-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </div>
            
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              {error}
            </h3>
            
            {nextSteps && (
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {nextSteps}
              </p>
            )}
          </div>

          {/* Error details based on error code */}
          {errorCode === 'TOKEN_EXPIRED' && (
            <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-lg p-4 border border-yellow-200 dark:border-yellow-800">
              <div className="flex items-start gap-2">
                <svg
                  className="w-5 h-5 text-yellow-600 dark:text-yellow-400 flex-shrink-0 mt-0.5"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                    clipRule="evenodd"
                  />
                </svg>
                <div>
                  <p className="text-sm font-medium text-yellow-800 dark:text-yellow-200">
                    Link Expired
                  </p>
                  <p className="text-sm text-yellow-700 dark:text-yellow-300 mt-1">
                    Verification links expire after 24 hours for security reasons.
                  </p>
                </div>
              </div>
            </div>
          )}

          {errorCode === 'TOKEN_USED' && (
            <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800">
              <div className="flex items-start gap-2">
                <svg
                  className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                    clipRule="evenodd"
                  />
                </svg>
                <div>
                  <p className="text-sm font-medium text-blue-800 dark:text-blue-200">
                    Already Verified
                  </p>
                  <p className="text-sm text-blue-700 dark:text-blue-300 mt-1">
                    Your email has already been verified. You can proceed to login.
                  </p>
                </div>
              </div>
            </div>
          )}

          {errorCode === 'TOKEN_INVALID' && (
            <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-4 border border-red-200 dark:border-red-800">
              <div className="flex items-start gap-2">
                <svg
                  className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                    clipRule="evenodd"
                  />
                </svg>
                <div>
                  <p className="text-sm font-medium text-red-800 dark:text-red-200">
                    Invalid Link
                  </p>
                  <p className="text-sm text-red-700 dark:text-red-300 mt-1">
                    This verification link is invalid or has been tampered with.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Action buttons */}
          <div className="space-y-3">
            {/* Resend button - show if we have email or if token expired/invalid */}
            {(resendEmail || errorCode === 'TOKEN_EXPIRED' || errorCode === 'TOKEN_INVALID') && errorCode !== 'TOKEN_USED' && (
              <button
                onClick={handleResend}
                disabled={resendLoading || !resendEmail}
                className="w-full flex justify-center items-center gap-2 py-3 px-4 border border-transparent rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
              >
                {resendLoading ? (
                  <>
                    <svg
                      className="animate-spin h-5 w-5"
                      viewBox="0 0 24 24"
                      fill="none"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                    Sending...
                  </>
                ) : (
                  <>
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                      />
                    </svg>
                    Request new verification email
                  </>
                )}
              </button>
            )}

            {/* Back to login button */}
            <Link
              to="/login"
              className="w-full flex justify-center items-center gap-2 py-3 px-4 border border-gray-300 dark:border-gray-600 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all duration-200"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1"
                />
              </svg>
              Back to login
            </Link>
          </div>

          {/* Help text */}
          <div className="text-center pt-4 border-t border-gray-200 dark:border-gray-700">
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
              Need help?
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-500">
              If you continue to experience issues, please contact support.
            </p>
          </div>
        </div>
      </AuthLayout>
    );
  }

  return null;
};

export default VerifyEmailCallback;
