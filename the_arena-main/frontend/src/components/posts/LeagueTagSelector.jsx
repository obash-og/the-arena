const LeagueTagSelector = ({ selectedLeagues, onChange }) => {
  const leagues = [
    { code: 'EPL', name: 'English Premier League' },
    { code: 'LAL', name: 'La Liga' },
    { code: 'SA', name: 'Serie A' },
    { code: 'BL', name: 'Bundesliga' },
    { code: 'L1', name: 'Ligue 1' },
  ];

  const toggleLeague = (code) => {
    if (selectedLeagues.includes(code)) {
      onChange(selectedLeagues.filter(l => l !== code));
    } else {
      onChange([...selectedLeagues, code]);
    }
  };

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-text-light dark:text-text-dark">
        Tag Leagues (Optional)
      </label>
      <div className="flex flex-wrap gap-2">
        {leagues.map(league => (
          <button
            key={league.code}
            type="button"
            onClick={() => toggleLeague(league.code)}
            className={`px-3 py-1.5 text-sm rounded-full transition-colors ${
              selectedLeagues.includes(league.code)
                ? 'bg-primary-600 text-white dark:bg-primary-500'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600'
            }`}
          >
            {league.code}
          </button>
        ))}
      </div>
    </div>
  );
};

export default LeagueTagSelector;
