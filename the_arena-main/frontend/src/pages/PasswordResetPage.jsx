import { useState } from 'react';
import AuthLayout from '../components/auth/AuthLayout';
import PasswordResetForm from '../components/auth/PasswordResetForm';
import api from '../services/api';
import usePageTitle from '../hooks/usePageTitle';

const PasswordResetPage = () => {
  usePageTitle('Reset Password');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const handlePasswordReset = async (data) => {
    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      await api.post('/auth/password-reset/', {
        email: data.email,
      });

      setSuccess(true);
    } catch (err) {
      setError(err.message || 'Failed to send reset link. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter your email to receive a password reset link"
    >
      <PasswordResetForm
        onSubmit={handlePasswordReset}
        error={error}
        loading={loading}
        success={success}
      />
    </AuthLayout>
  );
};

export default PasswordResetPage;
