import React, { useMemo, useState, useRef, useLayoutEffect } from 'react';

/**
 * Stock-style SVG time series chart (self-sizing, bold during live updates)
 * - Preserves your data prep & scaling logic
 * - Uses a single ResizeObserver to measure width; height = width / ratio
 * - Sets explicit SVG width/height (no CSS scaling)
 * - vectorEffect="non-scaling-stroke" keeps lines/axes bold/consistent
 */
/**
 * TimeSeriesChart Component
 * 
 * A responsive, interactive SVG line chart for time-series data.
 * Features:
 * - Supports multiple metrics with custom colors and fill gradients.
 * - Interactive tooltip on hover.
 * - Zoom/Brush functionality to select time ranges.
 * - Responsive sizing using ResizeObserver.
 * - "Stock-style" aesthetics with gridlines and axes.
 */
export default function TimeSeriesChart({
  data,
  metrics,
  ratio = 3, // width:height = 3:1 by default
  className = '',
  yDomain = null,
  showLabels = true, // kept for API compatibility
  onTimeRangeSelect,
}) {
  const [hoverIndex, setHoverIndex] = useState(null);
  const [brush, setBrush] = useState(null); // { start: number, end: number }
  const svgRef = useRef(null);
  const wrapRef = useRef(null);
  const [chartWidth, setChartWidth] = useState(0); // measured width

  // Brush/zoom state
  const isBrushing = brush && brush.start !== null && brush.end !== null;

  // Measure container width so SVG width/height == viewBox (no scaling skew)
  useLayoutEffect(() => {
    if (!wrapRef.current) return;
    const el = wrapRef.current;
    const ro = new ResizeObserver(() => {
      const w = Math.max(240, Math.floor(el.clientWidth || 800));
      setChartWidth(w);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // ==== Hooks must not be conditional: compute prepared on every render ====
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

  // Use a safe fallback width before measurement; avoids early return before hooks
  const width = Math.max(240, chartWidth || 800);
  const height = Math.round(width / ratio);

  if (prepared.length === 0) {
    // Render an empty shell with correct sizing so layout stays stable
    return <div ref={wrapRef} className={`relative ${className}`} style={{ minHeight: height }} />;
  }

  // ====== Scales (responsive width) ======
  const timestamps = prepared.map((d) => d.t);
  const minTime = Math.min(...timestamps);
  const maxTime = Math.max(...timestamps);
  const rawTimeRange = maxTime - minTime;

  const margin = { top: 36, right: 72, bottom: 32, left: 64 };
  const innerWidth = Math.max(1, width - margin.left - margin.right);
  const innerHeight = Math.max(1, height - margin.top - margin.bottom);

  const safeTimeRange = rawTimeRange <= 0 ? 1 : rawTimeRange;
  const xScale = (t) => {
    if (prepared.length === 1 || rawTimeRange <= 0) {
      return margin.left + innerWidth / 2;
    }
    return margin.left + ((t - minTime) / safeTimeRange) * innerWidth;
  };

  const xToTime = (x) => {
    const clampedX = Math.max(margin.left, Math.min(x, width - margin.right));
    const ratioX = (clampedX - margin.left) / innerWidth;
    return minTime + ratioX * safeTimeRange;
  };

  const yScales = {};
  metrics.forEach((metric) => {
    const values = prepared
      .map((d) => d[metric.key])
      .filter((v) => typeof v === 'number' && Number.isFinite(v));
    const minVal = yDomain ? yDomain[0] : values.length ? Math.min(...values) : 0;
    const maxVal = yDomain ? yDomain[1] : values.length ? Math.max(...values) : 1;
    const effectiveRange = maxVal - minVal;
    const safeRange = effectiveRange === 0 ? Math.abs(maxVal) || 1 : effectiveRange;
    yScales[metric.key] = (v) =>
      height - margin.bottom - ((v - minVal) / safeRange) * innerHeight;
  });

  // ====== Helpers ======
  /** Formats bytes to human-readable string (B, KB, MB...). */
  const formatBytes = (bytes) => {
    if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.min(sizes.length - 1, Math.floor(Math.log(bytes) / Math.log(k)));
    return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
  };

  /** Formats a value based on the metric's unit (% or bytes). */
  const formatValue = (value, metric) => {
    if (!Number.isFinite(value)) return '—';
    if (metric.unit === '%') return `${value.toFixed(1)}%`;
    if (metric.unit === 'bytes') return formatBytes(value);
    return value.toString();
  };

  const formatTimeLabel = (tSec) =>
    new Date(tSec * 1000).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

  /** Generates an SVG path string for a smooth curve (Catmull-Rom or similar). */
  const buildSmoothPath = (pts) => {
    if (pts.length === 0) return '';
    if (pts.length === 1) return `M ${pts[0][0]} ${pts[0][1]}`;
    const d = [`M ${pts[0][0]} ${pts[0][1]}`];
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1];
      const [x1, y1] = pts[i];
      const cx = (x0 + x1) / 2;
      d.push(`C ${cx} ${y0}, ${cx} ${y1}, ${x1} ${y1}`);
    }
    return d.join(' ');
  };

  const series = metrics.map((metric) => {
    const points = prepared
      .filter((d) => Number.isFinite(d[metric.key]))
      .map((d) => [xScale(d.t), yScales[metric.key](d[metric.key])]);
    return { metric, points, path: buildSmoothPath(points) };
  });

  // Hover mapping
  const getSVGX = (evt) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const pt = svg.createSVGPoint();
    pt.x = evt.clientX;
    pt.y = evt.clientY;
    const inv = svg.getScreenCTM()?.inverse();
    if (!inv) return null;
    const { x } = pt.matrixTransform(inv);
    return x;
  };

  const getNearestIndexFromEvent = (evt) => {
    const sx = getSVGX(evt);
    if (sx == null) return null;
    const ratioX = (sx - margin.left) / innerWidth;
    const tGuess = minTime + Math.max(0, Math.min(1, ratioX)) * safeTimeRange;
    let best = 0;
    let bestDist = Infinity;
    for (let i = 0; i < prepared.length; i++) {
      const dx = Math.abs(prepared[i].t - tGuess);
      if (dx < bestDist) { best = i; bestDist = dx; }
    }
    return best;
  };

  const handleMove = (e) => {
    if (brush && brush.start !== null) {
      const x = getSVGX(e);
      if (x !== null) {
        setBrush((b) => ({ ...b, end: x }));
      }
    } else {
      setHoverIndex(getNearestIndexFromEvent(e));
    }
  };

  const handleLeave = () => {
    if (!isBrushing) {
      setHoverIndex(null);
    }
  };

  const handleMouseDown = (e) => {
    const x = getSVGX(e);
    if (x !== null) {
      setBrush({ start: x, end: x });
    }
  };

  const handleMouseUp = () => {
    if (isBrushing) {
      const startX = Math.min(brush.start, brush.end);
      const endX = Math.max(brush.start, brush.end);
      if (endX - startX > 10) {
        // Fire callback if selection is wide enough
        const t1 = xToTime(startX);
        const t2 = xToTime(endX);
        if (onTimeRangeSelect) {
          onTimeRangeSelect({ min: t1, max: t2 });
        }
      }
    }
    setBrush(null); // Reset brush state
  };

  // Gridlines & labels
  const yTicks = yDomain ? [0, 20, 40, 60, 80, 100] : [];
  const xTickStride = Math.max(1, Math.ceil(prepared.length / 5));
  const hoverD = hoverIndex != null ? prepared[hoverIndex] : null;
  const hoverX = hoverD ? xScale(hoverD.t) : null;

  return (
    <div ref={wrapRef} className={`relative ${className}`}>
      <svg
        ref={svgRef}
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        className="block text-neutral-500"
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
      >
        <defs>
          {metrics.map((m) => (
            <linearGradient key={m.key} id={`area-${m.key}`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="currentColor" stopOpacity="0.18" />
              <stop offset="100%" stopColor="currentColor" stopOpacity="0.00" />
            </linearGradient>
          ))}
          <pattern id="grid-dots" width="8" height="8" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="1" fill="currentColor" opacity="0.12" />
          </pattern>
        </defs>

        {/* Plot area */}
        <rect
          x={margin.left}
          y={margin.top}
          width={innerWidth}
          height={innerHeight}
          fill="url(#grid-dots)"
        />

        {/* Brush selection */}
        {isBrushing && (
          <rect
            x={Math.min(brush.start, brush.end)}
            y={margin.top}
            width={Math.abs(brush.end - brush.start)}
            height={innerHeight}
            className="fill-blue-500 opacity-20"
          />
        )}

        {/* Axes */}
        <line
          x1={margin.left}
          y1={height - margin.bottom}
          x2={width - margin.right}
          y2={height - margin.bottom}
          stroke="currentColor"
          className="opacity-40"
          vectorEffect="non-scaling-stroke"
        />
        <line
          x1={margin.left}
          y1={margin.top}
          x2={margin.left}
          y2={height - margin.bottom}
          stroke="currentColor"
          className="opacity-40"
          vectorEffect="non-scaling-stroke"
        />

        {/* Y ticks */}
        {yTicks.map((tick) => {
          const y = margin.top + ((100 - tick) / 100) * innerHeight;
          return (
            <g key={`y-${tick}`}>
              <line
                x1={margin.left}
                y1={y}
                x2={width - margin.right}
                y2={y}
                stroke="currentColor"
                className="opacity-10"
                vectorEffect="non-scaling-stroke"
              />
              <text
                x={margin.left - 8}
                y={y}
                textAnchor="end"
                dominantBaseline="middle"
                className="fill-current text-xs opacity-70 select-none"
              >
                {tick}%
              </text>
            </g>
          );
        })}

        {/* Series */}
        {series.map(({ metric, points, path }) => (
          <g key={metric.key} className={metric.color}>
            {points.length > 1 && (
              <path
                d={`${path} L ${points[points.length - 1][0]} ${height - margin.bottom} L ${points[0][0]
                  } ${height - margin.bottom} Z`}
                fill={`url(#area-${metric.key})`}
              />
            )}

            {points.length > 0 && (
              <path
                d={path}
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="opacity-90"
                vectorEffect="non-scaling-stroke"
              />
            )}

            {/* Always show a dot when there's exactly one point */}
            {points.length === 1 && (
              <circle
                cx={points[0][0]}
                cy={points[0][1]}
                r="4"
                fill="currentColor"
              />
            )}

            {/* Extra hover dot on top when hovering */}
            {hoverD && Number.isFinite(hoverD[metric.key]) && (
              <circle
                cx={hoverX}
                cy={yScales[metric.key](hoverD[metric.key])}
                r="4"
                fill="currentColor"
              />
            )}
          </g>
        ))}

        {/* X ticks */}
        {prepared.map((d, i) => {
          if (i % xTickStride !== 0) return null;
          return (
            <text
              key={`tick-${i}`}
              x={xScale(d.t)}
              y={height - margin.bottom + 16}
              textAnchor="middle"
              className="text-xs fill-current opacity-70 select-none"
            >
              {formatTimeLabel(d.t)}
            </text>
          );
        })}

        {/* Hover crosshair */}
        {hoverD && (
          <line
            x1={hoverX}
            y1={margin.top}
            x2={hoverX}
            y2={height - margin.bottom}
            stroke="currentColor"
            className="opacity-30"
            strokeDasharray="4 4"
            vectorEffect="non-scaling-stroke"
          />
        )}

        {/* Mouse layer */}
        <rect
          x={margin.left}
          y={margin.top}
          width={innerWidth}
          height={innerHeight}
          fill="transparent"
          className={onTimeRangeSelect ? 'cursor-crosshair' : ''}
          pointerEvents="all"
          onMouseMove={handleMove}
          onMouseLeave={handleLeave}
          onMouseDown={handleMouseDown}
          onMouseUp={handleMouseUp}
        />
      </svg>

      {/* Legend */}
      <div
        className="absolute flex gap-4 text-sm pointer-events-none"
        style={{ top: 8, left: margin.left }}
      >
        {metrics.map((metric) => (
          <div key={metric.key} className="flex items-center gap-2">
            <div className={`w-3 h-3 rounded-full ${metric.color}`} />
            <span className={metric.color}>{metric.label}</span>
          </div>
        ))}
      </div>

      {/* Tooltip */}
      {hoverD && (
        <div
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-2 rounded-lg bg-white/95 shadow-lg ring-1 ring-black/5 px-3 py-2 text-xs font-medium text-gray-900"
          style={{ left: hoverX, top: margin.top + 6 }}
        >
          <div className="flex items-center gap-2 whitespace-nowrap">
            <span className={`${metrics[0]?.color || ''} font-semibold`}>
              {formatValue(hoverD[metrics[0]?.key], metrics[0])}
            </span>
            <span className="text-gray-500">{formatTimeLabel(hoverD.t)}</span>
          </div>
          {metrics.slice(1).map((m) => (
            <div key={m.key} className="mt-1 whitespace-nowrap">
              <span className={`${m.color} font-semibold`}>
                {formatValue(hoverD[m.key], m)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
