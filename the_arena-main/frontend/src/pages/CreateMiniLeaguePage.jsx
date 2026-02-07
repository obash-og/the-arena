import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import BasicLayout from '../components/layout/BasicLayout';
import Button from '../components/shared/Button';
import ErrorDisplay from '../components/shared/ErrorDisplay';
import GameSelectionList from '../components/predictions/GameSelectionList';
import useMiniLeagues from '../hooks/useMiniLeagues';
import usePageTitle from '../hooks/usePageTitle';
import { getCurrentGameWeek, getGameWeekGames } from '../services/apiHelpers';
import toast from '../utils/toast';

/**
 * CreateMiniLeaguePage Component
 * 
 * Allows users to create a new mini-league by:
 * - Entering league name (3-50 characters)
 * - Adding optional description
 * - Selecting 3-15 games from current GameWeek
 * 
 * On success, displays the generated league code with copy functionality
 * and redirects to the league detail page.
 * 
 * Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 2.1, 2.2
 */
const CreateMiniLeaguePage = () => {
  usePageTitle('Create Mini-League');

  const navigate = useNavigate();
  const { createLeague, isLoading } = useMiniLeagues();

  // Form state
  const [leagueName, setLeagueName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedGames, setSelectedGames] = useState([]);
  const [errors, setErrors] = useState({});

  // Games data
  const [availableGames, setAvailableGames] = useState([]);
  const [gameWeek, setGameWeek] = useState(null);
  const [loadingGames, setLoadingGames] = useState(true);
  const [gamesError, setGamesError] = useState(null);

  // Success state
  const [createdLeague, setCreatedLeague] = useState(null);
  const [showSuccess, setShowSuccess] = useState(false);

  useEffect(() => {
    fetchAvailableGames();
  }, []);

  const fetchAvailableGames = async () => {
    try {
      setLoadingGames(true);
      setGamesError(null);

      // Fetch current game week
      const gameWeekData = await getCurrentGameWeek();
      setGameWeek(gameWeekData);

      // Fetch games for the game week
      const gamesData = await getGameWeekGames(gameWeekData.id);
      setAvailableGames(gamesData);
    } catch (err) {
      console.error('Error fetching games:', err);
      setGamesError(err.message || 'Failed to load games. Please try again.');
    } finally {
      setLoadingGames(false);
    }
  };

  const handleGameToggle = (gameId) => {
    setSelectedGames((prev) => {
      if (prev.includes(gameId)) {
        return prev.filter((id) => id !== gameId);
      } else {
        return [...prev, gameId];
      }
    });

    // Clear game selection error when user selects games
    if (errors.games) {
      setErrors((prev) => ({ ...prev, games: null }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    // Validate league name
    if (!leagueName.trim()) {
      newErrors.name = 'League name is required';
    } else if (leagueName.trim().length < 3) {
      newErrors.name = 'League name must be at least 3 characters';
    } else if (leagueName.trim().length > 50) {
      newErrors.name = 'League name must not exceed 50 characters';
    }

    // Validate game selection
    if (selectedGames.length < 3) {
      newErrors.games = 'Please select at least 3 games';
    } else if (selectedGames.length > 15) {
      newErrors.games = 'Please select at most 15 games';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      // Scroll to first error
      const firstErrorElement = document.querySelector('[data-error="true"]');
      if (firstErrorElement) {
        firstErrorElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      toast.error('Please fix the errors in the form');
      return;
    }

    const result = await createLeague(
      leagueName.trim(),
      description.trim(),
      selectedGames
    );

    if (result.success) {
      setCreatedLeague(result.data);
      setShowSuccess(true);
      toast.success('Mini-league created successfully!');
    } else {
      // Handle field-specific errors
      if (result.fieldErrors) {
        const newErrors = {};
        if (result.fieldErrors.name) {
          newErrors.name = Array.isArray(result.fieldErrors.name) 
            ? result.fieldErrors.name[0] 
            : result.fieldErrors.name;
        }
        if (result.fieldErrors.selected_games) {
          newErrors.games = Array.isArray(result.fieldErrors.selected_games)
            ? result.fieldErrors.selected_games[0]
            : result.fieldErrors.selected_games;
        }
        if (result.fieldErrors.description) {
          newErrors.description = Array.isArray(result.fieldErrors.description)
            ? result.fieldErrors.description[0]
            : result.fieldErrors.description;
        }
        setErrors(newErrors);
        
        // Scroll to first error
        const firstErrorElement = document.querySelector('[data-error="true"]');
        if (firstErrorElement) {
          firstErrorElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
      
      // Show toast with retry option for network errors
      if (result.isRetryable) {
        toast.error(result.error, {
          action: {
            label: 'Retry',
            onClick: () => handleSubmit(e)
          }
        });
      } else {
        toast.error(result.error || 'Failed to create mini-league');
      }
    }
  };

  const handleCopyCode = async () => {
    if (createdLeague?.code) {
      try {
        await navigator.clipboard.writeText(createdLeague.code);
        toast.success('League code copied to clipboard!');
      } catch (err) {
        console.error('Failed to copy code:', err);
        toast.error('Failed to copy code');
      }
    }
  };

  const handleCopyLink = async () => {
    if (createdLeague?.code) {
      const inviteLink = `${window.location.origin}/mini-leagues/join?code=${createdLeague.code}`;
      try {
        await navigator.clipboard.writeText(inviteLink);
        toast.success('Invitation link copied to clipboard!');
      } catch (err) {
        console.error('Failed to copy link:', err);
        toast.error('Failed to copy link');
      }
    }
  };

  const handleViewLeague = () => {
    if (createdLeague?.id) {
      navigate(`/mini-leagues/${createdLeague.id}`);
    }
  };

  // Loading state for games
  if (loadingGames) {
    return (
      <BasicLayout>
        <div className="max-w-4xl mx-auto">
          <div className="mb-6">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              Create Mini-League
            </h1>
          </div>
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
          </div>
        </div>
      </BasicLayout>
    );
  }

  // Error state for games
  if (gamesError) {
    return (
      <BasicLayout>
        <div className="max-w-4xl mx-auto">
          <div className="mb-6">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              Create Mini-League
            </h1>
          </div>
          <ErrorDisplay
            error={gamesError}
            title="Failed to Load Games"
            onRetry={fetchAvailableGames}
            retryLabel="Try Again"
          />
          <div className="mt-4">
            <Button
              onClick={() => navigate('/mini-leagues')}
              variant="outline"
              size="md"
            >
              <svg
                className="w-5 h-5 mr-2 inline-block"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M10 19l-7-7m0 0l7-7m-7 7h18"
                />
              </svg>
              Back to My Leagues
            </Button>
          </div>
        </div>
      </BasicLayout>
    );
  }

  // Success state - Show league code and actions
  if (showSuccess && createdLeague) {
    return (
      <BasicLayout>
        <div className="max-w-4xl mx-auto">
          {/* Success Header */}
          <div className="text-center mb-8">
            <div className="w-20 h-20 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg
                className="w-10 h-10 text-green-600 dark:text-green-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              Mini-League Created!
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Your mini-league "{createdLeague.name}" has been created successfully
            </p>
          </div>

          {/* League Code Card */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 mb-6">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Share Your League Code
            </h2>
            
            {/* Code Display */}
            <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-6 mb-4 text-center">
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                League Code
              </p>
              <p className="text-4xl font-bold text-primary-600 dark:text-primary-400 tracking-wider mb-4">
                {createdLeague.code}
              </p>
              <Button
                onClick={handleCopyCode}
                variant="outline"
                size="md"
                className="w-full sm:w-auto"
              >
                <svg
                  className="w-5 h-5 mr-2 inline-block"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                  />
                </svg>
                Copy Code
              </Button>
            </div>

            {/* Invitation Link */}
            <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800">
              <p className="text-sm font-medium text-blue-900 dark:text-blue-300 mb-2">
                Invitation Link
              </p>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  readOnly
                  value={`${window.location.origin}/mini-leagues/join?code=${createdLeague.code}`}
                  className="flex-1 px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-900 dark:text-white"
                />
                <Button
                  onClick={handleCopyLink}
                  variant="primary"
                  size="sm"
                  className="w-full sm:w-auto"
                >
                  <svg
                    className="w-4 h-4 mr-2 inline-block"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                    />
                  </svg>
                  Copy Link
                </Button>
              </div>
            </div>
          </div>

          {/* League Info */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 mb-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              League Details
            </h3>
            <div className="space-y-3">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Name</p>
                <p className="text-base font-medium text-gray-900 dark:text-white">
                  {createdLeague.name}
                </p>
              </div>
              {description && (
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Description</p>
                  <p className="text-base text-gray-900 dark:text-white">
                    {description}
                  </p>
                </div>
              )}
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Selected Games</p>
                <p className="text-base font-medium text-gray-900 dark:text-white">
                  {selectedGames.length} {selectedGames.length === 1 ? 'game' : 'games'}
                </p>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-3">
            <Button
              onClick={handleViewLeague}
              variant="primary"
              size="lg"
              className="flex-1"
            >
              View League
            </Button>
            <Button
              onClick={() => navigate('/mini-leagues')}
              variant="outline"
              size="lg"
              className="flex-1"
            >
              My Leagues
            </Button>
          </div>

          {/* Help Text */}
          <div className="mt-6 text-center text-sm text-gray-600 dark:text-gray-400">
            <p>
              Share the league code or invitation link with friends to invite them to your mini-league.
            </p>
          </div>
        </div>
      </BasicLayout>
    );
  }

  // Form state - Create league form
  return (
    <BasicLayout>
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Create Mini-League
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Create a private league to compete with friends on selected games
          </p>
        </div>

        {/* Info Banner */}
        <div className="mb-6 bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800">
          <div className="flex items-start gap-3">
            <svg
              className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fillRule="evenodd"
                d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                clipRule="evenodd"
              />
            </svg>
            <div className="flex-1">
              <p className="text-sm text-blue-800 dark:text-blue-300">
                Select 3-15 games from Game Week {gameWeek?.week_number || ''} to create your mini-league. 
                Your predictions for these games will count toward the league standings.
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* League Name */}
          <div>
            <label
              htmlFor="leagueName"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
            >
              League Name <span className="text-red-500" aria-label="required">*</span>
            </label>
            <input
              type="text"
              id="leagueName"
              value={leagueName}
              onChange={(e) => {
                setLeagueName(e.target.value);
                if (errors.name) {
                  setErrors((prev) => ({ ...prev, name: null }));
                }
              }}
              placeholder="e.g., Friends League, Office Predictions"
              className={`w-full px-4 py-3 min-h-[48px] rounded-lg border ${
                errors.name
                  ? 'border-red-500 dark:border-red-500'
                  : 'border-gray-300 dark:border-gray-600'
              } bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400`}
              data-error={!!errors.name}
              maxLength={50}
              aria-invalid={errors.name ? 'true' : 'false'}
              aria-describedby={errors.name ? 'league-name-error' : 'league-name-help'}
            />
            {errors.name && (
              <p 
                id="league-name-error"
                className="mt-1 text-sm text-red-600 dark:text-red-400"
                role="alert"
              >
                {errors.name}
              </p>
            )}
            <p 
              id="league-name-help"
              className="mt-1 text-xs text-gray-500 dark:text-gray-400"
              aria-live="polite"
            >
              {leagueName.length}/50 characters
            </p>
          </div>

          {/* Description */}
          <div>
            <label
              htmlFor="description"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
            >
              Description <span className="text-gray-400">(Optional)</span>
            </label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add a description for your league..."
              rows={3}
              className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 resize-none"
              maxLength={200}
              aria-describedby="description-help"
            />
            <p 
              id="description-help"
              className="mt-1 text-xs text-gray-500 dark:text-gray-400"
              aria-live="polite"
            >
              {description.length}/200 characters
            </p>
          </div>

          {/* Game Selection */}
          <div data-error={!!errors.games}>
            <label 
              id="game-selection-label"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
            >
              Select Games <span className="text-red-500" aria-label="required">*</span>
            </label>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              Choose between 3 and 15 games for your mini-league
            </p>
            
            {errors.games && (
              <div 
                id="game-selection-error"
                className="mb-4 bg-red-50 dark:bg-red-900/20 rounded-lg p-3 border border-red-200 dark:border-red-800"
                role="alert"
              >
                <p className="text-sm text-red-600 dark:text-red-400">
                  {errors.games}
                </p>
              </div>
            )}

            <GameSelectionList
              availableGames={availableGames}
              selectedGames={selectedGames}
              onGameToggle={handleGameToggle}
              minGames={3}
              maxGames={15}
            />
          </div>

          {/* Submit Button */}
          <div className="flex flex-col sm:flex-row gap-3 pt-4">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={isLoading}
              disabled={isLoading}
              className="flex-1 min-h-[48px]"
              aria-label={isLoading ? 'Creating league, please wait' : 'Create league'}
            >
              Create League
            </Button>
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={() => navigate('/mini-leagues')}
              disabled={isLoading}
              className="flex-1 min-h-[48px]"
            >
              Cancel
            </Button>
          </div>
        </form>
      </div>
    </BasicLayout>
  );
};

export default CreateMiniLeaguePage;
