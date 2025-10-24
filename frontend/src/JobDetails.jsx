import React, { useState, useEffect, useRef, useLayoutEffect } from 'react';
import TimeSeriesChart from './components/TimeSeriesChart';
import DataTable from './components/DataTable';
import { useTheme } from './hooks/useTheme';
import {
  formatBytes,
  calculateCpuEfficiency,
  calculateMemoryUsage,
  processTimeSeriesData,
  getEfficiencyColorClass,
  formatWalltime
} from './utils/jobMetrics';

/**
 * Hook: observe an element's content box width and return a computed height
 * that maintains a 16:9 aspect ratio.
 */
function useAspectHeight(ratio = 16 / 9) {
  const ref = useRef(null);
  const [height, setHeight] = useState(400);

  useLayoutEffect(() => {
    if (!ref.current) return;

    const el = ref.current;
    const update = () => {
      const w = el.clientWidth;
      if (w > 0) setHeight(Math.round(w / ratio));
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    window.addEventListener('orientationchange', update);
    window.addEventListener('resize', update);

    return () => {
      ro.disconnect();
      window.removeEventListener('orientationchange', update);
      window.removeEventListener('resize', update);
    };
  }, [ratio]);

  return { ref, height };
}

/** Convert memory strings like "4294967296b", "4096mb", "4gb" → bytes */
const parseMemToBytes = (s) => {
  if (!s) return 0;
  const str = String(s).trim().toLowerCase();
  const num = parseFloat(str);
  if (Number.isNaN(num)) return 0;
  if (str.endsWith('gb')) return num * 1024 * 1024 * 1024;
  if (str.endsWith('mb')) return num * 1024 * 1024;
  if (str.endsWith('kb')) return num * 1024;
  // plain "b" or no/unknown unit
  return num;
};

/** Panel that renders a single metric chart at 16:9, full width of its column */
function ChartPanel({ data, metrics, averageLabel }) {
  const { ref, height } = useAspectHeight(16 / 9);

  return (
    <div ref={ref} className="relative rounded-lg border border-gray-100 dark:border-gray-700 p-4 md:p-6">
      <span className="absolute right-4 top-4 md:right-6 md:top-6 text-xs md:text-sm text-gray-500 dark:text-gray-400">
        Average: {averageLabel}
      </span>
      <TimeSeriesChart data={data} metrics={metrics} height={height} yDomain={[0, 100]} />
    </div>
  );
}

export default function JobDetails() {
  const path = typeof window !== 'undefined' ? window.location.pathname : '';
  const jobId = path.startsWith('/job/') ? path.split('/job/')[1] : null;
  const { theme, toggleTheme } = useTheme();

  const [jobData, setJobData] = useState(null);
  const [timeSeriesData, setTimeSeriesData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadJobData = () => {
      try {
        // Try to get data from sessionStorage first (from file upload)
        const storedData = sessionStorage.getItem(`job_data_${jobId}`);
        if (storedData) {
          const parsedData = JSON.parse(storedData);
          if (Array.isArray(parsedData)) {
            // Use as-is (already time-ordered during upload)
            setJobData(parsedData[0]);
            setTimeSeriesData(processTimeSeriesData(parsedData));
          } else {
            // Single record
            setJobData(parsedData);
            setTimeSeriesData(processTimeSeriesData([parsedData]));
          }
          setLoading(false);
          return;
        }

        // Fallback to API if no stored data
        const fetchJobDetails = async () => {
          try {
            const response = await fetch(`/api/test/search?job_id=${jobId}`);
            if (!response.ok) {
              throw new Error(`Failed to fetch job details: ${response.status}`);
            }
            const result = await response.json();
            const jobRecords = result.results || [];

            if (jobRecords.length === 0) {
              throw new Error('Job not found');
            }

            setJobData(jobRecords[0]);
            setTimeSeriesData(processTimeSeriesData(jobRecords));
          } catch (err) {
            setError(err.message);
          } finally {
            setLoading(false);
          }
        };

        fetchJobDetails();
      } catch (err) {
        setError('Failed to load job data');
        setLoading(false);
      }
    };

    if (jobId) {
      loadJobData();
    }
  }, [jobId]);

  const handleBackToDashboard = () => {
    window.location.href = '/';
  };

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
          <div className="text-red-500 text-6xl mb-4">⚠️</div>
          <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-2">Error</h2>
          <p className="text-gray-600 dark:text-gray-400 mb-4">{error}</p>
          <button
            onClick={handleBackToDashboard}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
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
          <div className="text-gray-500 text-6xl mb-4">📄</div>
          <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-2">Job Not Found</h2>
          <p className="text-gray-600 dark:text-gray-400 mb-4">The requested job could not be found.</p>
          <button
            onClick={handleBackToDashboard}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  // Build derived series for chart and averages (per-record calculations)
  const fallbackNumCpus = Array.isArray(jobData.allowed_cpus) ? jobData.allowed_cpus.length : 0;

  // Ensure mem% = rss_bytes_sum / booked_mem_bytes (derive bytes if missing)
  const derivedSeries = timeSeriesData.map(d => {
    const nCpus = Array.isArray(d.allowed_cpus) ? d.allowed_cpus.length : fallbackNumCpus;

    const bookedBytes =
      (typeof d.booked_mem_bytes === 'number' && d.booked_mem_bytes > 0)
        ? d.booked_mem_bytes
        : parseMemToBytes(d.booked_mem) ||
          (typeof jobData.booked_mem_bytes === 'number' && jobData.booked_mem_bytes > 0
            ? jobData.booked_mem_bytes
            : parseMemToBytes(jobData.booked_mem));

    const rssSum = typeof d.rss_bytes_sum === 'number' ? d.rss_bytes_sum : 0;
    const sysEff = typeof d.system_cpu_efficiency === 'number' ? d.system_cpu_efficiency : 0;

    const cpuPct = nCpus > 0 ? (sysEff / (nCpus * 100)) * 100 : 0;
    const memPct = bookedBytes > 0 ? (rssSum / bookedBytes) * 100 : 0;

    return { t: d.t, cpu_eff_pct: cpuPct, mem_pct: memPct };
  });

  const avgCpu = derivedSeries.length ? (derivedSeries.reduce((s, d) => s + d.cpu_eff_pct, 0) / derivedSeries.length) : 0;
  const avgMem = derivedSeries.length ? (derivedSeries.reduce((s, d) => s + d.mem_pct, 0) / derivedSeries.length) : 0;

  // Single-metric configs for side-by-side charts
  const cpuMetric = [{ key: 'cpu_eff_pct', label: 'CPU Efficiency (%)', unit: '%', color: 'text-blue-600 dark:text-blue-400' }];
  const memMetric = [{ key: 'mem_pct', label: 'Memory Usage (%)', unit: '%', color: 'text-purple-600 dark:text-purple-400' }];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <nav className="bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={handleBackToDashboard}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <h1 className="text-xl font-semibold text-gray-900 dark:text-white">Job Details</h1>
          </div>

          <div className="flex items-center gap-4">
            {/* All job information in one line */}
            <div className="flex items-center gap-6 text-sm text-gray-600 dark:text-gray-300">
              <span>Job ID: <span className="font-mono text-gray-900 dark:text-white">{jobId}</span></span>
              <span>User: <span className="font-mono text-gray-900 dark:text-white">{jobData.user_id}</span></span>
              <span>Queue: <span className="text-gray-900 dark:text-white">{jobData.queue}</span></span>
              <span>Job: <span className="text-gray-900 dark:text-white">{jobData.job_name}</span></span>
              <span>Project: <span className="text-gray-900 dark:text-white">{jobData.project}</span></span>
            </div>

            {/* Theme toggle button */}
            <button onClick={toggleTheme} className="inline-flex items-center px-3 py-1.5 rounded-md bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600" title="Toggle dark mode">
              {theme === 'dark' ? (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
              ) : (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 9.003 0 008.354-5.646z" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
        <div className="space-y-6">

          {/* Time Series Charts - side by side, each full width of its column with 16:9 */}
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 md:p-8 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 md:mb-6">Performance Metrics</h2>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8">
              {/* CPU (left) */}
              <ChartPanel
                data={derivedSeries}
                metrics={cpuMetric}
                averageLabel={`${avgCpu.toFixed(1)}%`}
              />

              {/* Memory (right) */}
              <ChartPanel
                data={derivedSeries}
                metrics={memMetric}
                averageLabel={`${avgMem.toFixed(1)}%`}
              />
            </div>
          </div>

          {/* Averages */}
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Overall Averages</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="flex flex-col items-center">
                <label className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-4">Average CPU Efficiency</label>
                <div className="relative">
                  <svg width="120" height="120" className="transform -rotate-90">
                    <circle
                      cx="60" cy="60" r="50" fill="none" stroke="currentColor" strokeWidth="8"
                      className="opacity-20"
                    />
                    <circle
                      cx="60" cy="60" r="50" fill="none" stroke="currentColor" strokeWidth="8"
                      strokeDasharray={`${2 * Math.PI * 50}`}
                      strokeDashoffset={`${2 * Math.PI * 50 * (1 - avgCpu / 100)}`}
                      strokeLinecap="round"
                      className={`${avgCpu >= 70 ? 'text-green-600 dark:text-green-400' :
                        avgCpu >= 40 ? 'text-yellow-600 dark:text-yellow-400' :
                          'text-red-600 dark:text-red-400'}`}
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className={`text-2xl font-bold ${avgCpu >= 70 ? 'text-green-600 dark:text-green-400' :
                      avgCpu >= 40 ? 'text-yellow-600 dark:text-yellow-400' :
                        'text-red-600 dark:text-red-400'}`}>
                      {avgCpu.toFixed(1)}%
                    </span>
                  </div>
                </div>
                {/* Recommendation note for CPU underutilization */}
                {(avgCpu < 70) && (
                  <div className="mt-2 text-center">
                    <p className="text-sm font-medium text-gray-800 dark:text-gray-200">
                      {avgCpu < 40 ? 'Severe underutilization' : 'Moderate underutilization'}
                    </p>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                      Consider requesting fewer resources next time
                    </p>
                  </div>
                )}
              </div>
              <div className="flex flex-col items-center">
                <label className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-4">Average Memory Usage</label>
                <div className="relative">
                  <svg width="120" height="120" className="transform -rotate-90">
                    <circle
                      cx="60" cy="60" r="50" fill="none" stroke="currentColor" strokeWidth="8"
                      className="opacity-20"
                    />
                    <circle
                      cx="60" cy="60" r="50" fill="none" stroke="currentColor" strokeWidth="8"
                      strokeDasharray={`${2 * Math.PI * 50}`}
                      strokeDashoffset={`${2 * Math.PI * 50 * (1 - avgMem / 100)}`}
                      strokeLinecap="round"
                      className={`${avgMem >= 70 ? 'text-green-600 dark:text-green-400' :
                        avgMem >= 40 ? 'text-yellow-600 dark:text-yellow-400' :
                          'text-red-600 dark:text-red-400'}`}
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className={`text-2xl font-bold ${avgMem >= 70 ? 'text-green-600 dark:text-green-400' :
                      avgMem >= 40 ? 'text-yellow-600 dark:text-yellow-400' :
                        'text-red-600 dark:text-red-400'}`}>
                      {avgMem.toFixed(1)}%
                    </span>
                  </div>
                </div>
                {/* Recommendation note for Memory underutilization */}
                {(avgMem < 70) && (
                  <div className="mt-2 text-center">
                    <p className="text-sm font-medium text-gray-800 dark:text-gray-200">
                      {avgMem < 40 ? 'Severe underutilization' : 'Moderate underutilization'}
                    </p>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                      Consider requesting fewer resources next time
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Raw Data Table */}
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Uploaded Data</h2>
            <DataTable rows={timeSeriesData} />
          </div>

          {/* Actions */}
          <div className="flex justify-end space-x-3">
            <button
              onClick={handleBackToDashboard}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600 rounded-md"
            >
              Back to Dashboard
            </button>
            <button
              onClick={() => window.print()}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md"
            >
              Print Details
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
