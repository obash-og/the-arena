import { FiUsers, FiClock } from '../shared/Icons';
import Loader from '../shared/Loader';

/**
 * ParticipationChart component
 * Shows prediction submissions over time with participation percentage
 * Displays timeline of when users submitted their predictions
 */
const ParticipationChart = ({ gameWeek, participationData, loading = false }) => {
  if (loading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-12">
        <Loader />
      </div>
    );
  }

  if (!participationData || !participationData.submissions) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Participation Timeline
        </h3>
        <p className="text-center text-gray-500 dark:text-gray-400 py-8">
          No participation data available yet
        </p>
      </div>
    );
  }

  const { submissions, total_users, participants, deadline } = participationData;
  const participationRate = total_users > 0
    ? ((participants / total_users) * 100).toFixed(1)
    : 0;

  // Group submissions by day
  const submissionsByDay = submissions.reduce((acc, submission) => {
    const date = new Date(submission.submitted_at).toLocaleDateString();
    if (!acc[date]) {
      acc[date] = [];
    }
    acc[date].push(submission);
    return acc;
  }, {});

  // Calculate cumulative submissions
  const sortedDates = Object.keys(submissionsByDay).sort(
    (a, b) => new Date(a) - new Date(b)
  );
  let cumulative = 0;
  const cumulativeData = sortedDates.map((date) => {
    cumulative += submissionsByDay[date].length;
    return {
      date,
      count: submissionsByDay[date].length,
      cumulative,
      percentage: ((cumulative / total_users) * 100).toFixed(1),
    };
  });

  const maxCount = Math.max(...cumulativeData.map((d) => d.count), 1);

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Participation Timeline
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            Game Week {gameWeek?.week_number}
          </p>
        </div>
        <div className="text-right">
          <div className="flex items-center space-x-2 text-gray-600 dark:text-gray-400">
            <FiUsers className="w-5 h-5" />
            <span className="text-2xl font-bold text-gray-900 dark:text-white">
              {participationRate}%
            </span>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            {participants} of {total_users} users
          </p>
        </div>
      </div>

      {/* Deadline Info */}
      {deadline && (
        <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg flex items-center space-x-3">
          <FiClock className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0" />
          <div>
            <p className="text-sm font-medium text-blue-900 dark:text-blue-300">
              Deadline: {new Date(deadline).toLocaleString()}
            </p>
            <p className="text-xs text-blue-700 dark:text-blue-400 mt-1">
              {new Date(deadline) > new Date()
                ? 'Predictions still open'
                : 'Predictions closed'}
            </p>
          </div>
        </div>
      )}

      {/* Daily Submissions Chart */}
      <div className="mb-6">
        <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-4">
          Daily Submissions
        </h4>
        <div className="space-y-3">
          {cumulativeData.map((data, index) => (
            <div key={index}>
              <div className="flex justify-between items-center mb-1">
                <span className="text-sm text-gray-700 dark:text-gray-300">
                  {data.date}
                </span>
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  {data.count} submission{data.count !== 1 ? 's' : ''} (
                  {data.percentage}% total)
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                  <div
                    className="bg-primary-500 h-2 rounded-full transition-all"
                    style={{ width: `${(data.count / maxCount) * 100}%` }}
                  />
                </div>
                <span className="text-xs text-gray-500 dark:text-gray-400 w-12 text-right">
                  {data.count}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Cumulative Progress */}
      <div>
        <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-4">
          Cumulative Participation
        </h4>
        <div className="relative pt-1">
          <div className="flex mb-2 items-center justify-between">
            <div>
              <span className="text-xs font-semibold inline-block text-primary-600 dark:text-primary-400">
                Progress
              </span>
            </div>
            <div className="text-right">
              <span className="text-xs font-semibold inline-block text-primary-600 dark:text-primary-400">
                {participationRate}%
              </span>
            </div>
          </div>
          <div className="overflow-hidden h-4 mb-4 text-xs flex rounded-full bg-gray-200 dark:bg-gray-700">
            <div
              style={{ width: `${participationRate}%` }}
              className="shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center bg-gradient-to-r from-primary-500 to-primary-600 transition-all"
            />
          </div>
        </div>
      </div>

      {/* Recent Submissions */}
      {submissions.length > 0 && (
        <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
          <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-4">
            Recent Submissions
          </h4>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {submissions
              .sort(
                (a, b) =>
                  new Date(b.submitted_at) - new Date(a.submitted_at)
              )
              .slice(0, 10)
              .map((submission, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-900 rounded text-sm"
                >
                  <span className="text-gray-900 dark:text-white">
                    {submission.username}
                  </span>
                  <span className="text-gray-500 dark:text-gray-400 text-xs">
                    {new Date(submission.submitted_at).toLocaleString()}
                  </span>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ParticipationChart;
