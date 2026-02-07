import { useState } from 'react';

const LEAGUES = [
  { code: 'EPL', name: 'Premier League', color: 'bg-purple-500' },
  { code: 'LAL', name: 'La Liga', color: 'bg-red-500' },
  { code: 'SA', name: 'Serie A', color: 'bg-blue-500' },
  { code: 'BL', name: 'Bundesliga', color: 'bg-red-600' },
  { code: 'L1', name: 'Ligue 1', color: 'bg-blue-600' },
];

const LeagueFilters = ({ selectedLeagues = [], onLeagueToggle }) => {
  const [isExpanded, setIsExpanded] = useState(true);

  const isLeagueSelected = (code) => selectedLeagues.includes(code);

  return (
    <div className="border border-gray-200 dark:border-gray-800 rounded-lg overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 dark:bg-gray-800/50 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
      >
        <span className="font-semibold text-gray-900 dark:text-white">Leagues</span>
        <svg
          className={`w-5 h-5 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* League List */}
      {isExpanded && (
        <div className="p-2 space-y-1">
          {LEAGUES.map((league) => (
            <button
              key={league.code}
              onClick={() => onLeagueToggle(league.code)}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                isLeagueSelected(league.code)
                  ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400'
                  : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
              }`}
            >
              <div className={`w-3 h-3 rounded-full ${league.color}`}></div>
              <span className="text-sm font-medium">{league.name}</span>
              {isLeagueSelected(league.code) && (
                <svg className="w-4 h-4 ml-auto" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default LeagueFilters;
