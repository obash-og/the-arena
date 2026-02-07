import { Link } from 'react-router-dom';

/**
 * MiniLeagueCard Component
 * 
 * Displays a mini-league card with league information and user's rank.
 * Used in the MiniLeaguesPage to show all leagues the user is a member of.
 * 
 * Requirements: 5.2, 9.1, 9.2
 */
const MiniLeagueCard = ({ league }) => {
  const {
    id,
    name,
    description,
    member_count,
    game_count,
    is_creator,
    user_rank,
    creator,
  } = league;

  return (
    <Link
      to={`/mini-leagues/${id}`}
      className="block bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 hover:shadow-md hover:border-primary-500 dark:hover:border-primary-400 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 dark:focus:ring-offset-gray-900"
      aria-label={`View ${name} mini-league details. ${member_count} members, ${game_count} games${user_rank ? `, your rank is ${user_rank}` : ''}`}
    >
      <div className="p-6 min-h-[180px]">
        {/* Header with name and creator badge */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1">
              {name}
            </h3>
            {is_creator && (
              <span className="inline-flex items-center gap-1 px-2 py-1 bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 text-xs font-medium rounded">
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

          {/* User's rank badge */}
          {user_rank && (
            <div className="flex-shrink-0 ml-3">
              <div 
                className="flex items-center justify-center min-w-[48px] min-h-[48px] w-12 h-12 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-full shadow-md"
                role="status"
                aria-label={`Your rank: ${user_rank}`}
              >
                <span className="text-white font-bold text-sm">
                  #{user_rank}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Description */}
        {description && (
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-4 line-clamp-2">
            {description}
          </p>
        )}

        {/* Stats */}
        <div className="flex items-center gap-4 text-sm text-gray-500 dark:text-gray-400">
          {/* Member count */}
          <div className="flex items-center gap-1.5">
            <svg
              className="w-4 h-4"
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
            <span className="font-medium">
              {member_count} {member_count === 1 ? 'member' : 'members'}
            </span>
          </div>

          {/* Game count */}
          <div className="flex items-center gap-1.5">
            <svg
              className="w-4 h-4"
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
            <span className="font-medium">
              {game_count} {game_count === 1 ? 'game' : 'games'}
            </span>
          </div>
        </div>

        {/* Creator info */}
        {!is_creator && creator && (
          <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Created by{' '}
              <span className="font-medium text-gray-700 dark:text-gray-300">
                {creator.full_name || creator.username || 'User'}
              </span>
            </p>
          </div>
        )}
      </div>

      {/* Hover indicator */}
      <div className="h-1 bg-gradient-to-r from-primary-500 to-primary-600 opacity-0 group-hover:opacity-100 transition-opacity duration-200 rounded-b-lg" />
    </Link>
  );
};

export default MiniLeagueCard;
