import React from 'react';
import { formatBytes } from '../utils/jobMetrics';

const headers = [
  { key: 'user_id', label: 'User ID' },
  { key: 'job_id', label: 'Job ID' },
  { key: 'queue', label: 'Queue' },
  { key: 'job_name', label: 'Job Name' },
  { key: 'project', label: 'Project' },
  { key: 't', label: 'Timestamp' },
  { key: 'allowed_cpus', label: 'Allowed CPUs' },
  { key: 'cpu_pct_sum', label: 'CPU Percent Sum' },
  { key: 'rss_bytes_sum', label: 'RSS Bytes Sum' },
  { key: 'n_procs', label: 'Process Count' },
  { key: 'system_percpu_pct', label: 'System Per-CPU Percent' },
  { key: 'tree_percpu_pct', label: 'Process Tree Per-CPU Percent' },
  { key: 'system_cpu_efficiency', label: 'System CPU Efficiency' },
  { key: 'booked_walltime', label: 'Booked Walltime' },
  { key: 'booked_walltime_sec', label: 'Booked Walltime (sec)' },
  { key: 'booked_mem', label: 'Booked Memory' },
  { key: 'booked_mem_bytes', label: 'Booked Memory (bytes)' },
];

export default function DataTable({ rows }) {
  if (!rows || rows.length === 0) return null;

  const formatCell = (key, value) => {
    if (key === 't') {
      return new Date(value * 1000).toLocaleTimeString();
    }
    if (Array.isArray(value)) {
      return JSON.stringify(value);
    }
    if (typeof value === 'object' && value !== null) {
      return JSON.stringify(value);
    }
    if(key === 'booked_mem_bytes' || key === 'booked_mem' || key === 'rss_bytes_sum'){
      return formatBytes(value);
    }
    return String(value);
  };

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full text-sm">
        <thead className="text-left text-gray-600 dark:text-gray-300">
          <tr>
            {headers.map(h => (
              <th key={h.key} className="py-2 pr-4 whitespace-nowrap">{h.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, idx) => (
            <tr key={idx} className="border-t border-gray-100 dark:border-gray-700/60">
              {headers.map(h => (
                <td key={h.key} className="py-2 pr-4 align-top whitespace-nowrap">
                  {
                    formatCell(h.key, row[h.key])
                  }
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}


