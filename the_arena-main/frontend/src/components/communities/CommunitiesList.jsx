import { useState, useEffect } from 'react';
import CommunityCard from './CommunityCard';
import { CommunitiesGridSkeleton } from '../shared/SkeletonLoader';

const CommunitiesList = ({ 
  communities, 
  isLoading, 
  selectedLeague, 
  onLeagueChange,
  onJoin,
  onLeave,
  userMemberships,
  membershipLoading
}) => {
  const leagues = [
    { code: 'all', name: 'All Leagues' },
    { code: 'EPL', name: 'English Premier League' },
    { code: 'LAL', name: 'La Liga' },
    { code: 'SA', name: 'Serie A' },
    { code: 'BL', name: 'Bundesliga' },
    { code: 'L1', name: 'Ligue 1' }
  ];

  const filteredCommunities = selectedLeague === 'all' 
    ? communities 
    : communities.filter(c => c.league?.code === selectedLeague || c.league === selectedLeague);

  return (
    <div>
      {/* League Filter */}
      <div className="mb-6 flex flex-wrap gap-2">
        {leagues.map(league => (
          <button
            key={league.code}
            onClick={() => onLeagueChange(league.code)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              selectedLeague === league.code
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
            }`}
          >
            {league.name}
          </button>
        ))}
      </div>

      {/* Loading state with skeleton */}
      {isLoading ? (
        <CommunitiesGridSkeleton count={6} />
      ) : filteredCommunities.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-500 dark:text-gray-400">
            No communities found for this league.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCommunities.map(community => (
            <CommunityCard
              key={community.id || community.slug}
              community={community}
              onJoin={onJoin}
              onLeave={onLeave}
              isMember={userMemberships.includes(community.slug)}
              isLoading={membershipLoading === community.slug}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default CommunitiesList;
