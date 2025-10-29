import React, { useState } from 'react';

export default function TimeSeriesChart({ data, metrics, height = 200, className = '', yDomain = null }) {
  const [hoveredPoint, setHoveredPoint] = useState(null);

  if (!data || data.length === 0) return null;

  // Find min/max timestamps and values for scaling
  const timestamps = data.map(d => d.t);
  const minTime = Math.min(...timestamps);
  const maxTime = Math.max(...timestamps);
  const timeRange = maxTime - minTime;

  // Calculate dimensions
  const width = 800;
  const margin = { top: 20, right: 60, bottom: 30, left: 60 };
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;

  // Calculate scales
  const xScale = (t) => margin.left + ((t - minTime) / timeRange) * innerWidth;

  // Create separate y-scales for each metric
  const yScales = {};
  metrics.forEach(metric => {
    const values = data.map(d => d[metric.key]).filter(v => typeof v === 'number' && isFinite(v));
    const minVal = yDomain ? yDomain[0] : Math.min(...values);
    const maxVal = yDomain ? yDomain[1] : Math.max(...values);
    const range = maxVal - minVal || 1; // avoid divide-by-zero
    yScales[metric.key] = (v) => height - margin.bottom - ((v - minVal) / range) * innerHeight;
  });

  // Format timestamp for tooltip
  const formatTime = (timestamp) => {
    return new Date(timestamp * 1000).toLocaleString();
  };

  // Format value based on metric type
  const formatValue = (value, metric) => {
    if (metric.unit === '%') return `${value.toFixed(1)}%`;
    if (metric.unit === 'bytes') return formatBytes(value);
    return value.toString();
  };


  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
  };

  // Generate grid lines and Y-axis labels
  const yTicks = [0, 20, 40, 60, 80, 100];
  const yGridLines = yTicks.map(tick => {
    const y = margin.top + ((100 - tick) / 100) * innerHeight;
    return (
      <g key={`grid-${tick}`}>
        <line
          x1={margin.left}
          y1={y}
          x2={width - margin.right}
          y2={y}
          stroke="currentColor"
          className="opacity-10"
        />
        <text
          x={margin.left - 8}
          y={y}
          textAnchor="end"
          dominantBaseline="middle"
          className="fill-current text-lg opacity-70"
        >
          {tick}%
        </text>
      </g>
    );
  });

  // Generate lines for each metric
  const lines = metrics.map(metric => {
    const points = data.map(d => `${xScale(d.t)},${yScales[metric.key](d[metric.key])}`).join(' ');
    return (
      <g key={metric.key} className={metric.color}>
        <polyline
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          points={points}
          className="opacity-80"
        />
        {/* Data points with labels */}
        {data.map((d, i) => {
          const isHovered = hoveredPoint === `${metric.key}-${i}`;
          return (
            <g key={i}>
              {/* Invisible larger hover area */}
              <circle
                cx={xScale(d.t)}
                cy={yScales[metric.key](d[metric.key])}
                r="12"
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setHoveredPoint(`${metric.key}-${i}`)}
                onMouseLeave={() => setHoveredPoint(null)}
              />
              {/* Visible data point */}
              <circle
                cx={xScale(d.t)}
                cy={yScales[metric.key](d[metric.key])}
                r={isHovered ? "8" : "5"}
                fill="currentColor"
                className={`opacity-80 cursor-pointer transition-all duration-200 ${isHovered ? 'opacity-100' : ''}`}
                onMouseEnter={() => setHoveredPoint(`${metric.key}-${i}`)}
                onMouseLeave={() => setHoveredPoint(null)}
              />
              <text
                x={xScale(d.t)}
                y={yScales[metric.key](d[metric.key]) - (isHovered ? 15 : 10)}
                textAnchor="middle"
                className={`fill-current transition-all duration-200 ${isHovered ? 'text-2xl font-bold' : 'text-xl'} opacity-80`}
              >
                {formatValue(d[metric.key], metric)}
              </text>
            </g>
          );
        })}
      </g>
    );
  });

  // X-axis ticks
  const xTicks = data.map((d, i) => {
    if (i % Math.ceil(data.length / 5) !== 0) return null;
    return (
      <text
        key={i}
        x={xScale(d.t)}
        y={height - margin.bottom + 20}
        textAnchor="middle"
        className="text-lg fill-current opacity-70"
      >
        {new Date(d.t * 1000).toLocaleTimeString()}
      </text>
    );
  });

  return (
    <div className={`relative ${className}`}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-full"
        style={{ minHeight: height }}
      >
        {/* Grid lines */}
        {yGridLines}

        {/* Axis lines */}
        <line
          x1={margin.left}
          y1={height - margin.bottom}
          x2={width - margin.right}
          y2={height - margin.bottom}
          stroke="currentColor"
          className="opacity-40"
        />
        <line
          x1={margin.left}
          y1={margin.top}
          x2={margin.left}
          y2={height - margin.bottom}
          stroke="currentColor"
          className="opacity-40"
        />

        {/* Data lines */}
        {lines}

        {/* X-axis ticks */}
        {xTicks}
      </svg>

      {/* Legend */}
      <div className="absolute top-0 left-0 flex gap-4 text-sm">
        {metrics.map(metric => (
          <div key={metric.key} className="flex items-center gap-2">
            <div className={`w-3 h-3 rounded-full ${metric.color}`} />
            <span className={metric.color}>{metric.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
