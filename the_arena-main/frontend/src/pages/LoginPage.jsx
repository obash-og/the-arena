import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import AuthLayout from '../components/auth/AuthLayout';
import LoginForm from '../components/auth/LoginForm';
import usePageTitle from '../hooks/usePageTitle';
import useOnboarding from '../hooks/useOnboarding';
import useAuthPrompt from '../hooks/useAuthPrompt';
import { toast } from '../utils/toast';

const LoginPage = () => {
  usePageTitle('Login');
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isAuthenticated } = useAuth();
  const { fetchStatus } = useOnboarding();
  const { executePendingAction, hasPendingAction } = useAuthPrompt();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  // Redirect if already authenticated
  if (isAuthenticated) {
    navigate('/dashboard');
    return null;
  }

  const handleLogin = async (data) => {
    setLoading(true);
    setError(null);

    const result = await login({
      email: data.email,
      password: data.password,
    });

    if (result.success) {
      // Check for pending action after successful login (Task 19.1)
      // Requirements: 4.2, 4.3
      if (hasPendingAction()) {
        try {
          const actionResult = await executePendingAction();
          
          if (actionResult.success) {
            // Show success message if action was executed
            if (actionResult.message) {
              toast.success(actionResult.message);
            }
          } else {
            // Handle execution errors gracefully
            console.error('Failed to execute pending action:', actionResult.error);
            if (actionResult.error) {
              toast.error(actionResult.error);
            }
          }
        } catch (err) {
          console.error('Error executing pending action:', err);
          toast.error('Action could not be completed. Please try again.');
        }
      }

      // Check onboarding status after successful login
      const statusResult = await fetchStatus();
      
      if (statusResult.success && statusResult.data) {
        // Redirect based on onboarding completion status
        if (statusResult.data.onboarding_completed === false) {
          navigate('/onboarding');
        } else {
          // Redirect to appropriate page
          // Priority: localStorage returnUrl > location state > default feed
          const storedReturnUrl = localStorage.getItem('returnUrl');
          const returnUrl = storedReturnUrl || location.state?.returnUrl || '/feed';
          
          // Clear stored return URL after use
          if (storedReturnUrl) {
            localStorage.removeItem('returnUrl');
          }
          
          navigate(returnUrl);
        }
      } else {
        // If we can't fetch status, default to feed
        const storedReturnUrl = localStorage.getItem('returnUrl');
        const returnUrl = storedReturnUrl || location.state?.returnUrl || '/feed';
        
        // Clear stored return URL after use
        if (storedReturnUrl) {
          localStorage.removeItem('returnUrl');
        }
        
        navigate(returnUrl);
      }
    } else {
      // Check if this is an email verification error with structured response
      // The error might be a string or an object depending on the error type
      if (result.errorData?.error?.code === 'EMAIL_NOT_VERIFIED') {
        // Pass the structured error object to the form
        setError({
          code: result.errorData.error.code,
          message: result.errorData.error.message,
          details: result.errorData.error.details
        });
      } else {
        // For other errors, use the error message string
        setError(result.error || 'Login failed. Please try again.');
      }
    }

    setLoading(false);
  };

  return (
    <AuthLayout
      title="Sign in to your account"
      subtitle="Welcome back"
    >
      <LoginForm onSubmit={handleLogin} error={error} loading={loading} />
    </AuthLayout>
  );
};

export default LoginPage;
