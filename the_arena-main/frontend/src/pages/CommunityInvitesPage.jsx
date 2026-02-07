import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import DashboardLayout from '../components/layout/DashboardLayout';
import InvitesList from '../components/communities/InvitesList';
import Loader from '../components/shared/Loader';
import usePageTitle from '../hooks/usePageTitle';
import api from '../services/api';

const CommunityInvitesPage = () => {
  usePageTitle('Community Invitations');
  const { user } = useAuth();
  const [invites, setInvites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (user) {
      fetchInvites();
    }
  }, [user]);

  const fetchInvites = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.get('/communities/my-invites/');
      const invitesList = response.data.results || response.data;
      setInvites(invitesList);
    } catch (err) {
      setError(err.message || 'Failed to fetch invitations');
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Community Invitations
          </h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            Manage your pending community invitations
          </p>
        </div>

        {loading ? (
          <div className="py-12">
            <Loader />
          </div>
        ) : error ? (
          <div className="py-12 text-center text-red-600 dark:text-red-400">
            {error}
          </div>
        ) : (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <InvitesList invites={invites} onUpdate={fetchInvites} />
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default CommunityInvitesPage;
