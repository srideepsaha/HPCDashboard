import React, { useState, useEffect } from 'react';

export default function JobDetails() {
  // Extract jobId from URL path
  const path = typeof window !== 'undefined' ? window.location.pathname : '';
  const jobId = path.startsWith('/job/') ? path.split('/job/')[1] : null;

  const [jobData, setJobData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchJobDetails = async () => {
      try {
        const response = await fetch(`/api/jobs/${jobId}`);
        if (!response.ok) {
          throw new Error(`Failed to fetch job details: ${response.status}`);
        }
        const data = await response.json();
        setJobData(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    if (jobId) {
      fetchJobDetails();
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

  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatTimestamp = (timestamp) => {
    return new Date(timestamp * 1000).toLocaleString();
  };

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
          <div className="text-sm text-gray-500 dark:text-gray-400">
            Job ID: {jobId}
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
        <div className="space-y-6">
          {/* Basic Information */}
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Basic Information</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-500 dark:text-gray-400">User ID</label>
                <p className="text-gray-900 dark:text-white font-mono">{jobData.user_id || 'N/A'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Job ID</label>
                <p className="text-gray-900 dark:text-white font-mono">{jobData.job_id || 'N/A'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Queue</label>
                <p className="text-gray-900 dark:text-white">{jobData.queue || 'N/A'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Job Name</label>
                <p className="text-gray-900 dark:text-white">{jobData.job_name || 'N/A'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Project</label>
                <p className="text-gray-900 dark:text-white">{jobData.project || 'N/A'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Timestamp</label>
                <p className="text-gray-900 dark:text-white">{jobData.t ? formatTimestamp(jobData.t) : 'N/A'}</p>
              </div>
            </div>
          </div>

          {/* Resource Information */}
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Resource Information</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Allowed CPUs</label>
                <p className="text-gray-900 dark:text-white">
                  {jobData.allowed_cpus ? `[${jobData.allowed_cpus.join(', ')}]` : 'N/A'}
                </p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500 dark:text-gray-400">CPU Percent Sum</label>
                <p className="text-gray-900 dark:text-white">{jobData.cpu_pct_sum || 'N/A'}%</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500 dark:text-gray-400">RSS Bytes Sum</label>
                <p className="text-gray-900 dark:text-white">
                  {jobData.rss_bytes_sum ? formatBytes(jobData.rss_bytes_sum) : 'N/A'}
                </p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Number of Processes</label>
                <p className="text-gray-900 dark:text-white">{jobData.n_procs || 'N/A'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500 dark:text-gray-400">System CPU Efficiency</label>
                <p className="text-gray-900 dark:text-white">{jobData.system_cpu_efficiency || 'N/A'}%</p>
              </div>
            </div>
          </div>

          {/* CPU Performance Data */}
          {(jobData.system_percpu_pct || jobData.tree_percpu_pct) && (
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">CPU Performance Data</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {jobData.system_percpu_pct && (
                  <div>
                    <label className="text-sm font-medium text-gray-500 dark:text-gray-400">System Per-CPU Percent</label>
                    <p className="text-gray-900 dark:text-white">
                      [{jobData.system_percpu_pct.map((val, index) => (
                        <span key={index}>
                          {val}%{index < jobData.system_percpu_pct.length - 1 ? ', ' : ''}
                        </span>
                      ))}]
                    </p>
                  </div>
                )}
                {jobData.tree_percpu_pct && (
                  <div>
                    <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Tree Per-CPU Percent</label>
                    <p className="text-gray-900 dark:text-white">
                      [{jobData.tree_percpu_pct.map((val, index) => (
                        <span key={index}>
                          {val}%{index < jobData.tree_percpu_pct.length - 1 ? ', ' : ''}
                        </span>
                      ))}]
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Resource Booking */}
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Resource Booking</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Booked Walltime</label>
                <p className="text-gray-900 dark:text-white">{jobData.booked_walltime || 'N/A'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Booked Walltime (seconds)</label>
                <p className="text-gray-900 dark:text-white">{jobData.booked_walltime_sec || 'N/A'}s</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Booked Memory</label>
                <p className="text-gray-900 dark:text-white">{jobData.booked_mem || 'N/A'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Booked Memory (bytes)</label>
                <p className="text-gray-900 dark:text-white">
                  {jobData.booked_mem_bytes ? formatBytes(jobData.booked_mem_bytes) : 'N/A'}
                </p>
              </div>
            </div>
          </div>

          {/* Metrics (if available) */}
          {jobData.metrics && (
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Additional Metrics</h2>
              <pre className="bg-gray-50 dark:bg-gray-700 p-4 rounded-md overflow-x-auto text-sm">
                {JSON.stringify(jobData.metrics, null, 2)}
              </pre>
            </div>
          )}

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
