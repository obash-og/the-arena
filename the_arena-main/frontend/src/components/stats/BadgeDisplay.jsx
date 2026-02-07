import Badge from '../shared/Badge';

const BadgeDisplay = ({ currentBadge, totalPoints, loading }) => {
  const badgeTiers = [
    { name: 'Bronze Expert', points: 100, tier: 'bronze' },
    { name: 'Silver Expert', points: 500, tier: 'silver' },
    { name: 'Gold Master', points: 1000, tier: 'gold' },
    { name: 'Platinum Oracle', points: 2500, tier: 'platinum' },
  ];

  // Normalize badge tier for comparison (handle both "Bronze Expert" and "bronze" formats)
  const normalizeBadgeTier = (badge) => {
    if (!badge) return null;
    const lowerBadge = badge.toLowerCase();
    if (lowerBadge.includes('bronze')) return 'bronze';
    if (lowerBadge.includes('silver')) return 'silver';
    if (lowerBadge.includes('gold')) return 'gold';
    if (lowerBadge.includes('platinum')) return 'platinum';
    return null;
  };

  // Determine current badge from points if not provided
  const determineCurrentBadge = () => {
    if (currentBadge) return currentBadge;
    
    // Find the highest badge earned based on points
    for (let i = badgeTiers.length - 1; i >= 0; i--) {
      if (totalPoints >= badgeTiers[i].points) {
        return badgeTiers[i].tier;
      }
    }
    return null;
  };

  const effectiveCurrentBadge = determineCurrentBadge();

  const getCurrentBadgeIndex = () => {
    if (!effectiveCurrentBadge) return -1;
    const normalizedCurrent = normalizeBadgeTier(effectiveCurrentBadge);
    return badgeTiers.findIndex(b => b.tier === normalizedCurrent);
  };

  const getNextBadge = () => {
    const currentIndex = getCurrentBadgeIndex();
    if (currentIndex === -1) {
      // No badge yet, return first badge
      return badgeTiers[0];
    }
    if (currentIndex === badgeTiers.length - 1) {
      // Max badge achieved
      return null;
    }
    return badgeTiers[currentIndex + 1];
  };

  const getProgress = () => {
    const currentIndex = getCurrentBadgeIndex();
    const nextBadge = getNextBadge();

    if (!nextBadge) {
      // Max badge achieved
      return {
        current: totalPoints,
        target: totalPoints,
        percentage: 100,
        pointsToGo: 0,
        nextBadge: null,
      };
    }

    if (currentIndex === -1) {
      // No badge yet, progress to first badge
      const percentage = Math.min((totalPoints / nextBadge.points) * 100, 100);
      const pointsToGo = Math.max(nextBadge.points - totalPoints, 0);
      
      return {
        current: totalPoints,
        target: nextBadge.points,
        percentage,
        pointsToGo,
        nextBadge,
      };
    }

    // Has a badge, progress to next badge
    const currentBadgePoints = badgeTiers[currentIndex].points;
    const pointsInCurrentTier = totalPoints - currentBadgePoints;
    const tierRange = nextBadge.points - currentBadgePoints;
    const percentage = Math.min((pointsInCurrentTier / tierRange) * 100, 100);
    const pointsToGo = Math.max(nextBadge.points - totalPoints, 0);

    return {
      current: totalPoints,
      target: nextBadge.points,
      percentage,
      pointsToGo,
      nextBadge,
    };
  };

  if (loading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-300 dark:bg-gray-700 rounded w-32 mb-4"></div>
          <div className="flex items-center justify-center py-8">
            <div className="h-32 w-32 bg-gray-300 dark:bg-gray-700 rounded-full"></div>
          </div>
        </div>
      </div>
    );
  }

  const progress = getProgress();

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
      <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6">
        Badge Progress
      </h2>

      {/* Current Badge */}
      <div className="flex flex-col items-center mb-6">
        {effectiveCurrentBadge ? (
          <>
            <Badge tier={effectiveCurrentBadge} size="xl" />
            <p className="mt-4 text-lg font-semibold text-gray-900 dark:text-white">
              {badgeTiers.find(b => b.tier === normalizeBadgeTier(effectiveCurrentBadge))?.name || effectiveCurrentBadge}
            </p>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Current Badge
            </p>
          </>
        ) : (
          <>
            <div className="w-32 h-32 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center">
              <span className="text-4xl">🏆</span>
            </div>
            <p className="mt-4 text-lg font-semibold text-gray-900 dark:text-white">
              No Badge Yet
            </p>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Start predicting to earn badges!
            </p>
          </>
        )}
      </div>

      {/* Progress to Next Badge */}
      {progress.nextBadge && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600 dark:text-gray-400">
              Next Badge:
            </span>
            <span className="font-semibold text-gray-900 dark:text-white">
              {progress.nextBadge.name}
            </span>
          </div>

          {/* Progress Bar */}
          <div>
            <div className="flex items-center justify-between text-xs text-gray-600 dark:text-gray-400 mb-1">
              <span>{progress.current} points</span>
              <span>{progress.target} points</span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3 overflow-hidden">
              <div
                className="bg-gradient-to-r from-blue-500 to-blue-600 h-3 rounded-full transition-all duration-500"
                style={{ width: `${Math.min(progress.percentage, 100)}%` }}
              ></div>
            </div>
            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1 text-center">
              {progress.pointsToGo > 0 ? `${progress.pointsToGo} points to go` : 'Badge earned!'}
            </p>
          </div>
        </div>
      )}

      {!progress.nextBadge && effectiveCurrentBadge && (
        <div className="text-center p-4 bg-gradient-to-r from-yellow-50 to-orange-50 dark:from-yellow-900/20 dark:to-orange-900/20 rounded-lg">
          <p className="text-sm font-semibold text-yellow-800 dark:text-yellow-300">
            🎉 Maximum Badge Achieved!
          </p>
          <p className="text-xs text-yellow-700 dark:text-yellow-400 mt-1">
            You've reached the highest tier
          </p>
        </div>
      )}

      {/* All Badges */}
      <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
        <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
          All Badges
        </h3>
        <div className="grid grid-cols-2 gap-3">
          {badgeTiers.map((badge) => {
            const isEarned = totalPoints >= badge.points;
            const normalizedCurrent = normalizeBadgeTier(effectiveCurrentBadge);
            const isCurrent = normalizedCurrent === badge.tier;

            return (
              <div
                key={badge.name}
                className={`p-3 rounded-lg border-2 transition-all ${
                  isCurrent
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                    : isEarned
                    ? 'border-green-500 bg-green-50 dark:bg-green-900/20'
                    : 'border-gray-200 dark:border-gray-700 opacity-50'
                }`}
              >
                <div className="flex flex-col items-center">
                  <Badge tier={badge.tier} size="sm" />
                  <p className="text-xs font-medium text-gray-900 dark:text-white mt-2 text-center">
                    {badge.tier.charAt(0).toUpperCase() + badge.tier.slice(1)}
                  </p>
                  <p className="text-xs text-gray-600 dark:text-gray-400">
                    {badge.points} pts
                  </p>
                  {isEarned && (
                    <span className="text-xs text-green-600 dark:text-green-400 mt-1">
                      ✓ Earned
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default BadgeDisplay;
