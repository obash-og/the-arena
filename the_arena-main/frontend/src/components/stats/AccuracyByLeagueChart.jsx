import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const AccuracyByLeagueChart = ({ leagueAccuracies }) => {
  if (!leagueAccuracies || Object.keys(leagueAccuracies).length === 0) {
    return (
      <div className="text-center text-gray-500 dark:text-gray-400 py-8">
        No league data available yet
      </div>
    );
  }

  // League colors matching the platform's league branding
  const leagueColors = {
    EPL: '#3B0764', // Purple (Premier League)
    LAL: '#DC2626', // Red (La Liga)
    SA: '#0284C7', // Blue (Serie A)
    BL: '#DC2626', // Red (Bundesliga)
    L1: '#1E40AF', // Blue (Ligue 1)
  };

  // League full names
  const leagueNames = {
    EPL: 'Premier League',
    LAL: 'La Liga',
    SA: 'Serie A',
    BL: 'Bundesliga',
    L1: 'Ligue 1',
  };

  // Transform data for the chart
  const chartData = Object.entries(leagueAccuracies).map(([code, accuracy]) => ({
    league: leagueNames[code] || code,
    code: code,
    accuracy: parseFloat(accuracy) || 0,
  }));

  // Custom tooltip
  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-3 shadow-lg">
          <p className="font-semibold text-gray-900 dark:text-white">
            {payload[0].payload.league}
          </p>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Accuracy: <span className="font-bold">{payload[0].value.toFixed(1)}%</span>
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
        Accuracy by League
      </h3>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-gray-200 dark:stroke-gray-700" />
          <XAxis
            dataKey="league"
            tick={{ fill: 'currentColor' }}
            className="text-gray-600 dark:text-gray-400"
            angle={-45}
            textAnchor="end"
            height={80}
          />
          <YAxis
            tick={{ fill: 'currentColor' }}
            className="text-gray-600 dark:text-gray-400"
            domain={[0, 100]}
            label={{ value: 'Accuracy (%)', angle: -90, position: 'insideLeft' }}
          />
          <Tooltip content={<CustomTooltip />} />
          <Bar dataKey="accuracy" radius={[8, 8, 0, 0]}>
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={leagueColors[entry.code] || '#6B7280'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default AccuracyByLeagueChart;
