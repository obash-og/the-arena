import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import AuthLayout from '../components/auth/AuthLayout';
import RegisterForm from '../components/auth/RegisterForm';
import usePageTitle from '../hooks/usePageTitle';
import useAuthPrompt from '../hooks/useAuthPrompt';
import { toast } from '../utils/toast';
import api from '../services/api';

const RegisterPage = () => {
  usePageTitle('Sign Up');
  const navigate = useNavigate();
  const location = useLocation();
  const { register, isAuthenticated } = useAuth();
  const { executePendingAction, hasPendingAction } = useAuthPrompt();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Redirect if already authenticated
  if (isAuthenticated) {
    navigate('/dashboard');
    return null;
  }

  const handleRegister = async (data) => {
    setLoading(true);
    setError(null);
    const result = await register({
      email: data.email,
      password: data.password,
      password_confirm: data.password2,
    });

    if (result.success) {
      // Check if email verification is required (new flow)
      if (result.emailVerificationRequired) {
        // Show success message indicating email verification is required
        toast.success('Account created successfully!', 3000, {
          info: 'Please check your email to verify your account'
        });
        
        // Redirect to email verification page with email in state
        navigate('/email-verification', { 
          state: { email: result.email },
          replace: true 
        });
        return;
      }

      // Legacy flow: user is already authenticated
      // Check for pending action after successful registration (Task 19.2)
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

      // Check onboarding status after successful registration
      try {
        const onboardingResponse = await api.get('/onboarding/status/');
        const onboardingStatus = onboardingResponse.data;

        // Redirect based on onboarding completion status
        if (onboardingStatus.onboarding_completed === false) {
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
      } catch (err) {
        console.error('Failed to fetch onboarding status:', err);
        // Default to onboarding if status check fails
        navigate('/onboarding');
      }
    } else {
      // Handle field-specific errors
      if (result.details) {
        const errorMessages = Object.entries(result.details)
          .map(([field, messages]) => `${field}: ${messages.join(', ')}`)
          .join('; ');
        setError(errorMessages);
      } else {
        setError(result.error || 'Registration failed. Please try again.');
      }
    }

    setLoading(false);
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Join our community"
    >
      <RegisterForm onSubmit={handleRegister} error={error} loading={loading} />
    </AuthLayout>
  );
};

export default RegisterPage;
