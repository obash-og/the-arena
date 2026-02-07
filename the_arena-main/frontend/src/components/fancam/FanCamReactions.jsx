const FanCamReactions = ({ contentId, onReact }) => {
  const reactions = [
    { type: 'fire', emoji: '🔥', label: 'Fire' },
    { type: 'heart', emoji: '❤️', label: 'Heart' },
    { type: 'laugh', emoji: '😂', label: 'Laugh' },
    { type: 'wow', emoji: '😮', label: 'Wow' },
    { type: 'sad', emoji: '😢', label: 'Sad' },
  ];

  return (
    <div className="flex items-center justify-around bg-gray-50 dark:bg-gray-700 rounded-lg p-2">
      {reactions.map((reaction) => (
        <button
          key={reaction.type}
          onClick={() => onReact(reaction.type)}
          className="flex flex-col items-center space-y-1 p-2 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
          aria-label={`React with ${reaction.label}`}
        >
          <span className="text-2xl">{reaction.emoji}</span>
          <span className="text-xs text-gray-600 dark:text-gray-300">
            {reaction.label}
          </span>
        </button>
      ))}
    </div>
  );
};

export default FanCamReactions;
