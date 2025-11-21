// src/components/DataTable.jsx
import React from 'react';
import { formatBytes } from '../utils/jobMetrics';

const headers = [
  { key: 'event', label: 'Type' },
  { key: 't', label: 'Timestamp' },
  { key: 'allowed_cpus', label: 'Allowed CPUs' },
  { key: 'rss_bytes_sum', label: 'RSS Bytes Sum' },
  { key: 'system_percpu_pct', label: 'System Per-CPU %' },
  { key: 'system_cpu_efficiency', label: 'System CPU Efficiency' },
  { key: 'cpu_eff_pct', label: 'CPU % (avg)' },
  // Keep the metadata fields at the end (often empty on pure samples)
  { key: 'user_id', label: 'User ID' },
  { key: 'job_id', label: 'Job ID' },
  { key: 'queue', label: 'Queue' },
  { key: 'job_name', label: 'Job Name' },
  { key: 'project', label: 'Project' },
  { key: 'booked_walltime', label: 'Booked Walltime' },
  { key: 'booked_walltime_sec', label: 'Booked Walltime (sec)' },
  { key: 'booked_mem', label: 'Booked Memory' },
  { key: 'booked_mem_bytes', label: 'Booked Memory (bytes)' },
];

/**
 * DataTable Component
 * 
 * Displays a responsive table of job events and metric samples.
 * Features:
 * - Configurable headers.
 * - Custom cell formatting (timestamps, bytes, percentages).
 * - Row highlighting based on event type (start/end).
 */
export default function DataTable({ rows }) {
  if (!rows || rows.length === 0) return null;

  /** Formats a unix timestamp (seconds) to a locale string. */
  const formatTimestamp = (sec) => {
    const n = Number(sec);
    if (!Number.isFinite(n)) return '—';
    return new Date(n * 1000).toLocaleString();
  };

  /**
   * Renders the content of a table cell based on the column key.
   * Handles special formatting for events, timestamps, bytes, and arrays.
   */
  const formatCell = (key, value, row) => {
    if (key === 'event') {
      if (row.event === 'job_start') return (
        <span className="inline-flex items-center rounded-full bg-green-100 text-green-800 px-2 py-0.5 text-xs dark:bg-green-900/30 dark:text-green-200">
          Job Start
        </span>
      );
      if (row.event === 'job_end') return (
        <span className="inline-flex items-center rounded-full bg-blue-100 text-blue-800 px-2 py-0.5 text-xs dark:bg-blue-900/30 dark:text-blue-200">
          Job End
        </span>
      );
      return '—';
    }

    if (key === 't') {
      return formatTimestamp(value);
    }

    if (key === 'rss_bytes_sum' && Number.isFinite(value)) {
      return formatBytes(value);
    }

    if (key === 'booked_mem_bytes' && Number.isFinite(value)) {
      return formatBytes(value);
    }

    if (key === 'cpu_eff_pct' && Number.isFinite(value)) {
      return `${value.toFixed(1)}%`;
    }

    if (key === 'system_cpu_efficiency' && Number.isFinite(value)) {
      // this is sum of per-CPU busy%; keep as ratio (0–n)
      return value.toFixed(1);
    }

    if (Array.isArray(value)) {
      return `[${value.map(v => (typeof v === 'number' ? Number(v).toFixed(1) : String(v))).join(', ')}]`;
    }

    if (value === null || value === undefined || value === '') return '—';
    return String(value);
  };

  /** Returns a CSS class for the row based on the event type. */
  const rowClass = (row) => {
    if (row.event === 'job_start') return 'bg-green-50/60 dark:bg-green-900/10';
    if (row.event === 'job_end') return 'bg-blue-50/60 dark:bg-blue-900/10';
    return ''; // regular sample row
  };

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full text-xs md:text-sm">
        <thead className="text-left text-gray-600 dark:text-gray-300">
          <tr>
            {headers.map(h => (
              <th key={h.key} className="py-2 pr-4 whitespace-nowrap">{h.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, idx) => (
            <tr key={idx} className={`border-t border-gray-100 dark:border-gray-700/60 ${rowClass(row)}`}>
              {headers.map(h => (
                <td key={h.key} className="py-2 pr-4 align-top whitespace-nowrap">
                  {formatCell(h.key, row[h.key], row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
