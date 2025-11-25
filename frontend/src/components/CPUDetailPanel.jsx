import React from 'react';

/**
 * CPUDetailPanel Component
 * 
 * Displays detailed CPU usage information including:
 * - Overall system efficiency.
 * - Per-CPU usage bars (System vs User/Tree).
 * - Color-coded indicators for efficiency levels.
 */
export default function CPUDetailPanel({
  systemPercpuPct,
  treePercpuPct,
  allowedCpus,
  systemCpuEfficiency
}) {
  // Calculate overall efficiency percentage
  const totalCpus = allowedCpus.length;
  const efficiencyPercentage = (systemCpuEfficiency / (totalCpus * 100)) * 100;

  // Determine color based on efficiency
  /** Returns a text color class based on efficiency percentage (Green > Yellow > Red). */
  const getEfficiencyColor = (value) => {
    if (value >= 70) return 'text-green-600 dark:text-green-400';
    if (value >= 30) return 'text-yellow-600 dark:text-yellow-400';
    return 'text-red-600 dark:text-red-400';
  };

  // Get bar color based on CPU usage
  /** Returns a background color class for the usage bar. */
  const getBarColor = (value) => {
    if (value >= 70) return 'bg-green-600 dark:bg-green-500';
    if (value >= 30) return 'bg-yellow-500 dark:bg-yellow-400';
    return 'bg-red-500 dark:bg-red-400';
  };

  return (
    <div className="space-y-4">
      {/* Overall Efficiency */}
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-gray-600 dark:text-gray-300">
          Overall CPU Efficiency
        </span>
        <span className={`text-lg font-semibold ${getEfficiencyColor(efficiencyPercentage)}`}>
          {efficiencyPercentage.toFixed(1)}%
        </span>
      </div>

      {/* CPU Usage Bars */}
      <div className="space-y-2">
        {systemPercpuPct.map((usage, index) => {
          const isAllowed = allowedCpus.includes(index);
          const treeUsage = treePercpuPct[index];

          return (
            <div key={index} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className={`font-medium ${isAllowed ? 'text-gray-700 dark:text-gray-200' : 'text-gray-400 dark:text-gray-500'}`}>
                  CPU {index}
                </span>
                <span className={`${isAllowed ? getEfficiencyColor(usage) : 'text-gray-400 dark:text-gray-500'}`}>
                  {usage.toFixed(1)}%
                </span>
              </div>
              <div className="relative h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                {/* System CPU Usage */}
                <div
                  className={`absolute left-0 h-full transition-all duration-300 ${isAllowed ? getBarColor(usage) : 'bg-gray-400 dark:bg-gray-600'
                    }`}
                  style={{ width: `${usage}%` }}
                >
                  <title>System CPU: {usage.toFixed(1)}%</title>
                </div>
                {/* Tree CPU Usage Indicator */}
                {treeUsage > 0 && (
                  <div
                    className="absolute h-full w-0.5 bg-white dark:bg-gray-900 transition-all duration-300"
                    style={{ left: `${treeUsage}%` }}
                  >
                    <title>Process Tree CPU: {treeUsage.toFixed(1)}%</title>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 text-xs text-gray-600 dark:text-gray-300">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-current rounded-full" />
          <span>System CPU Usage</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-0.5 h-3 bg-white dark:bg-gray-900 border border-current" />
          <span>Process Tree Usage</span>
        </div>
      </div>
    </div>
  );
}
