import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import useMiniLeagues from '../../hooks/useMiniLeagues';
import Loader from '../shared/Loader';

/**
 * ProfileMiniLeagues Component
 * 
 * Displays a list of user's mini-leagues with their rank in each league.
 * Shows league names, member counts, and links to league detail pages.
 * 
 * Requirements: 5.4
 */
const ProfileMiniLeagues = ({ userId }) => {
  const { fetchUserLeagues, isLoading } = useMiniLeagues();
  const [leagues, setLeagues] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadLeagues = async () => {
      const result = await fetchUserLeagues();
      if (result.success) {
        // Handle paginated response - extract results array
        const leaguesData = Array.isArray(result.data) ? result.data : (result.data?.results || []);
        setLeagues(leaguesData);
      } else {
        setError(result.error);
      }
    };

    loadLeagues();
  }, [fetchUserLeagues]);

  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <Loader />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
        <p className="text-red-600 dark:text-red-400 text-sm">{error}</p>
      </div>
    );
  }

  if (leagues.length === 0) {
    return (
      <div className="text-center py-8">
        <svg
          className="w-16 h-16 mx-auto text-gray-400 dark:text-gray-600 mb-4"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
          />
        </svg>
        <p className="text-gray-600 dark:text-gray-400 mb-2">
          Not a member of any mini-leagues yet
        </p>
        <Link
          to="/mini-leagues"
          className="text-primary-600 dark:text-primary-400 hover:underline text-sm"
        >
          Browse mini-leagues
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {leagues.map((league) => (
        <Link
          key={league.id}
          to={`/mini-leagues/${league.id}`}
          className="block bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors border border-gray-200 dark:border-gray-600"
          aria-label={`View ${league.name} mini-league details`}
        >
          <div className="flex items-start justify-between gap-4">
            {/* League info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <h4 className="text-base font-semibold text-gray-900 dark:text-white truncate">
                  {league.name}
                </h4>
                {league.is_creator && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 text-xs font-medium rounded flex-shrink-0">
                    <svg
                      className="w-3 h-3"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                      aria-hidden="true"
                    >
                      <path
                        fillRule="evenodd"
                        d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z"
                        clipRule="evenodd"
                      />
                    </svg>
                    Creator
                  </span>
                )}
              </div>

              {/* Stats */}
              <div className="flex items-center gap-3 text-xs text-gray-600 dark:text-gray-400">
                <div className="flex items-center gap-1">
                  <svg
                    className="w-3.5 h-3.5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
                    />
                  </svg>
                  <span>
                    {league.member_count} {league.member_count === 1 ? 'member' : 'members'}
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <svg
                    className="w-3.5 h-3.5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z"
                    />
                  </svg>
                  <span>
                    {league.game_count} {league.game_count === 1 ? 'game' : 'games'}
                  </span>
                </div>
              </div>
            </div>

            {/* Rank badge */}
            {league.user_rank && (
              <div className="flex-shrink-0">
                <div
                  className={`flex items-center justify-center w-10 h-10 rounded-full shadow-sm ${
                    league.user_rank === 1
                      ? 'bg-gradient-to-br from-yellow-400 to-yellow-600'
                      : league.user_rank === 2
                      ? 'bg-gradient-to-br from-gray-300 to-gray-500'
                      : league.user_rank === 3
                      ? 'bg-gradient-to-br from-orange-400 to-orange-600'
                      : 'bg-gradient-to-br from-primary-500 to-primary-600'
                  }`}
                  aria-label={`Your rank: ${league.user_rank}`}
                >
                  <span className="text-white font-bold text-sm">
                    #{league.user_rank}
                  </span>
                </div>
              </div>
            )}
          </div>
        </Link>
      ))}
    </div>
  );
};

export default ProfileMiniLeagues;
