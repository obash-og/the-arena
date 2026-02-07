import GameCard from './GameCard';

const GamesList = ({ games, predictions, onPredictionChange, disabled }) => {
  // Group games by league
  const groupedGames = games.reduce((acc, game) => {
    const leagueCode = game.league?.code || game.league;
    if (!acc[leagueCode]) {
      acc[leagueCode] = [];
    }
    acc[leagueCode].push(game);
    return acc;
  }, {});

  const leagueNames = {
    'EPL': 'English Premier League',
    'LAL': 'La Liga',
    'SA': 'Serie A',
    'BL': 'Bundesliga',
    'L1': 'Ligue 1',
  };

  const leagueOrder = ['EPL', 'LAL', 'SA', 'BL', 'L1'];

  return (
    <div className="space-y-6">
      {leagueOrder.map((leagueCode) => {
        const leagueGames = groupedGames[leagueCode];
        
        if (!leagueGames || leagueGames.length === 0) {
          return null;
        }

        return (
          <div key={leagueCode} className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
              <span className="w-1 h-6 bg-blue-600 rounded mr-3"></span>
              {leagueNames[leagueCode] || leagueCode}
              <span className="ml-2 text-sm font-normal text-gray-500 dark:text-gray-400">
                ({leagueGames.length} {leagueGames.length === 1 ? 'game' : 'games'})
              </span>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {leagueGames.map((game) => (
                <GameCard
                  key={game.id}
                  game={game}
                  prediction={predictions[game.id]}
                  onPredictionChange={onPredictionChange}
                  disabled={disabled}
                />
              ))}
            </div>
          </div>
        );
      })}

      {Object.keys(groupedGames).length === 0 && (
        <div className="text-center py-12 text-gray-500 dark:text-gray-400">
          No games available for this game week
        </div>
      )}
    </div>
  );
};

export default GamesList;
