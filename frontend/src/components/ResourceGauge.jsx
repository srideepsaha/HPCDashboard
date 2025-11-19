import React from 'react';

/**
 * ResourceGauge Component
 * 
 * Displays a circular gauge chart for a single metric (e.g., CPU or Memory).
 * Features:
 * - Animated progress ring.
 * - Color-coded based on usage (Green > Yellow > Red).
 * - Center text showing percentage.
 */
export default function ResourceGauge({
  value,
  maxValue,
  label,
  size = 120,
  tooltipContent
}) {
  const percentage = (value / maxValue) * 100;
  const strokeWidth = size * 0.1;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;
  const center = size / 2;

  // Color based on percentage
  /** Returns a text color class based on percentage (Green > Yellow > Red). */
  const getColor = (pct) => {
    if (pct >= 70) return 'text-green-600 dark:text-green-500';
    if (pct >= 30) return 'text-yellow-500 dark:text-yellow-400';
    return 'text-red-500 dark:text-red-400';
  };

  return (
    <div className="relative inline-flex flex-col items-center">
      <svg
        width={size}
        height={size}
        className="transform -rotate-90"
      >
        {/* Background circle */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="opacity-10"
        />
        {/* Progress circle */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          className={`transition-all duration-500 ${getColor(percentage)}`}
          strokeLinecap="round"
        />
      </svg>

      {/* Percentage text */}
      <div
        className="absolute inset-0 flex flex-col items-center justify-center"
        title={tooltipContent}
      >
        <span className={`text-xl font-bold ${getColor(percentage)}`}>
          {percentage.toFixed(1)}%
        </span>
        {label && (
          <span className="text-xs text-gray-600 dark:text-gray-300 mt-1">
            {label}
          </span>
        )}
      </div>
    </div>
  );
}
