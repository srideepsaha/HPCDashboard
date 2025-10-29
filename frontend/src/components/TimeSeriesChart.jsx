import React, { useMemo, useState } from 'react';

export default function TimeSeriesChart({ data, metrics, height = 200, className = '', yDomain = null }) {
  const [hoveredPoint, setHoveredPoint] = useState(null);

  const prepared = useMemo(() => {
    if (!Array.isArray(data)) return [];
    return data
      .map((d, idx) => {
        const t = Number(d.t);
        if (!Number.isFinite(t)) return null;
        const metricValues = {};
        let hasAny = false;
        metrics.forEach((metric) => {
          const raw = Number(d[metric.key]);
          if (Number.isFinite(raw)) {
            metricValues[metric.key] = raw;
            hasAny = true;
          } else {
            metricValues[metric.key] = null;
          }
        });
        if (!hasAny) return null;
        return { ...d, ...metricValues, t, _index: idx };
      })
      .filter(Boolean);
  }, [data, metrics]);

  if (prepared.length === 0) return null;

  // Find min/max timestamps for scaling
  const timestamps = prepared.map((d) => d.t);
  const minTime = Math.min(...timestamps);
  const maxTime = Math.max(...timestamps);
  const rawTimeRange = maxTime - minTime;

  // Calculate dimensions
  const width = 800;
  const margin = { top: 20, right: 60, bottom: 30, left: 60 };
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;

  const safeTimeRange = rawTimeRange <= 0 ? 1 : rawTimeRange;
  const xScale = (t) => {
    if (prepared.length === 1 || rawTimeRange <= 0) {
      return margin.left + innerWidth / 2;
    }
    return margin.left + ((t - minTime) / safeTimeRange) * innerWidth;
  };

  // Create separate y-scales for each metric
  const yScales = {};
  metrics.forEach((metric) => {
    const values = prepared
      .map((d) => d[metric.key])
      .filter((v) => typeof v === 'number' && Number.isFinite(v));
    const minVal = yDomain ? yDomain[0] : (values.length ? Math.min(...values) : 0);
    const maxVal = yDomain ? yDomain[1] : (values.length ? Math.max(...values) : 1);
    const effectiveRange = maxVal - minVal;
    const safeRange = effectiveRange === 0 ? (Math.abs(maxVal) || 1) : effectiveRange;
    yScales[metric.key] = (v) => height - margin.bottom - ((v - minVal) / safeRange) * innerHeight;
  });

  const formatBytes = (bytes) => {
    if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.min(sizes.length - 1, Math.floor(Math.log(bytes) / Math.log(k)));
    return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
  };

  // Format value based on metric type
  const formatValue = (value, metric) => {
    if (!Number.isFinite(value)) return '—';
    if (metric.unit === '%') return `${value.toFixed(1)}%`;
    if (metric.unit === 'bytes') return formatBytes(value);
    return value.toString();
  };

  // Generate grid lines and Y-axis labels (locked to percent scale when yDomain provided)
  const yTicks = yDomain ? [0, 20, 40, 60, 80, 100] : [];
  const yGridLines = yTicks.map((tick) => {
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
          className="fill-current text-xs opacity-70"
        >
          {tick}%
        </text>
      </g>
    );
  });

  const markerStride = Math.max(1, Math.ceil(prepared.length / 60));
  const labelStride = Math.max(1, Math.ceil(prepared.length / 30));

  const lines = metrics.map((metric) => {
    const pointList = prepared
      .map((d) => (Number.isFinite(d[metric.key]) ? `${xScale(d.t)},${yScales[metric.key](d[metric.key])}` : null))
      .filter(Boolean)
      .join(' ');

    return (
      <g key={metric.key} className={metric.color}>
        {pointList ? (
          <polyline
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            points={pointList}
            className="opacity-80"
          />
        ) : null}
        {prepared.map((d, i) => {
          const value = d[metric.key];
          if (!Number.isFinite(value)) return null;
          const cx = xScale(d.t);
          const cy = yScales[metric.key](value);
          const pointKey = `${metric.key}-${i}`;
          const isHovered = hoveredPoint === pointKey;
          const showMarker = isHovered || i % markerStride === 0 || i === prepared.length - 1;
          const showLabel = isHovered || (i % labelStride === 0 && (i === 0 || i === prepared.length - 1 || labelStride <= 5));
          if (!showMarker && !showLabel) return null;
          return (
            <g key={pointKey}>
              <circle
                cx={cx}
                cy={cy}
                r="12"
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setHoveredPoint(pointKey)}
                onMouseLeave={() => setHoveredPoint(null)}
              />
              {showMarker && (
                <circle
                  cx={cx}
                  cy={cy}
                  r={isHovered ? '6' : '4'}
                  fill="currentColor"
                  className={`opacity-80 cursor-pointer transition-all duration-200 ${isHovered ? 'opacity-100' : ''}`}
                  onMouseEnter={() => setHoveredPoint(pointKey)}
                  onMouseLeave={() => setHoveredPoint(null)}
                />
              )}
              {showLabel && (
                <text
                  x={cx}
                  y={cy - (isHovered ? 14 : 10)}
                  textAnchor="middle"
                  className={`fill-current transition-all duration-200 ${isHovered ? 'text-sm font-semibold' : 'text-[10px]'} opacity-80`}
                >
                  {formatValue(value, metric)}
                </text>
              )}
            </g>
          );
        })}
      </g>
    );
  });

  const xTickStride = Math.max(1, Math.ceil(prepared.length / 5));
  const xTicks = prepared.map((d, i) => {
    if (i % xTickStride !== 0) return null;
    return (
      <text
        key={`tick-${i}`}
        x={xScale(d.t)}
        y={height - margin.bottom + 16}
        textAnchor="middle"
        className="text-xs fill-current opacity-70"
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
        {yGridLines}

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

        {lines}
        {xTicks}
      </svg>

      <div className="absolute top-0 left-0 flex gap-4 text-sm">
        {metrics.map((metric) => (
          <div key={metric.key} className="flex items-center gap-2">
            <div className={`w-3 h-3 rounded-full ${metric.color}`} />
            <span className={metric.color}>{metric.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
