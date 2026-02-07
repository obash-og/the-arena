import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import AuthLayout from '../components/auth/AuthLayout';
import PasswordResetConfirmForm from '../components/auth/PasswordResetConfirmForm';
import api from '../services/api';
import usePageTitle from '../hooks/usePageTitle';

const PasswordResetConfirmPage = () => {
  usePageTitle('Confirm Password Reset');
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  // Get token and uid from URL query parameters
  const token = searchParams.get('token');
  const uid = searchParams.get('uid');

  const handlePasswordResetConfirm = async (data) => {
    if (!token || !uid) {
      setError('Invalid reset link. Please request a new password reset.');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      await api.post('/auth/password-reset-confirm/', {
        uid,
        token,
        password: data.password,
        password2: data.password2,
      });

      setSuccess(true);
    } catch (err) {
      setError(err.message || 'Failed to reset password. Please try again or request a new reset link.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Set new password"
      subtitle="Enter your new password below"
    >
      <PasswordResetConfirmForm
        onSubmit={handlePasswordResetConfirm}
        error={error}
        loading={loading}
        success={success}
      />
    </AuthLayout>
  );
};

export default PasswordResetConfirmPage;
