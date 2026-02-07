import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import Loader from '../components/shared/Loader';
import api from '../services/api';
import toast from '../utils/toast';

const AcceptInvitePage = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [invite, setInvite] = useState(null);
  const [accepting, setAccepting] = useState(false);

  useEffect(() => {
    if (!user) {
      // Redirect to login with return URL
      navigate(`/login?redirect=/communities/invite/${token}`);
    } else {
      // Auto-accept the invite
      handleAccept();
    }
  }, [user, token]);

  const handleAccept = async () => {
    try {
      setAccepting(true);
      const response = await api.post(`/communities/invites/${token}/accept/`);
      
      setInvite(response.data.invite);
      toast.success(response.data.message || 'Invitation accepted!');
      
      // Redirect to community page after a short delay
      setTimeout(() => {
        navigate(`/communities/${response.data.invite.community.slug}`);
      }, 1500);
    } catch (err) {
      const errorMessage = err.response?.data?.error || 'Failed to accept invitation';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
      setAccepting(false);
    }
  };

  if (loading || accepting) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <Loader size="lg" />
          <p className="mt-4 text-gray-600 dark:text-gray-400">
            {accepting ? 'Accepting invitation...' : 'Loading invitation...'}
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8 text-center">
          <div className="w-16 h-16 bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg
              className="w-8 h-8 text-red-600 dark:text-red-400"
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
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            Invalid Invitation
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            {error}
          </p>
          <div className="flex gap-3 justify-center">
            <button
              onClick={() => navigate('/communities/invites')}
              className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
            >
              View My Invites
            </button>
            <button
              onClick={() => navigate('/communities')}
              className="px-6 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
            >
              Browse Communities
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (invite) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8 text-center">
          <div className="w-16 h-16 bg-green-100 dark:bg-green-900/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg
              className="w-8 h-8 text-green-600 dark:text-green-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            Welcome to {invite.community.name}!
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            You've successfully accepted the invitation. Redirecting...
          </p>
          <Loader />
        </div>
      </div>
    );
  }

  return null;
};

export default AcceptInvitePage;
