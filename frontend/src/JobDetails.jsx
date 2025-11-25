// src/JobDetails.jsx

/**
 * JobDetails Component
 * 
 * Displays detailed information about a specific job, including:
 * - Real-time resource usage charts (CPU & Memory).
 * - A data table of job events and metric samples.
 * - Job metadata (User, Queue, Project, Walltime).
 * - Resource recommendations based on historical usage.
 * 
 * Features:
 * - Fetches historical data and subscribes to live updates via SSE.
 * - interactive time-series charts with zoom capability.
 */
import React, { useState, useEffect, useRef } from 'react';
import TimeSeriesChart from './components/TimeSeriesChart';
import DataTable from './components/DataTable';
import { useTheme } from './hooks/useTheme';
import { fetchJob, fetchJobTimeseries, openJobStream } from './api';

// keep only keys that actually have values
/** Removes keys with undefined or null values from an object. */
const pruneUndefined = (obj) =>
  Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined && v !== null));

/** Convert memory strings like "4294967296b", "4096mb", "4gb" → bytes */
const parseMemToBytes = (s) => {
  if (!s) return 0;
  const str = String(s).trim().toLowerCase();
  const num = parseFloat(str.replace(/[^\d.]/g, ''));
  if (Number.isNaN(num)) return 0;
  if (str.endsWith('gb')) return num * 1024 * 1024 * 1024;
  if (str.endsWith('mb')) return num * 1024 * 1024;
  if (str.endsWith('kb')) return num * 1024;
  return num; // "b" or plain number
};

/** Format bytes to a human-readable string (B, KB, MB, GB, TB) */
const formatBytes = (bytes) => {
  if (!Number.isFinite(bytes) || bytes <= 0) return '—';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let v = bytes;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i += 1;
  }
  return `${v.toFixed(1)} ${units[i]}`;
};

// Round bytes up to the next "whole" unit (GB, then MB, then KB, then bytes)
/** Rounds a byte count up to the nearest whole GB, MB, or KB. */
const roundBytesUp = (bytes) => {
  if (!Number.isFinite(bytes) || bytes <= 0) return null;

  const GB = 1024 * 1024 * 1024;
  const MB = 1024 * 1024;
  const KB = 1024;

  if (bytes >= GB) {
    const gb = bytes / GB;
    return Math.ceil(gb) * GB;
  }
  if (bytes >= MB) {
    const mb = bytes / MB;
    return Math.ceil(mb) * MB;
  }
  if (bytes >= KB) {
    const kb = bytes / KB;
    return Math.ceil(kb) * KB;
  }
  return Math.ceil(bytes);
};

/** Normalizes a CPU list input (array or string) into an array of numbers. */
const normalizeCpuList = (val) => {
  if (Array.isArray(val)) return val;
  if (typeof val === 'string') {
    const s = val.trim();
    try {
      const arr = JSON.parse(s);
      if (Array.isArray(arr)) return arr;
    } catch { }
    if (s.includes(',')) {
      return s.split(',').map(x => Number(x.trim())).filter(n => Number.isFinite(n));
    }
  }
  return [];
};

/** Ensure we always store/display epoch seconds (number). Handles ms/sec detection. */
const toEpochSeconds = (t) => {
  // numbers
  if (typeof t === 'number' && Number.isFinite(t)) {
    // >= 1e12 ⇒ ms; otherwise seconds
    return t >= 1e12 ? Math.floor(t / 1000) : Math.floor(t);
  }

  // strings
  if (typeof t === 'string') {
    const s = t.trim();
    if (!s) return null;

    // digit-only (possibly with decimal)
    if (/^\d+(\.\d+)?$/.test(s)) {
      const f = parseFloat(s);
      if (!Number.isFinite(f)) return null;
      return f >= 1e12 ? Math.floor(f / 1000) : Math.floor(f);
    }

    // ISO-ish
    const ms = Date.parse(s);
    return Number.isFinite(ms) ? Math.floor(ms / 1000) : null;
  }

  return null;
};

/** Human-readable explanation for PBS/NCI-style exit status codes */
const interpretExitStatus = (exitStatus, exitReason) => {
  if (exitStatus == null) return null;

  // Success – no failure explanation needed
  if (exitStatus === 0) return 'The job completed successfully.';

  if (exitStatus < 0) {
    switch (exitStatus) {
      case -9:
        return 'The job was killed with SIGKILL (signal 9). This often indicates out-of-memory or a forceful termination by the system.';
      case -15:
        return 'The job was terminated with SIGTERM (signal 15). On Gadi this usually means the walltime limit was exceeded or the job was manually cancelled.';
      case -29:
        return 'The job did not complete because it exceeded its walltime limit.';
      default:
        return `The job did not complete with scheduler-specific exit code ${exitStatus}. Check the PBS job output file for more details.`;
    }
  }

  let baseExplanation = '';

  // Signals (>=128): decode with modulo 128
  if (exitStatus >= 128) {
    const sig = exitStatus % 128;

    if (exitStatus === 137 || exitStatus === 265) {
      baseExplanation =
        'The job was killed with SIGKILL (signal 9). This often indicates the job exceeded its memory limit (out-of-memory) or was forcefully terminated by the system.';
    } else if (exitStatus === 143 || exitStatus === 271) {
      baseExplanation =
        'The job was killed with SIGTERM (signal 15). On Gadi this usually means the walltime limit was exceeded or the job was manually cancelled.';
    } else if (sig === 9) {
      baseExplanation =
        'The job was killed with SIGKILL (signal 9), typically due to out-of-memory or an administrator/system kill.';
    } else if (sig === 15) {
      baseExplanation =
        'The job received SIGTERM (signal 15), usually indicating walltime exceeded or a graceful termination request.';
    } else {
      baseExplanation =
        `The job was terminated by signal ${sig} (exit status ${exitStatus}).`;
    }
  } else {
    // 1–127: application exit codes
    if (exitStatus === 1) {
      baseExplanation =
        'The job exited with code 1 (general error). Check your application logs or stderr for details.';
    } else if (exitStatus === 126) {
      baseExplanation =
        'Exit code 126: command invoked cannot execute (permissions or binary issue).';
    } else if (exitStatus === 127) {
      baseExplanation =
        'Exit code 127: command not found (check module loads and executable paths).';
    } else {
      baseExplanation =
        `The job exited with application exit code ${exitStatus}. Check your PBS job output file for more details.`;
    }
  }
  return baseExplanation;
};

/** 
 * Build one table row out of either an event (job_start / job_end) or a metric sample.
 * Merges metadata from fallback sources if missing in the row.
 */
const normalizeRowForTable = (row, allowedCpus, bookedBytes, fallbackMeta = {}) => {
  const tSec = toEpochSeconds(row.t);

  const resolvedBookedBytesCandidates = [
    row.booked_mem_bytes,
    bookedBytes,
    parseMemToBytes(row.booked_mem),
    fallbackMeta.booked_mem_bytes,
  ];
  const resolvedBookedBytes = resolvedBookedBytesCandidates.find(
    (val) => Number.isFinite(val) && val > 0,
  );

  const resolvedAllowedCpus = (() => {
    if (Array.isArray(row.allowed_cpus) && row.allowed_cpus.length) {
      return row.allowed_cpus;
    }
    if (Array.isArray(fallbackMeta.allowed_cpus) && fallbackMeta.allowed_cpus.length) {
      return fallbackMeta.allowed_cpus;
    }
    return allowedCpus;
  })();

  // base fields we want visible in table header columns
  const base = {
    user_id: row.user_id ?? fallbackMeta.user_id ?? undefined,
    job_id: row.job_id ?? fallbackMeta.job_id ?? undefined,
    queue: row.queue ?? fallbackMeta.queue ?? undefined,
    job_name: row.job_name ?? fallbackMeta.job_name ?? undefined,
    project: row.project ?? fallbackMeta.project ?? undefined,
    booked_walltime: row.booked_walltime ?? fallbackMeta.booked_walltime ?? undefined,
    booked_walltime_sec: row.booked_walltime_sec ?? fallbackMeta.booked_walltime_sec ?? undefined,
    booked_mem: row.booked_mem ?? fallbackMeta.booked_mem ?? undefined,
    booked_mem_bytes: resolvedBookedBytes ?? undefined,
    allowed_cpus: resolvedAllowedCpus,
    t: tSec,
  };

  // event rows pass through untouched — but KEEP important fields for UI
  if (row.event === 'job_start' || row.event === 'job_end') {
    return {
      ...base,
      event: row.event,
      su_actual: row.su_actual != null ? Number(row.su_actual) : undefined,
      exit_status: row.exit_status != null ? Number(row.exit_status) : undefined,
      exit_reason: row.exit_reason ?? undefined,
    };
  }

  // metric sample: compute cpu% and mem%
  const per = Array.isArray(row.system_percpu_pct) ? row.system_percpu_pct : null;
  const eff = (row.system_cpu_efficiency != null && Number.isFinite(Number(row.system_cpu_efficiency)))
    ? Number(row.system_cpu_efficiency) : null;

  const ncpus = (base.allowed_cpus || []).length;
  let cpuPct = 0;
  if (per && per.length) {
    const vals = per.map(Number).filter(Number.isFinite);
    if (vals.length) cpuPct = vals.reduce((a, b) => a + b, 0) / vals.length;
  } else if (Number.isFinite(eff) && ncpus > 0) {
    cpuPct = eff / ncpus;
  }

  const rss = Number.isFinite(Number(row.rss_bytes_sum)) ? Number(row.rss_bytes_sum) : null;
  const memBase = base.booked_mem_bytes > 0 ? base.booked_mem_bytes : 0;
  const memPct = (Number.isFinite(rss) && memBase > 0) ? (rss / memBase) * 100 : 0;

  return {
    ...base,
    system_percpu_pct: per,
    system_cpu_efficiency: eff,
    rss_bytes_sum: rss,
    cpu_eff_pct: cpuPct,
    mem_pct: memPct,
  };
};

/** Single metric chart panel with summary statistics (chart self-sizes) */
function ChartPanel({ data, metrics, averageLabel, timeRange, onTimeRangeSelect, onResetTimeRange }) {
  // Filter data first if there's a time range
  const filteredData = timeRange
    ? data.filter(d => d.t >= timeRange.min && d.t <= timeRange.max)
    : data;

  // Calculate stats based on filtered data
  const stats = metrics.map(metric => {
    const validPoints = filteredData
      .map(d => ({ value: d[metric.key], t: d.t }))
      .filter(p => Number.isFinite(p.value));

    if (validPoints.length === 0) {
      return { metric, min: null, max: null, minTime: null, maxTime: null };
    }

    const minPoint = validPoints.reduce((a, b) => a.value < b.value ? a : b);
    const maxPoint = validPoints.reduce((a, b) => a.value > b.value ? a : b);
    return { metric, min: minPoint.value, max: maxPoint.value, minTime: minPoint.t, maxTime: maxPoint.t };
  });

  // Calculate average for the filtered data
  const avgForFiltered = filteredData.length > 0
    ? filteredData.reduce((sum, d) => sum + (d[metrics[0].key] || 0), 0) / filteredData.length
    : 0;

  return (
    <div className="space-y-3">
      <div className="relative rounded-lg border border-gray-100 dark:border-gray-700 p-4">
        <div className="absolute right-4 top-4 flex items-center gap-2 z-10">
          {timeRange && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onResetTimeRange();
              }}
              className="text-xs px-2 py-1 rounded-md bg-blue-600 text-white hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 font-medium shadow-sm"
            >
              Reset Zoom
            </button>
          )}
          <span className="text-xs text-gray-500 dark:text-gray-400">
            Average: {timeRange ? `${avgForFiltered.toFixed(1)}%` : averageLabel}
          </span>
        </div>
        {/* Chart now sizes itself using ratio; no external height calc */}
        <TimeSeriesChart
          data={filteredData}
          metrics={metrics}
          ratio={3}
          yDomain={[0, 100]}
          showLabels={false}
          onTimeRangeSelect={onTimeRangeSelect}
        />
      </div>

      {/* Summary statistics below the graph (unchanged visual) */}
      <div className="flex flex-col gap-2 text-xs px-4">
        {stats.map(({ metric, min, max }) => (
          <div key={metric.key} className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${metric.color}`} />
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                {metric.label}
              </span>
            </div>
            <div className="flex gap-4 text-gray-600 dark:text-gray-400">
              <span>Low: <strong>{min?.toFixed?.(1) ?? '—'}%</strong></span>
              <span>High: <strong>{max?.toFixed?.(1) ?? '—'}%</strong></span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Tiny gauge component for the summary section. Shows a percentage ring. */
function Gauge({ title, value }) {
  return (
    <div className="flex flex-col items-center">
      <label className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-4">{title}</label>
      <div className="relative">
        <svg width="120" height="120" className="transform -rotate-90">
          <circle cx="60" cy="60" r="50" fill="none" stroke="currentColor" strokeWidth="8" className="opacity-20" />
          <circle
            cx="60" cy="60" r="50" fill="none" stroke="currentColor" strokeWidth="8"
            strokeDasharray={`${2 * Math.PI * 50}`}
            strokeDashoffset={`${2 * Math.PI * 50 * (1 - value / 100)}`}
            strokeLinecap="round"
            className={`${value >= 70 ? 'text-green-600 dark:text-green-400' :
              value >= 40 ? 'text-yellow-600 dark:text-yellow-400' : 'text-red-600 dark:text-red-400'}`}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className={`text-2xl font-bold ${value >= 70 ? 'text-green-600 dark:text-green-400' :
            value >= 40 ? 'text-yellow-600 dark:text-yellow-400' : 'text-red-600 dark:text-red-400'}`}>
            {value.toFixed(1)}%
          </span>
        </div>
      </div>
    </div>
  );
}

export default function JobDetails() {
  const path = typeof window !== 'undefined' ? window.location.pathname : '';
  const jobId = path.startsWith('/job/') ? path.split('/job/')[1] : null;
  const { theme, toggleTheme } = useTheme();

  const [jobData, setJobData] = useState(null);
  const [timeSeriesData, setTimeSeriesData] = useState([]); // table rows (events + samples)
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [timeRange, setTimeRange] = useState(null); // Zoom feature

  // Recommendation safety margin (in %), persisted across reloads
  const [recommendationMargin, setRecommendationMargin] = useState(() => {
    if (typeof window === 'undefined') return 10;
    const saved = window.localStorage.getItem('recommendationMargin');
    const n = saved != null ? Number(saved) : 10;
    return Number.isFinite(n) ? n : 10;
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('recommendationMargin', String(recommendationMargin));
    }
  }, [recommendationMargin]);

  // --- keep some header values handy for live rows ---
  const bookedBytesRef = useRef(0);
  const allowedCpusRef = useRef([]);
  const seenKeyRef = useRef(new Set()); // dedupe rows by (t,rss,cpuPct,eventType)
  const metaDefaultsRef = useRef({});

  // Backend-first fetching
  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      try {
        setLoading(true);

        // 1) Summary
        const { summary } = await fetchJob(jobId);
        if (!summary) throw new Error('Malformed summary response');

        // 2) Timeseries
        const tsJson = await fetchJobTimeseries(jobId);
        const series = tsJson.series || {};

        // Normalize header data
        const allowed = normalizeCpuList(series.allowed_cpus || summary.allowed_cpus || []);
        const bookedBytesHeader =
          typeof summary.booked_mem_bytes === 'number'
            ? summary.booked_mem_bytes
            : parseMemToBytes(summary.booked_mem);

        allowedCpusRef.current = allowed;
        bookedBytesRef.current = bookedBytesHeader;
        const summaryMeta = {
          user_id: summary.user ?? summary.user_id ?? undefined,
          job_id: summary.job_id ?? jobId,
          queue: summary.queue,
          job_name: summary.job_name,
          project: summary.project,
          booked_walltime: summary.booked_walltime,
          booked_walltime_sec: summary.booked_walltime_sec,
          booked_mem: summary.booked_mem,
          booked_mem_bytes: bookedBytesHeader,
          allowed_cpus: allowed,
        };
        metaDefaultsRef.current = summaryMeta;

        // Build sample rows from the arrays
        const t = series.t || [];
        const rssSum = series.rss_bytes_sum || [];
        const sysEff = series.system_cpu_efficiency || [];
        const perCpu = series.system_percpu_pct || [];

        const sampleRows = t.map((ts, i) => {
          const row = {
            t: toEpochSeconds(ts),
            rss_bytes_sum: Number.isFinite(rssSum[i]) ? Number(rssSum[i]) : null,
            system_cpu_efficiency: Number.isFinite(sysEff[i]) ? Number(sysEff[i]) : null,
            system_percpu_pct: Array.isArray(perCpu[i]) ? perCpu[i] : null,
            allowed_cpus: allowed,
            booked_mem_bytes: bookedBytesHeader,
          };
          return normalizeRowForTable(row, allowed, bookedBytesHeader, summaryMeta);
        });

        // (Optional) seed event rows from sessionStorage if present
        let eventRows = [];
        try {
          const seed = sessionStorage.getItem(`job_data_${jobId}`);
          if (seed) {
            const parsed = JSON.parse(seed);
            eventRows = parsed
              .filter((r) => r && (r.event === 'job_start' || r.event === 'job_end'))
              .map((r) => normalizeRowForTable(r, allowed, bookedBytesHeader, summaryMeta));
          }
        } catch { }

        // Hydrate final end state on reload (in case SSE isn't active)
        if (
          summary.last_end &&
          (summary.last_end.t != null ||
            summary.last_end.exit_status != null ||
            summary.last_end.exit_reason ||
            summary.last_end.su_actual != null)
        ) {
          const endRowRaw = {
            event: 'job_end',
            t: summary.last_end.t ?? null,                // needs backend change #1
            su_actual: summary.last_end.su_actual,
            exit_status: summary.last_end.exit_status,
            exit_reason: summary.last_end.exit_reason,
            // carry metadata so table/banner look complete
            job_id: summaryMeta.job_id,
            user_id: summaryMeta.user_id,
            queue: summaryMeta.queue,
            job_name: summaryMeta.job_name,
            project: summaryMeta.project,
            booked_walltime: summaryMeta.booked_walltime,
            booked_walltime_sec: summaryMeta.booked_walltime_sec,
            booked_mem: summaryMeta.booked_mem,
            booked_mem_bytes: bookedBytesHeader,
            allowed_cpus: allowed,
          };
          const endRow = normalizeRowForTable(endRowRaw, allowed, bookedBytesHeader, summaryMeta);
          eventRows.push(endRow);
        }

        // Pre-fill dedupe set and state
        const withKeys = [...eventRows, ...sampleRows];
        withKeys.forEach(r => {
          const key = [
            r.t ?? 'na',
            r.rss_bytes_sum ?? 'na',
            Number.isFinite(r.cpu_eff_pct) ? r.cpu_eff_pct.toFixed(3) : 'na',
            r.event || 'sample',
          ].join('|');
          seenKeyRef.current.add(key);
        });
        withKeys.sort((a, b) => (a.t ?? 0) - (b.t ?? 0));

        if (cancelled) return;

        setJobData({
          user_id: summaryMeta.user_id,
          queue: summaryMeta.queue,
          job_name: summaryMeta.job_name,
          project: summaryMeta.project,
          booked_walltime: summaryMeta.booked_walltime,
          booked_walltime_sec: summaryMeta.booked_walltime_sec,
          booked_mem_bytes: summaryMeta.booked_mem_bytes,
          booked_mem: summaryMeta.booked_mem,
          allowed_cpus: allowed,
          job_id: summaryMeta.job_id,
        });

        setTimeSeriesData(withKeys);
      } catch (err) {
        if (!cancelled) setError(err.message || 'Failed to load job data');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    if (jobId) run();
    return () => { cancelled = true; };
  }, [jobId]);

  // --- live SSE subscription for this job via helper ---
  useEffect(() => {
    if (!jobId) return;

    const es = openJobStream(jobId, {
      onError: (e) => {
        // EventSource auto-reconnects; this is just for visibility
        // eslint-disable-next-line no-console
        console.warn('SSE error (job stream):', e);
      },
      onMessage: (row) => {
        if (row.job_id && row.job_id !== jobId) return;

        // keep live hints
        if (row.allowed_cpus) {
          const normalized = normalizeCpuList(row.allowed_cpus);
          if (normalized.length) allowedCpusRef.current = normalized;
        }
        if (row.booked_mem_bytes) {
          const b = Number(row.booked_mem_bytes);
          if (Number.isFinite(b) && b > 0) bookedBytesRef.current = b;
        } else if (row.booked_mem) {
          const b = parseMemToBytes(row.booked_mem);
          if (b > 0) bookedBytesRef.current = b;
        }

        // Merge any metadata fields the stream sends so table rows stay populated
        if (row) {
          const metaUpdates = { ...metaDefaultsRef.current };
          const candidateKeys = [
            'user_id',
            'job_id',
            'queue',
            'job_name',
            'project',
            'booked_walltime',
            'booked_walltime_sec',
            'booked_mem',
          ];
          candidateKeys.forEach((key) => {
            if (row[key] != null) metaUpdates[key] = row[key];
          });
          if (bookedBytesRef.current > 0) {
            metaUpdates.booked_mem_bytes = bookedBytesRef.current;
          }
          if (allowedCpusRef.current.length) {
            metaUpdates.allowed_cpus = allowedCpusRef.current.slice();
          }
          metaDefaultsRef.current = metaUpdates;
        }

        const tableRow = normalizeRowForTable(
          row,
          allowedCpusRef.current,
          bookedBytesRef.current,
          metaDefaultsRef.current,
        );
        const key = [
          tableRow.t ?? 'na',
          tableRow.rss_bytes_sum ?? 'na',
          Number.isFinite(tableRow.cpu_eff_pct) ? tableRow.cpu_eff_pct.toFixed(3) : 'na',
          tableRow.event || 'sample',
        ].join('|');

        if (seenKeyRef.current.has(key)) return;
        seenKeyRef.current.add(key);

        // Persist compact event rows so a reload/back-nav can reconstruct completion state
        if (tableRow.event === 'job_start' || tableRow.event === 'job_end') {
          try {
            const ssKey = `job_data_${jobId}`;
            const existing = JSON.parse(sessionStorage.getItem(ssKey) || '[]');

            const compact = pruneUndefined({
              event: tableRow.event,          // "job_start" | "job_end"
              t: tableRow.t,                  // timestamp (epoch seconds)
              user_id: tableRow.user_id,      // start has this
              job_id: tableRow.job_id,        // start/end have this
              // end-only fields (fine if absent on start):
              exit_status: tableRow.exit_status,
              exit_reason: tableRow.exit_reason,
              su_actual: tableRow.su_actual,
              // nice-to-have metadata (present on start or from meta merging):
              booked_mem: tableRow.booked_mem,
              booked_walltime: tableRow.booked_walltime,
              allowed_cpus: tableRow.allowed_cpus,
            });

            sessionStorage.setItem(
              ssKey,
              JSON.stringify([...existing, compact].slice(-10)) // keep last 10 events max
            );
          } catch { }
        }

        setTimeSeriesData(prev => {
          const next = prev.concat([tableRow]);
          next.sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
          return next;
        });

        // update header
        setJobData(prev => prev ? {
          ...prev,
          allowed_cpus: allowedCpusRef.current.slice(),
          booked_mem_bytes: bookedBytesRef.current || prev.booked_mem_bytes,
        } : prev);
      }
    });

    return () => es.close();
  }, [jobId]);

  const handleBackToDashboard = () => { window.location.href = '/dashboard'; };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-400">Loading job details...</p>
        </div>
      </div>
    );
  }
  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-500 text-6xl mb-4"></div>
          <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-2">Error</h2>
          <p className="text-gray-600 dark:text-gray-400 mb-4">{error}</p>
          <button onClick={handleBackToDashboard} className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }
  if (!jobData) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="text-gray-500 text-6xl mb-4"></div>
          <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-2">Job Not Found</h2>
          <p className="text-gray-600 dark:text-gray-400 mb-4">The requested job could not be found.</p>
          <button onClick={handleBackToDashboard} className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  // --- derive end-of-job info from any event rows present ---
  const endEvents = timeSeriesData.filter(r => r.event === 'job_end');
  const lastEnd = endEvents.length ? endEvents[endEvents.length - 1] : null;
  const suActual = (lastEnd && typeof lastEnd.su_actual === 'number') ? lastEnd.su_actual : null;
  const exitStatus = (lastEnd && typeof lastEnd.exit_status === 'number') ? lastEnd.exit_status : null;
  const exitReason = lastEnd?.exit_reason || null;
  const isSuccess = lastEnd ? (exitStatus === 0 || /success/i.test(String(exitReason))) : null;
  // Explanation for why the job ended (for failed jobs, shown in recommendations)
  const failureExplanation = !isSuccess
    ? interpretExitStatus(exitStatus, exitReason)
    : null;

  // Precomputed series + averages (live as rows append)
  const derivedSeries = timeSeriesData
    .filter(d => !d.event) // exclude start/end from charts
    .map(d => ({
      t: d.t,
      cpu_eff_pct: Number.isFinite(d.cpu_eff_pct) ? d.cpu_eff_pct : 0,
      mem_pct: Number.isFinite(d.mem_pct) ? d.mem_pct : 0,
    }));

  const avgCpu = derivedSeries.length ? derivedSeries.reduce((s, d) => s + d.cpu_eff_pct, 0) / derivedSeries.length : 0;
  const avgMem = derivedSeries.length ? derivedSeries.reduce((s, d) => s + d.mem_pct, 0) / derivedSeries.length : 0;

  const maxCpu = derivedSeries.length
    ? Math.max(...derivedSeries.map(d => d.cpu_eff_pct))
    : 0;
  const maxMem = derivedSeries.length
    ? Math.max(...derivedSeries.map(d => d.mem_pct))
    : 0;

  // Recommended booked resources for next run:
  // recommended = (max % used + recommendationMargin) * booked / 100
  const bookedCpuCount = Array.isArray(jobData.allowed_cpus) ? jobData.allowed_cpus.length : 0;
  const bookedMemBytes = Number.isFinite(jobData.booked_mem_bytes) ? jobData.booked_mem_bytes : 0;

  // Was the job a failure? (non-zero exit)
  const isFailure = !!lastEnd && typeof exitStatus === 'number' && exitStatus !== 0;

  // base factors from the formula (before any failure overrides)
  const safeMargin = Math.max(0, Number.isFinite(recommendationMargin) ? recommendationMargin : 0);
  const baseCpuFactor = Math.max(0, (maxCpu + safeMargin) / 100);
  const baseMemFactor = Math.max(0, (maxMem + safeMargin) / 100);

  let cpuFactor = baseCpuFactor;
  let memFactor = baseMemFactor;

  // If the job failed, don't suggest lower resources (min 1.5×)
  if (isFailure) {
    cpuFactor = Math.max(cpuFactor, 1.5);
    memFactor = Math.max(memFactor, 1.5);
  }

  // Did we actually clamp due to failure?
  const cpuFailureClamped = isFailure && baseCpuFactor < 1.5;
  const memFailureClamped = isFailure && baseMemFactor < 1.5;

  // CPU: round *up* to the next whole core, at least 1
  const recommendedCpuCount = bookedCpuCount
    ? Math.max(1, Math.ceil(bookedCpuCount * cpuFactor))
    : null;

  // Memory: compute raw then round *up* to next whole unit (GB/MB/KB/bytes)
  const recommendedMemBytes = bookedMemBytes
    ? roundBytesUp(bookedMemBytes * memFactor)
    : null;

  // Effective percentages based on the *rounded* recommendation
  const effectiveCpuPercent =
    bookedCpuCount && recommendedCpuCount != null
      ? (recommendedCpuCount / bookedCpuCount) * 100
      : null;

  const effectiveMemPercent =
    bookedMemBytes && recommendedMemBytes != null
      ? (recommendedMemBytes / bookedMemBytes) * 100
      : null;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <nav className="bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={handleBackToDashboard} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <h1 className="text-xl font-semibold text-gray-900 dark:text-white">Job Details</h1>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex flex-wrap items-center gap-4 sm:gap-6 text-sm text-gray-600 dark:text-gray-300">
              <span>Job ID: <span className="font-mono text-gray-900 dark:text-white">{jobId}</span></span>
              <span>User: <span className="font-mono text-gray-900 dark:text-white">{jobData.user_id}</span></span>
              <span>Queue: <span className="text-gray-900 dark:text-white">{jobData.queue}</span></span>
              <span>Job: <span className="text-gray-900 dark:text-white">{jobData.job_name}</span></span>
              <span>Project: <span className="text-gray-900 dark:text-white">{jobData.project}</span></span>
              {/* NEW: Service Units from last job_end */}
              <span>Service Units: <span className="text-gray-900 dark:text-white">{suActual != null ? suActual.toFixed(3) : '—'}</span></span>
            </div>

            <button onClick={toggleTheme} className="inline-flex items-center px-3 py-1.5 rounded-md bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:text-gray-100 dark:hover:bg-gray-600" title="Toggle dark mode">
              {theme === 'dark' ? (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
              ) : (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
        <div className="space-y-6">

          {/* Time Series Charts */}
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 md:p-8 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 md:mb-6">Performance Metrics</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <ChartPanel
                data={derivedSeries}
                metrics={[{ key: 'cpu_eff_pct', label: 'CPU Efficiency (%)', unit: '%', color: 'text-blue-600 dark:text-blue-400' }]}
                averageLabel={`${avgCpu.toFixed(1)}%`}
                timeRange={timeRange}
                onTimeRangeSelect={setTimeRange}
                onResetTimeRange={() => setTimeRange(null)}
              />
              <ChartPanel
                data={derivedSeries}
                metrics={[{ key: 'mem_pct', label: 'Memory Usage (%)', unit: '%', color: 'text-purple-600 dark:text-purple-400' }]}
                averageLabel={`${avgMem.toFixed(1)}%`}
                timeRange={timeRange}
                onTimeRangeSelect={setTimeRange}
                onResetTimeRange={() => setTimeRange(null)}
              />
            </div>
          </div>

          {/* Averages */}
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Overall Averages</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Gauge title="Average CPU Efficiency" value={avgCpu} />
              <Gauge title="Average Memory Usage" value={avgMem} />
            </div>
          </div>

          {/* NEW: Job status banner from last job_end */}
          {lastEnd && (
            <div className={`rounded-lg p-4 ${isSuccess ? 'bg-green-50 text-green-800 dark:bg-green-900/20 dark:text-green-200' : 'bg-red-50 text-red-800 dark:bg-red-900/20 dark:text-red-200'}`}>
              <div className="flex items-start gap-3">
                <svg className="w-5 h-5 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  {isSuccess ? (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  ) : (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  )}
                </svg>
                <div>
                  <div className="font-semibold">{isSuccess ? 'Job succeeded' : 'Job incomplete'}</div>
                  <div className="text-sm mt-0.5">
                    {exitReason ? exitReason : (isSuccess ? 'Success' : 'Incomplete')}
                    {typeof exitStatus === 'number' ? ` (exit ${exitStatus})` : ''}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Resource recommendations based on avg utilisation, only once the job has ended */}
          {lastEnd && derivedSeries.length > 0 && (
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Resource Recommendations
                </h2>
                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300">
                  Auto-tuned from this run
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Adjust the safety margin added on top of peak utilisation:
                </p>
                <div className="flex items-center gap-2">
                  <label className="text-xs text-gray-500 dark:text-gray-400">
                    Margin (%)
                  </label>
                  <input
                    type="number"
                    value={recommendationMargin}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (Number.isNaN(val)) {
                        setRecommendationMargin(0);
                      } else {
                        setRecommendationMargin(val);
                      }
                    }}
                    className="w-20 px-2 py-1 text-xs font-mono rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Explain why the job failed, based on PBS/NCI exit status */}
              {!isSuccess && failureExplanation && (
                <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-amber-900 dark:border-amber-600/60 dark:bg-amber-950/40 dark:text-amber-100">
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-200">
                      <svg
                        className="h-4 w-4"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M12 9v4" />
                        <path d="M12 17h.01" />
                        <path d="M10.29 3.86 1.82 18a1 1 0 0 0 .86 1.5h18.64a1 1 0 0 0 .86-1.5L13.71 3.86a1 1 0 0 0-1.72 0z" />
                      </svg>
                    </div>

                    <div>
                      <div className="text-sm font-semibold mb-1">
                        Why this job did not complete successfully:
                      </div>

                      <p className="text-sm leading-relaxed">
                        {failureExplanation}
                      </p>

                      {(cpuFailureClamped || memFailureClamped) && (
                        <p className="mt-3 text-sm leading-relaxed text-amber-800 dark:text-amber-100">
                          Because this job was incomplete, we avoid suggesting lower resources. If the formula
                          would request less than your current booking, a minimum&nbsp;
                          <span className="font-semibold">1.5×</span> multiplier is applied instead.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}


              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                Based on this job&apos;s peak utilisation during this run, recommended future
                requests are computed as:&nbsp;
                <span className="inline-block px-1.5 py-0.5 rounded-md bg-gray-100 dark:bg-gray-700 font-mono text-xs">
                  (peak usage % + {recommendationMargin}) × booked / 100
                </span>.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                {/* CPU card */}
                <div className="rounded-lg border border-blue-100 dark:border-blue-900/50 bg-blue-50/40 dark:bg-blue-950/20 p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                      <span className="text-sm font-semibold text-blue-700 dark:text-blue-300">
                        CPU
                      </span>
                    </div>
                    {bookedCpuCount ? (
                      <span className="text-xs text-blue-700/80 dark:text-blue-300/80">
                        Booked: <span className="font-mono font-semibold">{bookedCpuCount}</span> cores
                      </span>
                    ) : (
                      <span className="text-xs text-blue-700/80 dark:text-blue-300/80">No CPU booking info</span>
                    )}
                  </div>

                  <div className="space-y-1.5 text-gray-700 dark:text-gray-200">
                    <div className="flex items-center justify-between">
                      <span className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
                        Average used
                      </span>
                      <span className="font-mono text-sm font-semibold text-blue-700 dark:text-blue-300">
                        {bookedCpuCount
                          ? `${((avgCpu / 100) * bookedCpuCount).toFixed(2)} cores`
                          : '—'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
                        Max used
                      </span>
                      <span className="font-mono text-sm font-semibold text-blue-700 dark:text-blue-300">
                        {bookedCpuCount
                          ? `${((maxCpu / 100) * bookedCpuCount).toFixed(2)} cores`
                          : '—'}
                      </span>
                    </div>

                    {Number.isFinite(maxCpu) && (
                      <div className="flex items-center justify-between">
                        <span className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
                          Peak usage
                        </span>
                        <span className="font-mono text-sm font-semibold text-blue-700 dark:text-blue-300">
                          {maxCpu.toFixed(1)}%
                        </span>
                      </div>
                    )}

                    <div className="flex items-center justify-between">
                      <span className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
                        Recommended next request
                      </span>
                      <span className="font-mono text-sm font-semibold text-blue-700 dark:text-blue-300">
                        {recommendedCpuCount != null ? `${recommendedCpuCount} cores` : '—'}
                      </span>
                    </div>

                    {bookedCpuCount && recommendedCpuCount != null && effectiveCpuPercent != null && (
                      <p className="mt-1 text-xs font-medium text-blue-700 dark:text-blue-300">
                        Multiplier (rounded):&nbsp;
                        <span className="font-mono text-sm font-semibold text-blue-700 dark:text-blue-300">
                          {cpuFactor.toFixed(2)}×
                        </span>
                        <span className="mx-1 text-gray-400 dark:text-gray-500">→</span>
                        <span className="font-mono text-sm font-semibold text-blue-700 dark:text-blue-300">
                          {(effectiveCpuPercent / 100).toFixed(2)}×
                        </span>
                      </p>
                    )}

                    {bookedCpuCount && recommendedCpuCount != null && (
                      <div className="mt-2">
                        <div className="h-1.5 w-full rounded-full bg-blue-100 dark:bg-blue-950 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-blue-500 dark:bg-blue-400 transition-all"
                            style={{ width: `${Math.min(cpuFactor * 100, 100).toFixed(1)}%` }}
                          />
                        </div>
                        <p className="mt-1 text-xs text-blue-800/80 dark:text-blue-200/80">
                          {effectiveCpuPercent != null
                            ? `Use ${((effectiveCpuPercent / 100).toFixed(2) * 100).toFixed(1)}% of current booking next time.`
                            : 'No CPU booking info.'}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Memory card */}
                <div className="rounded-lg border border-purple-100 dark:border-purple-900/50 bg-purple-50/40 dark:bg-purple-950/20 p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-purple-500" />
                      <span className="text-sm font-semibold text-purple-700 dark:text-purple-300">
                        Memory
                      </span>
                    </div>
                    {bookedMemBytes ? (
                      <span className="text-xs text-purple-700/80 dark:text-purple-300/80">
                        Booked: <span className="font-mono font-semibold">{formatBytes(bookedMemBytes)}</span>
                      </span>
                    ) : (
                      <span className="text-xs text-purple-700/80 dark:text-purple-300/80">No memory booking info</span>
                    )}
                  </div>

                  <div className="space-y-1.5 text-gray-700 dark:text-gray-200">
                    <div className="flex items-center justify-between">
                      <span className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
                        Average used
                      </span>
                      <span className="font-mono text-sm font-semibold text-purple-700 dark:text-purple-300">
                        {bookedMemBytes
                          ? formatBytes((avgMem / 100) * bookedMemBytes)
                          : '—'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
                        Max used
                      </span>
                      <span className="font-mono text-sm font-semibold text-purple-700 dark:text-purple-300">
                        {bookedMemBytes
                          ? formatBytes((maxMem / 100) * bookedMemBytes)
                          : '—'}
                      </span>
                    </div>

                    {Number.isFinite(maxMem) && (
                      <div className="flex items-center justify-between">
                        <span className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
                          Peak usage
                        </span>
                        <span className="font-mono text-sm font-semibold text-purple-700 dark:text-purple-300">
                          {maxMem.toFixed(1)}%
                        </span>
                      </div>
                    )}

                    <div className="flex items-center justify-between">
                      <span className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
                        Recommended next request
                      </span>
                      <span className="font-mono text-sm font-semibold text-purple-700 dark:text-purple-300">
                        {recommendedMemBytes != null ? formatBytes(recommendedMemBytes) : '—'}
                      </span>
                    </div>

                    {bookedMemBytes && recommendedMemBytes != null && effectiveMemPercent != null && (
                      <p className="mt-1 text-xs font-medium text-purple-700 dark:text-purple-300">
                        Multiplier (rounded):&nbsp;
                        <span className="font-mono text-sm font-semibold text-purple-700 dark:text-purple-300">
                          {memFactor.toFixed(2)}×
                        </span>
                        <span className="mx-1 text-gray-400 dark:text-gray-500">→</span>
                        <span className="font-mono text-sm font-semibold text-purple-700 dark:text-purple-300">
                          {(effectiveMemPercent / 100).toFixed(2)}×
                        </span>
                      </p>
                    )}

                    {bookedMemBytes && recommendedMemBytes != null && (
                      <div className="mt-2">
                        <div className="h-1.5 w-full rounded-full bg-purple-100 dark:bg-purple-950 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-purple-500 dark:bg-purple-400 transition-all"
                            style={{ width: `${Math.min(memFactor * 100, 100).toFixed(1)}%` }}
                          />
                        </div>
                        <p className="mt-1 text-xs text-purple-800/80 dark:text-purple-200/80">
                          {effectiveMemPercent != null
                            ? `Use ${((effectiveMemPercent / 100).toFixed(2) * 100).toFixed(1)}% of current booking next time.`
                            : 'No memory booking info.'}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Raw Data Table (WITHOUT start/end rows) */}
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Uploaded Data</h2>
            {/* Hide event rows in the table */}
            <DataTable rows={timeSeriesData.filter(r => !r.event)} />
          </div>

          {/* Actions */}
          <div className="flex justify-end space-x-3">
            <button onClick={handleBackToDashboard} className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600 rounded-md">
              Back to Dashboard
            </button>
            <button onClick={() => window.print()} className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md">
              Print Details
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}