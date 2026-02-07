/**
 * MobilePredictionList Component
 * 
 * Vertically scrollable game list optimized for mobile devices
 * with touch-friendly spacing and layout
 */

const MobilePredictionList = ({ games, predictions, onPredictionChange, disabled }) => {
  return (
    <div className="flex flex-col space-y-3 pb-24">
      {games.map((game, index) => (
        <div key={game.id} className="w-full">
          {/* Game card will be rendered here by parent */}
          {/* This component provides the container structure */}
        </div>
      ))}
      
      {games.length === 0 && (
        <div className="text-center py-12 text-gray-500 dark:text-gray-400">
          No games available for this game week
        </div>
      )}
    </div>
  );
};

export default MobilePredictionList;
