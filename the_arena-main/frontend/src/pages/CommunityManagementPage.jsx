import { useState, useEffect } from 'react';
import { FiPlus, FiSearch, FiChevronLeft, FiChevronRight } from '../components/shared/Icons';
import DashboardLayout from '../components/layout/DashboardLayout';
import CommunityManagementTable from '../components/management/CommunityManagementTable';
import CommunityForm from '../components/management/CommunityForm';
import CommunityMembersModal from '../components/management/CommunityMembersModal';
import CommunityPostsModal from '../components/management/CommunityPostsModal';
import CommunityJoinRequestsModal from '../components/management/CommunityJoinRequestsModal';
import CommunityInviteModal from '../components/management/CommunityInviteModal';
import CommunityJoinLinkModal from '../components/management/CommunityJoinLinkModal';
import JoinRequestList from '../components/communities/JoinRequestList';
import Loader from '../components/shared/Loader';
import {
  getAllCommunities,
  createCommunity,
  updateCommunity,
  deleteCommunity,
} from '../services/managementApi';
import api from '../services/api';
import { useCommunity } from '../hooks/useCommunity';
import toast from '../utils/toast';
import usePageTitle from '../hooks/usePageTitle';

/**
 * CommunityManagementPage component
 * Page for community managers to manage communities
 */
const CommunityManagementPage = () => {
  usePageTitle("Community Management");
  
  const [communities, setCommunities] = useState([]);
  const [filteredCommunities, setFilteredCommunities] = useState([]);
  const [leagues, setLeagues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLeague, setSelectedLeague] = useState('');
  const [privacyFilter, setPrivacyFilter] = useState(''); // '', 'private', 'public'
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Modals
  const [showForm, setShowForm] = useState(false);
  const [editingCommunity, setEditingCommunity] = useState(null);
  const [showMembersModal, setShowMembersModal] = useState(false);
  const [selectedCommunity, setSelectedCommunity] = useState(null);
  const [showPostsModal, setShowPostsModal] = useState(false);
  const [showJoinRequestsModal, setShowJoinRequestsModal] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showJoinLinkModal, setShowJoinLinkModal] = useState(false);

  // Join Requests
  const [joinRequests, setJoinRequests] = useState([]);
  const [joinRequestsLoading, setJoinRequestsLoading] = useState(false);
  const [selectedCommunityForRequests, setSelectedCommunityForRequests] = useState(null);
  const { fetchJoinRequests, approveJoinRequest, rejectJoinRequest } = useCommunity();

  useEffect(() => {
    fetchData();
  }, [currentPage, searchTerm, selectedLeague, privacyFilter]);

  useEffect(() => {
    // Load join requests for all private communities
    loadAllJoinRequests();
  }, [communities]);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const params = {
        page: currentPage,
      };
      
      if (searchTerm) {
        params.search = searchTerm;
      }
      
      if (selectedLeague) {
        params.league = selectedLeague;
      }
      
      if (privacyFilter) {
        params.is_private = privacyFilter === 'private' ? 'true' : 'false';
      }
      
      const [communitiesData, leaguesData] = await Promise.all([
        getAllCommunities(params),
        currentPage === 1 ? api.get('/communities/leagues/') : Promise.resolve({ data: leagues }),
      ]);
      
      // Handle paginated response
      const communitiesList = communitiesData.results || communitiesData;
      const leaguesList = currentPage === 1 
        ? (leaguesData.data?.results || leaguesData.data || [])
        : leagues;
      
      setCommunities(communitiesList);
      setFilteredCommunities(communitiesList);
      setLeagues(leaguesList);
      setTotalCount(communitiesData.count || communitiesList.length);
      setTotalPages(Math.ceil((communitiesData.count || communitiesList.length) / 20));
    } catch (err) {
      setError(err.message || 'Failed to fetch data');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    setEditingCommunity(null);
    setShowForm(true);
  };

  const handleEdit = (community) => {
    setEditingCommunity(community);
    setShowForm(true);
  };

  const handleFormSubmit = async (formData) => {
    try {
      if (editingCommunity) {
        await updateCommunity(editingCommunity.slug, formData);
      } else {
        await createCommunity(formData);
      }
      setShowForm(false);
      setEditingCommunity(null);
      setCurrentPage(1);
      await fetchData();
    } catch (err) {
      toast.error(err.message || 'Failed to save community');
      throw err;
    }
  };

  const handlePageChange = (page) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (community) => {
    if (
      window.confirm(
        `Are you sure you want to delete "${community.name}"? This
         action cannot be undone.`
      )
    ) {
      try {
        await deleteCommunity(community.slug);
        await fetchData();
      } catch (err) {
        toast.error(err.message || 'Failed to delete community');
      }
    }
  };

  const handleViewMembers = (community) => {
    setSelectedCommunity(community);
    setShowMembersModal(true);
  };

  const handleViewPosts = (community) => {
    setSelectedCommunity(community);
    setShowPostsModal(true);
  };

  const handleViewJoinRequests = (community) => {
    setSelectedCommunity(community);
    setShowJoinRequestsModal(true);
  };

  const handleInviteMembers = (community) => {
    setSelectedCommunity(community);
    setShowInviteModal(true);
  };

  const handleManageJoinLink = (community) => {
    setSelectedCommunity(community);
    setShowJoinLinkModal(true);
  };

  const loadAllJoinRequests = async () => {
    // Load join requests for all private communities the user created
    const privateCommunities = communities.filter(c => c.is_private);
    if (privateCommunities.length === 0) {
      setJoinRequests([]);
      return;
    }

    setJoinRequestsLoading(true);
    try {
      const allRequests = [];
      for (const community of privateCommunities) {
        const result = await fetchJoinRequests(community.slug);
        if (result.success && result.data) {
          const requests = Array.isArray(result.data) ? result.data : result.data.results || [];
          allRequests.push(...requests.map(req => ({ ...req, community })));
        }
      }
      setJoinRequests(allRequests);
    } catch (err) {
      console.error('Error loading join requests:', err);
    } finally {
      setJoinRequestsLoading(false);
    }
  };

  const handleApproveRequest = async (requestId) => {
    const result = await approveJoinRequest(requestId);
    if (result.success) {
      toast.success('Join request approved!');
      await loadAllJoinRequests();
      await fetchData(); // Refresh communities to update member counts
    } else {
      toast.error(result.error || 'Failed to approve request');
    }
  };

  const handleRejectRequest = async (requestId) => {
    const result = await rejectJoinRequest(requestId);
    if (result.success) {
      toast.success('Join request rejected.');
      await loadAllJoinRequests();
    } else {
      toast.error(result.error || 'Failed to reject request');
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Community Management
          </h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            Manage communities, view members, and moderate posts
          </p>
        </div>

        {/* Join Requests Section */}
        {joinRequests.length > 0 && (
          <div className="mb-6 bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                  Pending Join Requests
                </h2>
                <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary-100 text-primary-800 dark:bg-primary-900/40 dark:text-primary-300">
                  {joinRequests.length}
                </span>
              </div>
            </div>
            {joinRequestsLoading ? (
              <div className="py-8">
                <Loader />
              </div>
            ) : (
              <JoinRequestList
                requests={joinRequests}
                onApprove={handleApproveRequest}
                onReject={handleRejectRequest}
                onRefresh={loadAllJoinRequests}
              />
            )}
          </div>
        )}

        {/* Filters and Actions */}
        <div className="mb-6 flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <FiSearch className="absolute left-3 top-1/2 transform
              -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search communities..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300
                dark:border-gray-600 rounded-lg focus:ring-2
                focus:ring-primary-500 focus:border-transparent
                dark:bg-gray-700 dark:text-white"
            />
          </div>
          <select
            value={selectedLeague}
            onChange={(e) => setSelectedLeague(e.target.value)}
            className="px-4 py-2 border border-gray-300
              dark:border-gray-600 rounded-lg focus:ring-2
              focus:ring-primary-500 focus:border-transparent
              dark:bg-gray-700 dark:text-white"
          >
            <option value="">All Leagues</option>
            {Array.isArray(leagues) && leagues.map((league) => (
              <option key={league.code} value={league.code}>
                {league.name}
              </option>
            ))}
          </select>
          <select
            value={privacyFilter}
            onChange={(e) => setPrivacyFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300
              dark:border-gray-600 rounded-lg focus:ring-2
              focus:ring-primary-500 focus:border-transparent
              dark:bg-gray-700 dark:text-white"
          >
            <option value="">All Types</option>
            <option value="public">Public</option>
            <option value="private">Private</option>
          </select>
          <button
            onClick={handleCreate}
            className="flex items-center justify-center px-4 py-2
              bg-primary-600 text-white rounded-lg hover:bg-primary-700
              focus:outline-none focus:ring-2 focus:ring-primary-500
              focus:ring-offset-2 whitespace-nowrap"
          >
            <FiPlus className="w-5 h-5 mr-2" />
            Create Community
          </button>
        </div>

        {/* Communities Table */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
          {loading ? (
            <div className="py-12">
              <Loader />
            </div>
          ) : error ? (
            <div className="py-12 text-center text-red-600
              dark:text-red-400">
              {error}
            </div>
          ) : (
            <>
              <CommunityManagementTable
                communities={filteredCommunities}
                onEdit={handleEdit}
                onDelete={handleDelete}
                onViewMembers={handleViewMembers}
                onViewPosts={handleViewPosts}
                onViewJoinRequests={handleViewJoinRequests}
                onInviteMembers={handleInviteMembers}
                onManageJoinLink={handleManageJoinLink}
              />
              
              {/* Pagination */}
              {totalPages > 1 && (
                <div className="px-6 py-4 border-t border-gray-200
                  dark:border-gray-700 flex items-center justify-between">
                  <div className="text-sm text-gray-700 dark:text-gray-300">
                    Showing page {currentPage} of {totalPages} ({totalCount} total)
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handlePageChange(currentPage - 1)}
                      disabled={currentPage === 1}
                      className="px-3 py-2 border border-gray-300
                        dark:border-gray-600 rounded-md text-sm font-medium
                        text-gray-700 dark:text-gray-300 bg-white
                        dark:bg-gray-700 hover:bg-gray-50
                        dark:hover:bg-gray-600 disabled:opacity-50
                        disabled:cursor-not-allowed flex items-center gap-1"
                    >
                      <FiChevronLeft className="w-4 h-4" />
                      Previous
                    </button>
                    <button
                      onClick={() => handlePageChange(currentPage + 1)}
                      disabled={currentPage === totalPages}
                      className="px-3 py-2 border border-gray-300
                        dark:border-gray-600 rounded-md text-sm font-medium
                        text-gray-700 dark:text-gray-300 bg-white
                        dark:bg-gray-700 hover:bg-gray-50
                        dark:hover:bg-gray-600 disabled:opacity-50
                        disabled:cursor-not-allowed flex items-center gap-1"
                    >
                      Next
                      <FiChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Modals */}
        {showForm && (
          <CommunityForm
            community={editingCommunity}
            onSubmit={handleFormSubmit}
            onCancel={() => {
              setShowForm(false);
              setEditingCommunity(null);
            }}
          />
        )}

        {showMembersModal && selectedCommunity && (
          <CommunityMembersModal
            community={selectedCommunity}
            onClose={() => {
              setShowMembersModal(false);
              setSelectedCommunity(null);
            }}
          />
        )}

        {showPostsModal && selectedCommunity && (
          <CommunityPostsModal
            community={selectedCommunity}
            onClose={() => {
              setShowPostsModal(false);
              setSelectedCommunity(null);
            }}
          />
        )}

        {showJoinRequestsModal && selectedCommunity && (
          <CommunityJoinRequestsModal
            community={selectedCommunity}
            onClose={() => {
              setShowJoinRequestsModal(false);
              setSelectedCommunity(null);
            }}
            onRefresh={fetchData}
          />
        )}

        {showInviteModal && selectedCommunity && (
          <CommunityInviteModal
            community={selectedCommunity}
            onClose={() => {
              setShowInviteModal(false);
              setSelectedCommunity(null);
            }}
            onSuccess={fetchData}
          />
        )}

        {showJoinLinkModal && selectedCommunity && (
          <CommunityJoinLinkModal
            community={selectedCommunity}
            onClose={() => {
              setShowJoinLinkModal(false);
              setSelectedCommunity(null);
            }}
          />
        )}
      </div>
    </DashboardLayout>
  );
};

export default CommunityManagementPage;

