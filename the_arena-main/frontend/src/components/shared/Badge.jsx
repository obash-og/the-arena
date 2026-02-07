const Badge = ({ 
  tier, 
  name, 
  icon, 
  size = 'md',
  showLabel = true,
  className = '' 
}) => {
  const tierColors = {
    bronze: 'bg-amber-700 text-amber-100 border-amber-600',
    silver: 'bg-gray-400 text-gray-900 border-gray-300',
    gold: 'bg-yellow-500 text-yellow-900 border-yellow-400',
    platinum: 'bg-cyan-400 text-cyan-900 border-cyan-300',
  };

  const sizes = {
    sm: 'w-6 h-6 text-xs',
    md: 'w-8 h-8 text-sm',
    lg: 'w-10 h-10 text-base',
    xl: 'w-12 h-12 text-lg',
  };

  const tierIcons = {
    bronze: '🥉',
    silver: '🥈',
    gold: '🥇',
    platinum: '💎',
  };

  const normalizedTier = tier?.toLowerCase() || 'bronze';
  const displayIcon = icon || tierIcons[normalizedTier];

  return (
    <div className={`inline-flex items-center gap-2 ${className}`}>
      <div 
        className={`${sizes[size]} rounded-full border-2 flex items-center justify-center ${tierColors[normalizedTier]} dark:opacity-90`}
        title={name || `${tier} badge`}
      >
        {displayIcon}
      </div>
      {showLabel && name && (
        <span className="text-sm font-medium text-text-light dark:text-text-dark">
          {name}
        </span>
      )}
    </div>
  );
};

export default Badge;
