import { useState, useMemo, useEffect } from 'react';
import { FiPlus, FiTrash2, FiAlertCircle, FiSave, FiCheck } from '../shared/Icons';
import { bulkUpdateGameSelection, getTeams, getVenues } from '../../services/managementApi';
import toast from '../../utils/toast';
import Loader from '../shared/Loader';
import Skeleton from '../shared/SkeletonLoader';

/**
 * GameSelectionInterface component
 * Interface to add games to game week with league distribution tracking
 * Prevents exceeding limits (15 total, 3 per league)
 */
const GameSelectionInterface = ({
  gameWeek,
  games = [],
  leagues = [],
  onAddGame,
  onRemoveGame,
}) => {
  // Ensure leagues is always an array
  const leaguesList = Array.isArray(leagues) ? leagues : [];
  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState({
    home_team_id: '',
    away_team_id: '',
    league_id: '',
    kickoff_time: '',
    venue_id: '',
  });
  const [errors, setErrors] = useState({});
  const [savingSelection, setSavingSelection] = useState(false);
  const [localSelectedGames, setLocalSelectedGames] = useState(new Set());
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // New state for teams and venues data
  const [teamsData, setTeamsData] = useState({}); // { leagueCode: [teams] }
  const [venuesData, setVenuesData] = useState({}); // { leagueCode: [venues] }
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState(null);

  // Initialize local selection from games prop
  // This runs whenever the games array reference changes
  useEffect(() => {
    const initialSelection = new Set(
      games.filter(g => g.is_selected_for_prediction).map(g => g.id)
    );
    setLocalSelectedGames(initialSelection);
    setHasUnsavedChanges(false);
  }, [games]);

  // Fetch teams and venues data on component mount
  // Data is cached for the session (component lifetime)
  useEffect(() => {
    const fetchTeamsAndVenues = async () => {
      setLoadingData(true);
      setDataError(null);

      try {
        // Fetch all teams and venues in parallel
        const [teamsResponse, venuesResponse] = await Promise.all([
          getTeams(),
          getVenues()
        ]);

        // Group teams by league code
        const teamsByLeague = teamsResponse.reduce((acc, team) => {
          const code = team.league_code;
          if (!acc[code]) {
            acc[code] = [];
          }
          acc[code].push(team);
          return acc;
        }, {});

        // Group venues by league code
        const venuesByLeague = venuesResponse.reduce((acc, venue) => {
          const code = venue.league_code;
          if (!acc[code]) {
            acc[code] = [];
          }
          acc[code].push(venue);
          return acc;
        }, {});

        setTeamsData(teamsByLeague);
        setVenuesData(venuesByLeague);
      } catch (error) {
        console.error('Failed to fetch teams and venues:', error);
        const errorMessage = error.response?.data?.detail || error.message || 'Failed to load teams and venues. Please try again.';
        setDataError(errorMessage);
        toast.error('Failed to load teams and venues data', 5000, {
          info: 'Click retry to load the data again'
        });
      } finally {
        setLoadingData(false);
      }
    };

    fetchTeamsAndVenues();
  }, []); // Empty dependency array ensures this runs only once on mount (session caching)

  // Retry function for data fetching
  const handleRetryDataFetch = () => {
    setDataError(null);
    setLoadingData(true);

    const fetchTeamsAndVenues = async () => {
      try {
        // Fetch all teams and venues in parallel
        const [teamsResponse, venuesResponse] = await Promise.all([
          getTeams(),
          getVenues()
        ]);

        // Group teams by league code
        const teamsByLeague = teamsResponse.reduce((acc, team) => {
          const code = team.league_code;
          if (!acc[code]) {
            acc[code] = [];
          }
          acc[code].push(team);
          return acc;
        }, {});

        // Group venues by league code
        const venuesByLeague = venuesResponse.reduce((acc, venue) => {
          const code = venue.league_code;
          if (!acc[code]) {
            acc[code] = [];
          }
          acc[code].push(venue);
          return acc;
        }, {});

        setTeamsData(teamsByLeague);
        setVenuesData(venuesByLeague);
        toast.success('Teams and venues loaded successfully');
      } catch (error) {
        console.error('Failed to fetch teams and venues:', error);
        const errorMessage = error.response?.data?.detail || error.message || 'Failed to load teams and venues. Please try again.';
        setDataError(errorMessage);
        toast.error('Failed to load teams and venues data', 5000, {
          info: 'Click retry to load the data again'
        });
      } finally {
        setLoadingData(false);
      }
    };

    fetchTeamsAndVenues();
  };

  // Calculate league distribution for ALL games
  const gamesByLeague = useMemo(() => {
    const distribution = games.reduce((acc, game) => {
      const leagueCode = game.league?.code || 'unknown';
      acc[leagueCode] = (acc[leagueCode] || 0) + 1;
      return acc;
    }, {});
    return distribution;
  }, [games]);

  // Calculate selected games distribution based on local state
  const selectedGamesByLeague = useMemo(() => {
    const distribution = games
      .filter(game => localSelectedGames.has(game.id))
      .reduce((acc, game) => {
        const leagueCode = game.league?.code || 'unknown';
        acc[leagueCode] = (acc[leagueCode] || 0) + 1;
        return acc;
      }, {});
    return distribution;
  }, [games, localSelectedGames]);

  const totalGames = games.length;
  const selectedGamesCount = localSelectedGames.size;
  const canSelectMore = selectedGamesCount < 15;

  const getLeagueStatus = (leagueCode) => {
    const count = selectedGamesByLeague[leagueCode] || 0;
    if (count >= 3) return 'full';
    if (count > 0) return 'partial';
    return 'empty';
  };

  const canSelectFromLeague = (leagueCode) => {
    return canSelectMore && (selectedGamesByLeague[leagueCode] || 0) < 3;
  };

  const handleToggleSelection = (game) => {
    if (gameWeek?.is_published) return;

    const newSelection = new Set(localSelectedGames);

    if (newSelection.has(game.id)) {
      // Deselect
      newSelection.delete(game.id);
    } else {
      // Check if we can select more
      if (newSelection.size >= 15) {
        toast.error('Maximum 15 games can be selected');
        return;
      }

      // Check league limit
      const leagueCode = game.league?.code;
      const leagueCount = games
        .filter(g => newSelection.has(g.id) && g.league?.code === leagueCode)
        .length;

      if (leagueCount >= 3) {
        toast.error(`Maximum 3 games from ${game.league?.name} can be selected`);
        return;
      }

      newSelection.add(game.id);
    }

    setLocalSelectedGames(newSelection);
    setHasUnsavedChanges(true);
  };

  const handleSaveSelection = async () => {
    if (!gameWeek || gameWeek.is_published) return;

    // Validate selection
    if (localSelectedGames.size !== 15) {
      toast.error(`Please select exactly 15 games (currently ${localSelectedGames.size} selected)`);
      return;
    }

    // Validate league distribution
    const leagueCounts = {};
    games.forEach(game => {
      if (localSelectedGames.has(game.id)) {
        const code = game.league?.code;
        leagueCounts[code] = (leagueCounts[code] || 0) + 1;
      }
    });

    const invalidLeagues = Object.entries(leagueCounts).filter(([_, count]) => count !== 3);
    if (invalidLeagues.length > 0 || Object.keys(leagueCounts).length !== 5) {
      toast.error('Each league must have exactly 3 selected games');
      return;
    }

    try {
      setSavingSelection(true);
      await bulkUpdateGameSelection(gameWeek.id, Array.from(localSelectedGames));
      toast.success('Game selection saved successfully');
      setHasUnsavedChanges(false);

      // Refresh games to get updated selection status
      if (window.location.reload) {
        // Trigger a refresh of the parent component
        window.dispatchEvent(new CustomEvent('refreshGames'));
      }
    } catch (error) {
      console.error('Failed to save selection:', error);
      toast.error(error.message || 'Failed to save game selection');
    } finally {
      setSavingSelection(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: null }));
    }
  };

  // Handle league change - clear team and venue selections
  const handleLeagueChange = (e) => {
    const { value } = e.target;
    setFormData((prev) => ({
      ...prev,
      league_id: value,
      home_team_id: '',
      away_team_id: '',
      venue_id: '',
    }));
    if (errors.league_id) {
      setErrors((prev) => ({ ...prev, league_id: null }));
    }
  };

  // Handle team selection change
  // When home team changes, restore previous home team to away dropdown options
  // When away team changes, restore previous away team to home dropdown options
  const handleTeamChange = (e) => {
    const { name, value } = e.target;

    // Update formData with selected team ID
    setFormData((prev) => ({ ...prev, [name]: value }));

    // Clear validation errors for changed field
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: null }));
    }

    // Note: Team restoration happens automatically through filtering in the render logic
    // The previous team becomes available in the opposite dropdown because we filter
    // based on the current selection, not the previous one
  };

  const validate = () => {
    const newErrors = {};

    // Validate league selection
    if (!formData.league_id) {
      newErrors.league_id = 'Please select a league from the dropdown';
    }

    // Validate home team selection
    if (!formData.home_team_id) {
      newErrors.home_team_id = 'Please select a home team from the dropdown';
    }

    // Validate away team selection
    if (!formData.away_team_id) {
      newErrors.away_team_id = 'Please select an away team from the dropdown';
    }

    // Validate that home and away teams are different
    // Convert to integers for comparison to handle both string and number types
    if (formData.home_team_id && formData.away_team_id) {
      const homeTeamId = parseInt(formData.home_team_id);
      const awayTeamId = parseInt(formData.away_team_id);

      if (homeTeamId === awayTeamId) {
        newErrors.away_team_id = 'Away team must be different from home team. Please select a different team from the dropdown.';
      }
    }

    // Validate kickoff time
    if (!formData.kickoff_time) {
      newErrors.kickoff_time = 'Kickoff time is required';
    }

    // Validate venue selection
    if (!formData.venue_id) {
      newErrors.venue_id = 'Please select a venue from the dropdown';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validate()) {
      return;
    }

    try {
      // Prepare game data with team IDs and venue ID
      const gameData = {
        game_week: gameWeek.id,
        league_id: parseInt(formData.league_id),
        home_team_id: parseInt(formData.home_team_id),
        away_team_id: parseInt(formData.away_team_id),
        venue_id: parseInt(formData.venue_id),
        kickoff_time: formData.kickoff_time,
      };

      await onAddGame(gameData);

      // Reset form
      setFormData({
        home_team_id: '',
        away_team_id: '',
        league_id: '',
        kickoff_time: '',
        venue_id: '',
      });
      setShowAddForm(false);
    } catch (error) {
      console.error('Failed to add game:', error);

      // Handle API errors gracefully
      if (error.response?.data) {
        const errorData = error.response.data;

        // Handle validation errors from backend
        if (errorData.home_team_id) {
          setErrors(prev => ({ ...prev, home_team_id: errorData.home_team_id }));
        }
        if (errorData.away_team_id) {
          setErrors(prev => ({ ...prev, away_team_id: errorData.away_team_id }));
        }
        if (errorData.venue_id) {
          setErrors(prev => ({ ...prev, venue_id: errorData.venue_id }));
        }
        if (errorData.league_id) {
          setErrors(prev => ({ ...prev, league_id: errorData.league_id }));
        }

        // Show generic error message if no specific field errors
        if (!errorData.home_team_id && !errorData.away_team_id && !errorData.venue_id && !errorData.league_id) {
          toast.error(errorData.detail || errorData.message || 'Failed to add game. Please check your inputs.');
        }
      } else if (error.message) {
        toast.error(error.message);
      } else {
        toast.error('An unexpected error occurred. Please try again.');
      }
    }
  };

  const LeagueDistributionCard = ({ league }) => {
    const totalCount = gamesByLeague[league.code] || 0;
    const selectedCount = selectedGamesByLeague[league.code] || 0;
    const status = getLeagueStatus(league.code);

    return (
      <div
        className={`p-4 rounded-lg border-2 ${
          status === 'full'
            ? 'border-green-500 bg-green-50 dark:bg-green-900/20'
            : status === 'partial'
            ? 'border-yellow-500 bg-yellow-50 dark:bg-yellow-900/20'
            : 'border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800'
        }`}
      >
        <div className="flex items-center justify-between mb-2">
          <span className="font-semibold text-gray-900 dark:text-white">
            {league.name}
          </span>
          <div className="text-right">
            <span
              className={`text-2xl font-bold ${
                status === 'full'
                  ? 'text-green-600 dark:text-green-400'
                  : status === 'partial'
                  ? 'text-yellow-600 dark:text-yellow-400'
                  : 'text-gray-400 dark:text-gray-500'
              }`}
            >
              {selectedCount}/3
            </span>
            <div className="text-xs text-gray-500 dark:text-gray-400">
              {totalCount} total
            </div>
          </div>
        </div>
        <div className="flex space-x-1">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className={`flex-1 h-2 rounded ${
                i <= selectedCount
                  ? 'bg-primary-500'
                  : 'bg-gray-200 dark:bg-gray-700'
              }`}
            />
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Screen reader announcements */}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {loadingData && "Loading teams and venues data"}
        {dataError && `Error: ${dataError}`}
        {!loadingData && !dataError && Object.keys(teamsData).length > 0 && "Teams and venues loaded successfully"}
        {hasUnsavedChanges && `${selectedGamesCount} games selected. You have unsaved changes.`}
        {selectedGamesCount === 15 && "All 15 games selected. Ready to publish!"}
      </div>

      {/* Overall Progress */}
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Selected for Predictions
              </h3>
              <span
                className={`text-3xl font-bold ${
                  selectedGamesCount === 15
                    ? 'text-green-600 dark:text-green-400'
                    : 'text-gray-900 dark:text-white'
                }`}
              >
                {selectedGamesCount}/15
              </span>
            </div>

            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3 mb-2">
              <div
                className={`h-3 rounded-full transition-all ${
                  selectedGamesCount === 15 ? 'bg-green-500' : 'bg-primary-500'
                }`}
                style={{ width: `${(selectedGamesCount / 15) * 100}%` }}
              />
            </div>

            {selectedGamesCount === 15 ? (
              <div className="flex items-start space-x-2 text-sm text-green-700 dark:text-green-400">
                <FiAlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                <span>
                  All 15 games selected. Ready to publish!
                </span>
              </div>
            ) : (
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Select games using checkboxes below. You need exactly 15 games (3 per league).
              </p>
            )}
          </div>

          <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Total Games Added
              </span>
              <span className="text-lg font-semibold text-gray-900 dark:text-white">
                {totalGames}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* League Distribution */}
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          League Distribution
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {leaguesList
            .filter((l) =>
              ['EPL', 'LAL', 'SA', 'BL', 'L1'].includes(
                l.code
              )
            )
            .map((league) => (
              <LeagueDistributionCard key={league.code} league={league} />
            ))}
        </div>
      </div>

      {/* Data Error Display */}
      {dataError && (
        <div className="bg-red-50 dark:bg-red-900/20 rounded-lg border-2 border-red-400 dark:border-red-600 p-4">
          <div className="flex flex-col space-y-3">
            <div className="flex items-start space-x-3">
              <FiAlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <h4 className="text-sm font-semibold text-red-800 dark:text-red-300 mb-1">
                  Failed to Load Data
                </h4>
                <p className="text-sm text-red-700 dark:text-red-400">
                  {dataError}
                </p>
                <p className="text-xs text-red-600 dark:text-red-500 mt-2">
                  The form cannot be used until teams and venues data is loaded successfully.
                </p>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                onClick={handleRetryDataFetch}
                disabled={loadingData}
                aria-label={loadingData ? 'Retrying to load teams and venues' : 'Retry loading teams and venues'}
                className="px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {loadingData ? 'Retrying...' : 'Retry'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Game Button/Form */}
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
        {loadingData && !showAddForm ? (
          /* Skeleton UI for form during initial load */
          <div className="space-y-4">
            <Skeleton className="h-6 w-32" />
            <div className="grid grid-cols-2 gap-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
            <Skeleton className="h-10 w-full" />
            <div className="grid grid-cols-2 gap-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
            <div className="flex justify-end space-x-3">
              <Skeleton className="h-10 w-20" />
              <Skeleton className="h-10 w-24" />
            </div>
          </div>
        ) : !showAddForm ? (
          <button
            onClick={() => setShowAddForm(true)}
            disabled={gameWeek?.is_published || loadingData || dataError}
            aria-label={loadingData ? 'Loading data' : 'Open form to add a new game'}
            className="w-full flex items-center justify-center px-4 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <FiPlus className="w-5 h-5 mr-2" />
            {loadingData ? 'Loading data...' : 'Add Game'}
          </button>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <h4 className="text-lg font-semibold text-gray-900 dark:text-white">
              Add New Game
            </h4>

            {/* General form error display */}
            {Object.keys(errors).length > 0 && (
              <div className="bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-400 dark:border-red-600 p-3">
                <div className="flex items-start space-x-2">
                  <FiAlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <h5 className="text-sm font-semibold text-red-800 dark:text-red-300 mb-1">
                      Please fix the following errors:
                    </h5>
                    <ul className="text-sm text-red-700 dark:text-red-400 list-disc list-inside space-y-1">
                      {Object.entries(errors).map(([field, message]) => (
                        <li key={field}>{message}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                League *
              </label>
              <select
                name="league_id"
                value={formData.league_id}
                onChange={handleLeagueChange}
                aria-label="Select league"
                aria-describedby={errors.league_id ? "league-error" : undefined}
                aria-invalid={errors.league_id ? "true" : "false"}
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 dark:bg-gray-700 dark:text-white ${
                  errors.league_id
                    ? 'border-red-500 dark:border-red-500 focus:ring-red-500'
                    : 'border-gray-300 dark:border-gray-600 focus:ring-primary-500'
                }`}
              >
                <option value="">Select a league</option>
                {leaguesList
                  .filter((l) =>
                    ['EPL', 'LAL', 'SA', 'BL', 'L1'].includes(
                      l.code
                    )
                  )
                  .map((league) => (
                    <option
                      key={league.id}
                      value={league.id}
                    >
                      {league.name} ({gamesByLeague[league.code] || 0} games)
                    </option>
                  ))}
              </select>
              {errors.league_id && (
                <p id="league-error" className="mt-1 text-sm text-red-600 dark:text-red-400 flex items-start space-x-1">
                  <FiAlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>{errors.league_id}</span>
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Home Team *
                </label>
                <div className="relative">
                  <select
                    name="home_team_id"
                    value={formData.home_team_id}
                    onChange={handleTeamChange}
                    disabled={!formData.league_id || loadingData}
                    aria-label="Select home team"
                    aria-describedby={errors.home_team_id ? "home-team-error" : undefined}
                    aria-invalid={errors.home_team_id ? "true" : "false"}
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed ${
                      errors.home_team_id
                        ? 'border-red-500 dark:border-red-500 focus:ring-red-500'
                        : 'border-gray-300 dark:border-gray-600 focus:ring-primary-500'
                    }`}
                  >
                    <option value="">
                      {!formData.league_id
                        ? 'Select a league first'
                        : loadingData
                        ? 'Loading teams...'
                        : 'Select home team'}
                    </option>
                    {formData.league_id && !loadingData && (() => {
                      const selectedLeague = leaguesList.find(l => l.id === parseInt(formData.league_id));
                      const leagueCode = selectedLeague?.code;
                      const availableTeams = leagueCode ? (teamsData[leagueCode] || []) : [];
                      // Filter out the away team from home team options
                      return availableTeams
                        .filter(team => team.id !== parseInt(formData.away_team_id))
                        .map(team => (
                          <option key={team.id} value={team.id}>
                            {team.name}
                          </option>
                        ));
                    })()}
                  </select>
                  {loadingData && formData.league_id && (
                    <div className="absolute right-8 top-1/2 transform -translate-y-1/2 pointer-events-none">
                      <Loader size="sm" color="gray" />
                    </div>
                  )}
                </div>
                {errors.home_team_id && (
                  <p id="home-team-error" className="mt-1 text-sm text-red-600 dark:text-red-400 flex items-start space-x-1">
                    <FiAlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <span>{errors.home_team_id}</span>
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Away Team *
                </label>
                <div className="relative">
                  <select
                    name="away_team_id"
                    value={formData.away_team_id}
                    onChange={handleTeamChange}
                    disabled={!formData.league_id || loadingData}
                    aria-label="Select away team"
                    aria-describedby={errors.away_team_id ? "away-team-error" : undefined}
                    aria-invalid={errors.away_team_id ? "true" : "false"}
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed ${
                      errors.away_team_id
                        ? 'border-red-500 dark:border-red-500 focus:ring-red-500'
                        : 'border-gray-300 dark:border-gray-600 focus:ring-primary-500'
                    }`}
                  >
                    <option value="">
                      {!formData.league_id
                        ? 'Select a league first'
                        : loadingData
                        ? 'Loading teams...'
                        : 'Select away team'}
                    </option>
                    {formData.league_id && !loadingData && (() => {
                      const selectedLeague = leaguesList.find(l => l.id === parseInt(formData.league_id));
                      const leagueCode = selectedLeague?.code;
                      const availableTeams = leagueCode ? (teamsData[leagueCode] || []) : [];
                      // Filter out the home team from away team options
                      return availableTeams
                        .filter(team => team.id !== parseInt(formData.home_team_id))
                        .map(team => (
                          <option key={team.id} value={team.id}>
                            {team.name}
                          </option>
                        ));
                    })()}
                  </select>
                  {loadingData && formData.league_id && (
                    <div className="absolute right-8 top-1/2 transform -translate-y-1/2 pointer-events-none">
                      <Loader size="sm" color="gray" />
                    </div>
                  )}
                </div>
                {errors.away_team_id && (
                  <p id="away-team-error" className="mt-1 text-sm text-red-600 dark:text-red-400 flex items-start space-x-1">
                    <FiAlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <span>{errors.away_team_id}</span>
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Kickoff Time *
                </label>
                <input
                  type="datetime-local"
                  name="kickoff_time"
                  value={formData.kickoff_time}
                  onChange={handleChange}
                  aria-label="Select kickoff time"
                  aria-describedby={errors.kickoff_time ? "kickoff-time-error" : undefined}
                  aria-invalid={errors.kickoff_time ? "true" : "false"}
                  className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 dark:bg-gray-700 dark:text-white ${
                    errors.kickoff_time
                      ? 'border-red-500 dark:border-red-500 focus:ring-red-500'
                      : 'border-gray-300 dark:border-gray-600 focus:ring-primary-500'
                  }`}
                />
                {errors.kickoff_time && (
                  <p id="kickoff-time-error" className="mt-1 text-sm text-red-600 dark:text-red-400 flex items-start space-x-1">
                    <FiAlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <span>{errors.kickoff_time}</span>
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Venue *
                </label>
                <div className="relative">
                  <select
                    name="venue_id"
                    value={formData.venue_id}
                    onChange={handleChange}
                    disabled={!formData.league_id || loadingData}
                    aria-label="Select venue"
                    aria-describedby={errors.venue_id ? "venue-error" : undefined}
                    aria-invalid={errors.venue_id ? "true" : "false"}
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed ${
                      errors.venue_id
                        ? 'border-red-500 dark:border-red-500 focus:ring-red-500'
                        : 'border-gray-300 dark:border-gray-600 focus:ring-primary-500'
                    }`}
                  >
                    <option value="">
                      {!formData.league_id
                        ? 'Select a league first'
                        : loadingData
                        ? 'Loading venues...'
                        : 'Select venue'}
                    </option>
                    {formData.league_id && !loadingData && (() => {
                      const selectedLeague = leaguesList.find(l => l.id === parseInt(formData.league_id));
                      const leagueCode = selectedLeague?.code;
                      const availableVenues = leagueCode ? (venuesData[leagueCode] || []) : [];
                      return availableVenues.map(venue => (
                        <option key={venue.id} value={venue.id}>
                          {venue.home_team_name
                            ? `${venue.name} (${venue.home_team_name})`
                            : venue.name}
                        </option>
                      ));
                    })()}
                  </select>
                  {loadingData && formData.league_id && (
                    <div className="absolute right-8 top-1/2 transform -translate-y-1/2 pointer-events-none">
                      <Loader size="sm" color="gray" />
                    </div>
                  )}
                </div>
                {errors.venue_id && (
                  <p id="venue-error" className="mt-1 text-sm text-red-600 dark:text-red-400 flex items-start space-x-1">
                    <FiAlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <span>{errors.venue_id}</span>
                  </p>
                )}
              </div>
            </div>

            <div className="flex justify-end space-x-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowAddForm(false);
                  setFormData({
                    home_team_id: '',
                    away_team_id: '',
                    league_id: '',
                    kickoff_time: '',
                    venue_id: '',
                  });
                  setErrors({});
                }}
                aria-label="Cancel adding game"
                className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loadingData || dataError}
                aria-label={loadingData ? 'Loading data' : dataError ? 'Cannot submit while data is unavailable' : 'Submit and add game'}
                className="px-4 py-2 text-sm font-medium text-white bg-primary-600 border border-transparent rounded-md hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
                title={loadingData ? 'Loading data...' : dataError ? 'Cannot submit while data is unavailable' : 'Add game'}
              >
                {loadingData ? 'Loading...' : 'Add Game'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Save Selection Button */}
      {hasUnsavedChanges && !gameWeek?.is_published && (
        <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border-2 border-yellow-400 dark:border-yellow-600 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <FiAlertCircle className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
              <span className="text-sm font-medium text-yellow-800 dark:text-yellow-300">
                You have unsaved changes to game selection
              </span>
            </div>
            <button
              onClick={handleSaveSelection}
              disabled={savingSelection || selectedGamesCount !== 15}
              aria-label={savingSelection ? 'Saving game selection' : `Save selection of ${selectedGamesCount} games`}
              className="flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <FiSave className="w-4 h-4 mr-2" />
              {savingSelection ? 'Saving...' : 'Save Selection'}
            </button>
          </div>
        </div>
      )}

      {/* Games List */}
      {games.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Added Games ({games.length})
            </h3>
            {!gameWeek?.is_published && (
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Check games to include in predictions
              </p>
            )}
          </div>
          <div className="divide-y divide-gray-200 dark:divide-gray-700">
            {games.map((game) => {
              const isSelected = localSelectedGames.has(game.id);
              const leagueCode = game.league?.code;
              const canSelect = !isSelected && canSelectFromLeague(leagueCode);

              return (
                <div
                  key={game.id}
                  className={`px-6 py-4 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700 ${
                    isSelected ? 'bg-primary-50 dark:bg-primary-900/10' : ''
                  }`}
                >
                  {!gameWeek?.is_published && (
                    <div className="mr-4">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleToggleSelection(game)}
                        disabled={!isSelected && !canSelect}
                        aria-label={`${isSelected ? 'Deselect' : 'Select'} ${game.home_team} vs ${game.away_team} for predictions`}
                        aria-describedby={`game-${game.id}-details`}
                        className="w-5 h-5 text-primary-600 border-gray-300 rounded focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed"
                        title={
                          isSelected
                            ? 'Deselect this game'
                            : canSelect
                            ? 'Select for predictions'
                            : 'Cannot select (limit reached)'
                        }
                      />
                    </div>
                  )}
                  <div className="flex-1">
                    <div className="flex items-center space-x-2">
                      <div className="font-medium text-gray-900 dark:text-white">
                        {game.home_team} vs {game.away_team}
                      </div>
                      {isSelected && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-primary-100 text-primary-800 dark:bg-primary-900 dark:text-primary-200">
                          <FiCheck className="w-3 h-3 mr-1" />
                          Selected
                        </span>
                      )}
                    </div>
                    <div id={`game-${game.id}-details`} className="text-sm text-gray-500 dark:text-gray-400">
                      {game.league?.name} • {game.venue} •{' '}
                      {new Date(game.kickoff_time).toLocaleString()}
                    </div>
                  </div>
                  {!gameWeek?.is_published && (
                    <button
                      onClick={() => onRemoveGame(game.id)}
                      aria-label={`Remove ${game.home_team} vs ${game.away_team} from game week`}
                      className="ml-4 text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300"
                      title="Remove game"
                    >
                      <FiTrash2 className="w-5 h-5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default GameSelectionInterface;
