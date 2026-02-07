import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';

const PredictionTypeBreakdown = ({ predictionTypeAccuracies, mostCommonPrediction }) => {
  if (!predictionTypeAccuracies || Object.keys(predictionTypeAccuracies).length === 0) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Prediction Type Breakdown
        </h3>
        <div className="text-center text-gray-500 dark:text-gray-400 py-8">
          No prediction type data available yet
        </div>
      </div>
    );
  }

  // Prediction type colors
  const typeColors = {
    '1': '#10B981', // Green for Home Win
    'X': '#F59E0B', // Amber for Draw
    '2': '#EF4444', // Red for Away Win
  };

  // Prediction type labels
  const typeLabels = {
    '1': 'Home Win',
    'X': 'Draw',
    '2': 'Away Win',
  };

  // Transform data for the pie chart
  const chartData = Object.entries(predictionTypeAccuracies)
    .filter(([_, accuracy]) => parseFloat(accuracy) > 0)
    .map(([type, accuracy]) => ({
      name: typeLabels[type] || type,
      value: parseFloat(accuracy) || 0,
      type: type,
    }));

  // Custom tooltip
  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-3 shadow-lg">
          <p className="font-semibold text-gray-900 dark:text-white">
            {payload[0].name}
          </p>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Accuracy: <span className="font-bold">{payload[0].value.toFixed(1)}%</span>
          </p>
        </div>
      );
    }
    return null;
  };

  // Custom label for pie slices
  const renderCustomLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }) => {
    const RADIAN = Math.PI / 180;
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);

    return (
      <text
        x={x}
        y={y}
        fill="white"
        textAnchor={x > cx ? 'start' : 'end'}
        dominantBaseline="central"
        className="text-sm font-semibold"
      >
        {`${(percent * 100).toFixed(0)}%`}
      </text>
    );
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
        Prediction Type Breakdown
      </h3>
      
      {chartData.length > 0 ? (
        <>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={renderCustomLabel}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={typeColors[entry.type] || '#6B7280'} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
              <Legend
                verticalAlign="bottom"
                height={36}
                iconType="circle"
              />
            </PieChart>
          </ResponsiveContainer>

          {/* Most Common Prediction */}
          {mostCommonPrediction && (
            <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  Most Common Prediction:
                </span>
                <span className="text-sm font-semibold text-gray-900 dark:text-white">
                  {typeLabels[mostCommonPrediction] || mostCommonPrediction}
                </span>
              </div>
            </div>
          )}

          {/* Accuracy Details */}
          <div className="mt-4 space-y-2">
            {Object.entries(predictionTypeAccuracies).map(([type, accuracy]) => (
              <div key={type} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: typeColors[type] || '#6B7280' }}
                  />
                  <span className="text-gray-600 dark:text-gray-400">
                    {typeLabels[type] || type}
                  </span>
                </div>
                <span className="font-medium text-gray-900 dark:text-white">
                  {parseFloat(accuracy).toFixed(1)}%
                </span>
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className="text-center text-gray-500 dark:text-gray-400 py-8">
          No prediction data available yet
        </div>
      )}
    </div>
  );
};

export default PredictionTypeBreakdown;
