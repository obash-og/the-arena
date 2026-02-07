const LeaderboardTabs = ({ activeTab, onTabChange }) => {
  const tabs = [
    { id: 'global', label: 'Global', icon: '🌍' },
    { id: 'mini-leagues', label: 'Mini-Leagues', icon: '🏆' },
    { id: 'EPL', label: 'Premier League', icon: '🏴󠁧󠁢󠁥󠁮󠁧󠁿' },
    { id: 'LAL', label: 'La Liga', icon: '🇪🇸' },
    { id: 'SA', label: 'Serie A', icon: '🇮🇹' },
    { id: 'BL', label: 'Bundesliga', icon: '🇩🇪' },
    { id: 'L1', label: 'Ligue 1', icon: '🇫🇷' },
  ];

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow mb-6">
      <div className="flex overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={`flex-1 min-w-[120px] px-4 py-4 text-sm font-medium transition-colors ${
              activeTab === tab.id
                ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
            }`}
          >
            <span className="mr-2">{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </div>
    </div>
  );
};

export default LeaderboardTabs;
