import { useEffect, useState } from 'react';
import Loader from '../shared/Loader';

const PredictionAnalyticsDashboard = ({ analytics, loading, error }) => {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-6">
        <p className="text-red-800 dark:text-red-300">{error}</p>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="text-center text-gray-500 dark:text-gray-400 py-12">
        No analytics data available yet. Make some predictions to see your stats!
      </div>
    );
  }

  const {
    accuracy_percentage,
    total_predictions,
    correct_predictions,
    longest_correct_streak,
    current_streak,
    highest_gameweek_score,
    best_game_week,
  } = analytics;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
          Prediction Analytics
        </h2>
        <p className="text-gray-600 dark:text-gray-400">
          Detailed insights into your prediction performance
        </p>
      </div>

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Overall Accuracy */}
        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
              Overall Accuracy
            </span>
            <svg
              className="w-5 h-5 text-blue-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
          <div className="text-3xl font-bold text-gray-900 dark:text-white">
            {parseFloat(accuracy_percentage).toFixed(1)}%
          </div>
          <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {correct_predictions} of {total_predictions} correct
          </div>
        </div>

        {/* Longest Streak */}
        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
              Longest Streak
            </span>
            <svg
              className="w-5 h-5 text-green-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"
              />
            </svg>
          </div>
          <div className="text-3xl font-bold text-gray-900 dark:text-white">
            {longest_correct_streak}
          </div>
          <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            consecutive correct
          </div>
        </div>

        {/* Current Streak */}
        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
              Current Streak
            </span>
            <svg
              className={`w-5 h-5 ${
                current_streak > 0 ? 'text-green-500' : 'text-red-500'
              }`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d={
                  current_streak > 0
                    ? 'M5 10l7-7m0 0l7 7m-7-7v18'
                    : 'M19 14l-7 7m0 0l-7-7m7 7V3'
                }
              />
            </svg>
          </div>
          <div
            className={`text-3xl font-bold ${
              current_streak > 0
                ? 'text-green-600 dark:text-green-400'
                : current_streak < 0
                ? 'text-red-600 dark:text-red-400'
                : 'text-gray-900 dark:text-white'
            }`}
          >
            {Math.abs(current_streak)}
          </div>
          <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {current_streak > 0
              ? 'correct predictions'
              : current_streak < 0
              ? 'incorrect predictions'
              : 'no active streak'}
          </div>
        </div>

        {/* Best Game Week */}
        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
              Best Game Week
            </span>
            <svg
              className="w-5 h-5 text-yellow-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z"
              />
            </svg>
          </div>
          <div className="text-3xl font-bold text-gray-900 dark:text-white">
            {highest_gameweek_score}
          </div>
          <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {best_game_week
              ? `Week ${best_game_week.week_number} (${best_game_week.season})`
              : 'points'}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PredictionAnalyticsDashboard;
