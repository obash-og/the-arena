import { useState, useMemo } from 'react';
import { FiEdit2, FiTrash2, FiCheck, FiX, FiEye, FiChevronUp, FiChevronDown } from '../shared/Icons';

/**
 * GameWeekManagementTable component
 * Displays game weeks with management actions, filtering, and sorting
 */
const GameWeekManagementTable = ({
  gameWeeks,
  onEdit,
  onDelete,
  onPublish,
  onUnpublish,
  onViewGames,
}) => {
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterSeason, setFilterSeason] = useState('all');
  const [sortField, setSortField] = useState('week_number');
  const [sortDirection, setSortDirection] = useState('desc');

  const getStatusBadge = (gameWeek) => {
    if (gameWeek.is_completed) {
      return (
        <span className="px-2 py-1 text-xs font-medium rounded-full
          bg-gray-100 text-gray-800 dark:bg-gray-700
          dark:text-gray-300">
          Completed
        </span>
      );
    }
    if (gameWeek.is_published) {
      return (
        <span className="px-2 py-1 text-xs font-medium rounded-full
          bg-green-100 text-green-800 dark:bg-green-900
          dark:text-green-300">
          Published
        </span>
      );
    }
    return (
      <span className="px-2 py-1 text-xs font-medium rounded-full
        bg-yellow-100 text-yellow-800 dark:bg-yellow-900
        dark:text-yellow-300">
        Draft
      </span>
    );
  };

  const isCurrentGameWeek = (gameWeek) => {
    const now = new Date();
    const deadline = new Date(gameWeek.prediction_deadline);
    const endDate = new Date(gameWeek.end_date);
    return gameWeek.is_published && !gameWeek.is_completed && now < deadline && now < endDate;
  };

  const formatDeadline = (deadline) => {
    const date = new Date(deadline);
    const now = new Date();
    const diffMs = date - now;
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);

    if (diffMs < 0) {
      return { text: 'Passed', color: 'text-red-600 dark:text-red-400' };
    } else if (diffHours < 2) {
      return { text: `${Math.floor(diffMs / (1000 * 60))}m left`, color: 'text-red-600 dark:text-red-400' };
    } else if (diffHours < 24) {
      return { text: `${diffHours}h left`, color: 'text-orange-600 dark:text-orange-400' };
    } else if (diffDays < 7) {
      return { text: `${diffDays}d left`, color: 'text-yellow-600 dark:text-yellow-400' };
    } else {
      return { text: date.toLocaleDateString(), color: 'text-gray-600 dark:text-gray-400' };
    }
  };

  const uniqueSeasons = useMemo(() => {
    return [...new Set(gameWeeks.map(gw => gw.season))].sort().reverse();
  }, [gameWeeks]);

  const filteredAndSortedGameWeeks = useMemo(() => {
    let filtered = gameWeeks;

    // Apply status filter
    if (filterStatus !== 'all') {
      filtered = filtered.filter(gw => {
        if (filterStatus === 'draft') return !gw.is_published;
        if (filterStatus === 'published') return gw.is_published && !gw.is_completed;
        if (filterStatus === 'completed') return gw.is_completed;
        if (filterStatus === 'current') return isCurrentGameWeek(gw);
        return true;
      });
    }

    // Apply season filter
    if (filterSeason !== 'all') {
      filtered = filtered.filter(gw => gw.season === filterSeason);
    }

    // Apply sorting
    const sorted = [...filtered].sort((a, b) => {
      let aVal, bVal;

      switch (sortField) {
        case 'week_number':
          aVal = a.week_number;
          bVal = b.week_number;
          break;
        case 'deadline':
          aVal = new Date(a.prediction_deadline);
          bVal = new Date(b.prediction_deadline);
          break;
        case 'start_date':
          aVal = new Date(a.start_date);
          bVal = new Date(b.start_date);
          break;
        case 'season':
          aVal = a.season;
          bVal = b.season;
          break;
        default:
          return 0;
      }

      if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });

    return sorted;
  }, [gameWeeks, filterStatus, filterSeason, sortField, sortDirection]);

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  const SortIcon = ({ field }) => {
    if (sortField !== field) return null;
    return sortDirection === 'asc' ? 
      <FiChevronUp className="w-4 h-4 inline ml-1" /> : 
      <FiChevronDown className="w-4 h-4 inline ml-1" />;
  };

  return (
    <div>
      {/* Filters */}
      <div className="mb-4 flex flex-wrap gap-4 px-6 py-4 bg-gray-50 dark:bg-gray-800 rounded-t-lg">
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Status:
          </label>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 
              rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white
              focus:ring-2 focus:ring-primary-500"
          >
            <option value="all">All</option>
            <option value="current">Current</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="completed">Completed</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Season:
          </label>
          <select
            value={filterSeason}
            onChange={(e) => setFilterSeason(e.target.value)}
            className="px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 
              rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white
              focus:ring-2 focus:ring-primary-500"
          >
            <option value="all">All Seasons</option>
            {uniqueSeasons.map(season => (
              <option key={season} value={season}>{season}</option>
            ))}
          </select>
        </div>

        <div className="ml-auto text-sm text-gray-600 dark:text-gray-400 flex items-center">
          Showing {filteredAndSortedGameWeeks.length} of {gameWeeks.length} game weeks
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
          <thead className="bg-gray-50 dark:bg-gray-800">
            <tr>
              <th 
                onClick={() => handleSort('week_number')}
                className="px-6 py-3 text-left text-xs font-medium
                  text-gray-500 dark:text-gray-400 uppercase tracking-wider cursor-pointer
                  hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                Week <SortIcon field="week_number" />
              </th>
              <th 
                onClick={() => handleSort('season')}
                className="px-6 py-3 text-left text-xs font-medium
                  text-gray-500 dark:text-gray-400 uppercase tracking-wider cursor-pointer
                  hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                Season <SortIcon field="season" />
              </th>
              <th 
                onClick={() => handleSort('start_date')}
                className="px-6 py-3 text-left text-xs font-medium
                  text-gray-500 dark:text-gray-400 uppercase tracking-wider cursor-pointer
                  hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                Dates <SortIcon field="start_date" />
              </th>
              <th 
                onClick={() => handleSort('deadline')}
                className="px-6 py-3 text-left text-xs font-medium
                  text-gray-500 dark:text-gray-400 uppercase tracking-wider cursor-pointer
                  hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                Deadline <SortIcon field="deadline" />
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium
                text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Games
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium
                text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium
                text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-gray-900 divide-y
            divide-gray-200 dark:divide-gray-700">
            {filteredAndSortedGameWeeks.map((gameWeek) => {
              const isCurrent = isCurrentGameWeek(gameWeek);
              const deadlineInfo = formatDeadline(gameWeek.prediction_deadline);
              
              return (
              <tr 
                key={gameWeek.id} 
                className={`hover:bg-gray-50 dark:hover:bg-gray-800 ${
                  isCurrent ? 'bg-blue-50 dark:bg-blue-900/20' : ''
                }`}
              >
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-gray-900 dark:text-white">
                      Week {gameWeek.week_number}
                    </span>
                    {isCurrent && (
                      <span className="px-2 py-0.5 text-xs font-bold rounded-full
                        bg-blue-600 text-white animate-pulse">
                        CURRENT
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm
                  text-gray-900 dark:text-white">
                  {gameWeek.season}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm
                  text-gray-500 dark:text-gray-400">
                  {new Date(gameWeek.start_date).toLocaleDateString()} -{' '}
                  {new Date(gameWeek.end_date).toLocaleDateString()}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex flex-col">
                    <span className={`text-sm font-medium ${deadlineInfo.color}`}>
                      {deadlineInfo.text}
                    </span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {new Date(gameWeek.prediction_deadline).toLocaleString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </span>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex flex-col text-sm">
                    <span className="font-medium text-gray-900 dark:text-white">
                      {gameWeek.selected_games_count || 0}/15 selected
                    </span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {gameWeek.games_count || 0} total
                    </span>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {getStatusBadge(gameWeek)}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  <div className="flex justify-end space-x-2">
                    <button
                      onClick={() => onViewGames(gameWeek)}
                      className="text-blue-600 hover:text-blue-900
                        dark:text-blue-400 dark:hover:text-blue-300"
                      title="View Games"
                    >
                      <FiEye className="w-5 h-5" />
                    </button>
                    {!gameWeek.is_published && (
                      <>
                        <button
                          onClick={() => onEdit(gameWeek)}
                          className="text-indigo-600 hover:text-indigo-900
                            dark:text-indigo-400 dark:hover:text-indigo-300"
                          title="Edit"
                        >
                          <FiEdit2 className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => onPublish(gameWeek)}
                          className="text-green-600 hover:text-green-900
                            dark:text-green-400 dark:hover:text-green-300"
                          title="Publish"
                        >
                          <FiCheck className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => onDelete(gameWeek)}
                          className="text-red-600 hover:text-red-900
                            dark:text-red-400 dark:hover:text-red-300"
                          title="Delete"
                        >
                          <FiTrash2 className="w-5 h-5" />
                        </button>
                      </>
                    )}
                    {gameWeek.is_published && !gameWeek.is_completed && (
                      <button
                        onClick={() => onUnpublish(gameWeek)}
                        className="text-orange-600 hover:text-orange-900
                          dark:text-orange-400 dark:hover:text-orange-300"
                        title="Unpublish"
                      >
                        <FiX className="w-5 h-5" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
            })}
          </tbody>
        </table>
        {filteredAndSortedGameWeeks.length === 0 && (
          <div className="text-center py-12 text-gray-500 dark:text-gray-400">
            {gameWeeks.length === 0 
              ? 'No game weeks found' 
              : 'No game weeks match the selected filters'}
          </div>
        )}
      </div>
    </div>
  );
};

export default GameWeekManagementTable;

