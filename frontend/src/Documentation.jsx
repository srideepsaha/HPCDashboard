import React from 'react';

export default function Documentation() {
  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 dark:bg-gray-900 dark:text-gray-100">
      {/* Top Nav */}
      <nav className="sticky top-0 z-10 backdrop-blur bg-white/75 dark:bg-gray-800/70 border-b border-gray-200 dark:border-gray-700">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => window.history.back()}
              className="inline-flex items-center text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Back
            </button>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => window.location.href = '/dashboard'}
              className="inline-flex items-center px-3 py-1.5 rounded-md bg-blue-600 text-white hover:bg-blue-700"
            >
              Dashboard
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-gray-100 mb-2">Documentation</h1>
          <p className="text-lg text-gray-600 dark:text-gray-400">Learn how to use the HPC Resource Dashboard</p>
        </div>

        <div className="space-y-12">
          {/* Overview */}
          <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 shadow-sm">
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-gray-100 mb-4">Overview</h2>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
              The HPC Resource Dashboard is a comprehensive tool for monitoring and analyzing high-performance computing job performance. 
              It helps you track CPU efficiency, memory usage, and resource utilization across your computing jobs.
            </p>
          </section>

          {/* Getting Started */}
          <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 shadow-sm">
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-gray-100 mb-6">Getting Started</h2>
            <div className="space-y-6">
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 flex items-center justify-center text-lg font-semibold">1</div>
                <div>
                  <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">Upload Job Data</h3>
                  <p className="text-gray-600 dark:text-gray-400 mt-1">
                    Click the "New Job" button in the navigation bar to open the job submission modal.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 flex items-center justify-center text-lg font-semibold">2</div>
                <div>
                  <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">Choose Your Method</h3>
                  <p className="text-gray-600 dark:text-gray-400 mt-1">
                    Upload a JSON/NDJSON log file.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 flex items-center justify-center text-lg font-semibold">3</div>
                <div>
                  <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">View Results</h3>
                  <p className="text-gray-600 dark:text-gray-400 mt-1">
                    After uploading, you'll be redirected to the job details page with comprehensive metrics and visualizations.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* File Upload Guide */}
          <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 shadow-sm">
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-gray-100 mb-4">Uploading Log Files</h2>
            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-5 space-y-4">
              <h3 className="text-lg font-medium text-blue-900 dark:text-blue-200">Supported Formats</h3>
              <ul className="space-y-3">
                <li className="flex items-start gap-3 text-blue-800 dark:text-blue-300">
                  <svg className="w-6 h-6 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <div>
                    <strong>JSON:</strong> Array of job metrics objects
                    <code className="block mt-1 bg-blue-100 dark:bg-blue-800 px-2 py-1 rounded text-xs font-mono">
                      [&#123;"job_id": "...", "cpu_pct_sum": 280.5, ...&#125;, ...]
                    </code>
                  </div>
                </li>
                <li className="flex items-start gap-3 text-blue-800 dark:text-blue-300">
                  <svg className="w-6 h-6 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <div>
                    <strong>NDJSON:</strong> Newline-delimited JSON (one object per line)
                    <code className="block mt-1 bg-blue-100 dark:bg-blue-800 px-2 py-1 rounded text-xs font-mono">
                      &#123;"job_id": "...", "cpu_pct_sum": 280.5&#125;<br/>
                      &#123;"job_id": "...", "cpu_pct_sum": 253.9&#125;
                    </code>
                  </div>
                </li>
              </ul>
              <div className="pt-3 border-t border-blue-200 dark:border-blue-800">
                <p className="text-sm text-blue-800 dark:text-blue-300 font-medium mb-2">Important Note:</p>
                <p className="text-sm text-blue-700 dark:text-blue-400">
                  Event markers (lines with <code className="bg-blue-100 dark:bg-blue-800 px-1.5 py-0.5 rounded font-mono">"event"</code> field like 
                  <code className="bg-blue-100 dark:bg-blue-800 px-1.5 py-0.5 rounded font-mono">job_start</code> or 
                  <code className="bg-blue-100 dark:bg-blue-800 px-1.5 py-0.5 rounded font-mono">job_end</code>) are automatically filtered out. 
                  Only metrics data will be displayed in the table and charts.
                </p>
              </div>
            </div>
          </section>

          {/* Live Logging */}
          <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 shadow-sm">
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-gray-100 mb-6">Real-Time Job Monitoring</h2>
            
            <div className="mb-6">
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
                The HPC Resource Dashboard supports <strong>real-time streaming</strong> of job metrics as your HPC jobs are running. 
                This live logging feature allows you to monitor resource usage without waiting for job completion.
              </p>
            </div>

            <div className="bg-gradient-to-r from-purple-50 to-indigo-50 dark:from-purple-900/20 dark:to-indigo-900/20 border border-purple-200 dark:border-purple-800 rounded-lg p-6 mb-6">
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0">
                  <svg className="w-8 h-8 text-purple-600 dark:text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-purple-900 dark:text-purple-200 mb-3">How Live Streaming Works</h3>
                  <div className="space-y-3 text-purple-800 dark:text-purple-300">
                    <div className="flex items-start gap-3">
                      <span className="flex-shrink-0 w-6 h-6 rounded-full bg-purple-600 dark:bg-purple-500 text-white flex items-center justify-center text-sm font-bold">1</span>
                      <p><strong>Job Execution:</strong> Your HPC job runs with the monitoring script that captures resource metrics (CPU, memory, processes) at regular intervals.</p>
                    </div>
                    <div className="flex items-start gap-3">
                      <span className="flex-shrink-0 w-6 h-6 rounded-full bg-purple-600 dark:bg-purple-500 text-white flex items-center justify-center text-sm font-bold">2</span>
                      <p><strong>Stream Ingestion:</strong> Metrics are sent in real-time via HTTP POST to the dashboard's ingestion API endpoint using Server-Sent Events (SSE).</p>
                    </div>
                    <div className="flex items-start gap-3">
                      <span className="flex-shrink-0 w-6 h-6 rounded-full bg-purple-600 dark:bg-purple-500 text-white flex items-center justify-center text-sm font-bold">3</span>
                      <p><strong>Live Dashboard Updates:</strong> The dashboard automatically refreshes to display new metrics as they arrive, showing up-to-date job performance.</p>
                    </div>
                    <div className="flex items-start gap-3">
                      <span className="flex-shrink-0 w-6 h-6 rounded-full bg-purple-600 dark:bg-purple-500 text-white flex items-center justify-center text-sm font-bold">4</span>
                      <p><strong>Real-Time Notifications:</strong> You receive instant notifications about job status changes, completion, or failures through the notification bell icon.</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-lg p-5">
                <div className="flex items-center gap-3 mb-3">
                  <svg className="w-6 h-6 text-emerald-600 dark:text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <h3 className="text-lg font-semibold text-emerald-900 dark:text-emerald-200">Benefits</h3>
                </div>
                <ul className="space-y-2 text-emerald-800 dark:text-emerald-300 text-sm">
                  <li className="flex items-start gap-2">
                    <span className="text-emerald-600 dark:text-emerald-400 mt-0.5">✓</span>
                    <span>Monitor jobs in progress without SSH access</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-emerald-600 dark:text-emerald-400 mt-0.5">✓</span>
                    <span>Identify resource issues while job is still running</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-emerald-600 dark:text-emerald-400 mt-0.5">✓</span>
                    <span>Cancel inefficient jobs early to save resources</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-emerald-600 dark:text-emerald-400 mt-0.5">✓</span>
                    <span>Receive instant alerts on job completion or errors</span>
                  </li>
                </ul>
              </div>

              <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-5">
                <div className="flex items-center gap-3 mb-3">
                  <svg className="w-6 h-6 text-amber-600 dark:text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  <h3 className="text-lg font-semibold text-amber-900 dark:text-amber-200">Technical Details</h3>
                </div>
                <ul className="space-y-2 text-amber-800 dark:text-amber-300 text-sm">
                  <li className="flex items-start gap-2">
                    <span className="text-amber-600 dark:text-amber-400 mt-0.5">•</span>
                    <span>Uses Server-Sent Events (SSE) for efficient streaming</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-amber-600 dark:text-amber-400 mt-0.5">•</span>
                    <span>Metrics collected at configurable intervals (default: 1s)</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-amber-600 dark:text-amber-400 mt-0.5">•</span>
                    <span>Automatic reconnection on connection loss</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-amber-600 dark:text-amber-400 mt-0.5">•</span>
                    <span>Secure token-based authentication</span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-5">
              <h3 className="text-lg font-semibold text-blue-900 dark:text-blue-200 mb-3 flex items-center gap-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Setting Up Live Streaming
              </h3>
              <p className="text-blue-800 dark:text-blue-300 mb-3 text-sm">
                To enable real-time monitoring for your HPC jobs, use the monitoring script with the API endpoint:
              </p>
              <div className="bg-blue-100 dark:bg-blue-900/40 rounded p-3 font-mono text-xs text-blue-900 dark:text-blue-200 overflow-x-auto">
                <code>
                  ./gadi-app run --target "your_command" \<br />
                  &nbsp;&nbsp;--api-base "https://your-dashboard-url" \<br />
                  &nbsp;&nbsp;--api-token "your-ingest-token"
                </code>
              </div>
              <p className="text-blue-800 dark:text-blue-300 mt-3 text-sm">
                <strong>Note:</strong> You can find your ingest token in the Profile page under the "API Access" section.
              </p>
            </div>
          </section>

          {/* Required Fields */}
          <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 shadow-sm">
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-gray-100 mb-6">Required Data Fields</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-gray-50 dark:bg-gray-700/40 rounded-lg p-5">
                <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-3 flex items-center gap-2">
                  <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2" />
                  </svg>
                  Job Identification
                </h3>
                <ul className="space-y-2 text-gray-600 dark:text-gray-400">
                  <li className="flex items-start gap-2">
                    <code className="text-sm font-mono bg-gray-200 dark:bg-gray-600 px-2 py-0.5 rounded">user_id</code>
                    <span className="text-sm">User identifier</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <code className="text-sm font-mono bg-gray-200 dark:bg-gray-600 px-2 py-0.5 rounded">job_id</code>
                    <span className="text-sm">Unique job ID</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <code className="text-sm font-mono bg-gray-200 dark:bg-gray-600 px-2 py-0.5 rounded">job_name</code>
                    <span className="text-sm">Job name</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <code className="text-sm font-mono bg-gray-200 dark:bg-gray-600 px-2 py-0.5 rounded">project</code>
                    <span className="text-sm">Project name</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <code className="text-sm font-mono bg-gray-200 dark:bg-gray-600 px-2 py-0.5 rounded">queue</code>
                    <span className="text-sm">Queue name</span>
                  </li>
                </ul>
              </div>
              <div className="bg-gray-50 dark:bg-gray-700/40 rounded-lg p-5">
                <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-3 flex items-center gap-2">
                  <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                  Resource Metrics
                </h3>
                <ul className="space-y-2 text-gray-600 dark:text-gray-400">
                  <li className="flex items-start gap-2">
                    <code className="text-sm font-mono bg-gray-200 dark:bg-gray-600 px-2 py-0.5 rounded">cpu_pct_sum</code>
                    <span className="text-sm">Total CPU usage</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <code className="text-sm font-mono bg-gray-200 dark:bg-gray-600 px-2 py-0.5 rounded">rss_bytes_sum</code>
                    <span className="text-sm">Memory usage (bytes)</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <code className="text-sm font-mono bg-gray-200 dark:bg-gray-600 px-2 py-0.5 rounded">allowed_cpus</code>
                    <span className="text-sm">CPU allocation array</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <code className="text-sm font-mono bg-gray-200 dark:bg-gray-600 px-2 py-0.5 rounded">n_procs</code>
                    <span className="text-sm">Process count</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <code className="text-sm font-mono bg-gray-200 dark:bg-gray-600 px-2 py-0.5 rounded">t</code>
                    <span className="text-sm">Unix timestamp</span>
                  </li>
                </ul>
              </div>
            </div>
          </section>

          {/* Understanding Metrics */}
          <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 shadow-sm">
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-gray-100 mb-6">Understanding Metrics</h2>
            <div className="space-y-6">
              <div className="border-l-4 border-green-500 pl-5 py-2">
                <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">CPU Efficiency</h3>
                <p className="text-gray-600 dark:text-gray-400 mb-3">
                  Shows how effectively your job uses allocated CPU resources. Higher percentages indicate better utilization.
                </p>
                <div className="space-y-1 text-sm">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-green-600"></span>
                    <span className="text-green-600 dark:text-green-400 font-medium">&gt;70% = Excellent</span>
                    <span className="text-gray-500">- Optimal resource utilization</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-yellow-500"></span>
                    <span className="text-yellow-600 dark:text-yellow-400 font-medium">40-70% = Good</span>
                    <span className="text-gray-500">- Acceptable performance</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-red-600"></span>
                    <span className="text-red-600 dark:text-red-400 font-medium">&lt;40% = Needs Optimization</span>
                    <span className="text-gray-500">- Consider reducing CPU allocation</span>
                  </div>
                </div>
              </div>

              <div className="border-l-4 border-purple-500 pl-5 py-2">
                <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">Memory Usage</h3>
                <p className="text-gray-600 dark:text-gray-400">
                  Displays memory consumption relative to booked memory. Helps identify over or under-provisioning.
                  High memory usage (&gt;90%) may indicate need for more allocation, while low usage (&lt;30%) suggests over-provisioning.
                </p>
              </div>

              <div className="border-l-4 border-blue-500 pl-5 py-2">
                <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">Time Series Charts</h3>
                <p className="text-gray-600 dark:text-gray-400">
                  Visualize how resource usage changes over the job's runtime to identify patterns and bottlenecks.
                  Spikes or dips in the charts can indicate initialization, I/O operations, or computational phases.
                </p>
              </div>
            </div>
          </section>

          {/* Database Cleaner */}
          <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 shadow-sm">
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-gray-100 mb-4">Database Cleaner</h2>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
              The dashboard automatically maintains data quality by detecting and cleaning up incomplete job records.
            </p>
            <div className="bg-teal-50 dark:bg-teal-900/20 border border-teal-200 dark:border-teal-800 rounded-lg p-5">
              <ul className="space-y-3 text-gray-700 dark:text-gray-300">
                <li className="flex items-start gap-3">
                  <svg className="w-6 h-6 mt-0.5 flex-shrink-0 text-teal-600 dark:text-teal-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span><strong>Automatic cleanup:</strong> Jobs that don't receive a final completion record (due to network issues or stream interruptions) are automatically detected and marked as incomplete.</span>
                </li>
                <li className="flex items-start gap-3">
                  <svg className="w-6 h-6 mt-0.5 flex-shrink-0 text-teal-600 dark:text-teal-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span><strong>Grace period:</strong> The system waits until a job exceeds its booked runtime plus 10 minutes before marking it as incomplete, giving time for delayed completion records to arrive.</span>
                </li>
                <li className="flex items-start gap-3">
                  <svg className="w-6 h-6 mt-0.5 flex-shrink-0 text-teal-600 dark:text-teal-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  <span><strong>Regular scanning:</strong> The cleaner runs once at startup and then every 10 seconds by default, ensuring stuck jobs are promptly identified.</span>
                </li>
                <li className="flex items-start gap-3">
                  <svg className="w-6 h-6 mt-0.5 flex-shrink-0 text-teal-600 dark:text-teal-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  <span><strong>Configurable:</strong> The cleanup interval and grace period can be adjusted in the backend configuration if needed for your environment.</span>
                </li>
              </ul>
            </div>
          </section>

          {/* Automatic Resource Recommendations */}
          <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 shadow-sm">
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-gray-100 mb-4">Automatic Resource Recommendations</h2>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
              When viewing job details, the dashboard automatically suggests optimized CPU and memory requests for future runs based on actual usage patterns.
            </p>
            <div className="bg-gradient-to-r from-emerald-50 to-cyan-50 dark:from-emerald-900/20 dark:to-cyan-900/20 border border-emerald-200 dark:border-emerald-800 rounded-lg p-5">
              <ul className="space-y-3 text-gray-700 dark:text-gray-300">
                <li className="flex items-start gap-3">
                  <svg className="w-6 h-6 mt-0.5 flex-shrink-0 text-emerald-600 dark:text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                  <span><strong>Smart sizing:</strong> Recommendations are calculated from your job's peak CPU and memory usage, plus a configurable safety margin (default 10%) to ensure adequate resources.</span>
                </li>
                <li className="flex items-start gap-3">
                  <svg className="w-6 h-6 mt-0.5 flex-shrink-0 text-emerald-600 dark:text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                  </svg>
                  <span><strong>Adjustable safety margin:</strong> You can increase or decrease the safety buffer to match your preferences. Your chosen margin persists across sessions.</span>
                </li>
                <li className="flex items-start gap-3">
                  <svg className="w-6 h-6 mt-0.5 flex-shrink-0 text-emerald-600 dark:text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                  <span><strong>Failed job protection:</strong> For jobs that failed, the system never recommends downscaling. Instead, it ensures at least 150% of the previous resources to help resolve the failure.</span>
                </li>
                <li className="flex items-start gap-3">
                  <svg className="w-6 h-6 mt-0.5 flex-shrink-0 text-emerald-600 dark:text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" />
                  </svg>
                  <span><strong>Practical rounding:</strong> CPU recommendations are rounded up to whole cores, and memory to the nearest GB (or MB/KB for allocations under 1 GB), making them ready to use in your job scripts.</span>
                </li>
              </ul>
            </div>
          </section>

          {/* Key Features */}
          <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 shadow-sm">
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-gray-100 mb-6">Key Features</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 w-12 h-12 rounded-lg bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center">
                  <svg className="w-7 h-7 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-1">Real-time Monitoring</h3>
                  <p className="text-gray-600 dark:text-gray-400">Track job performance with detailed time-series data captured at regular intervals</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 w-12 h-12 rounded-lg bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center">
                  <svg className="w-7 h-7 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-1">Interactive Charts</h3>
                  <p className="text-gray-600 dark:text-gray-400">Visualize CPU and memory trends over time with dynamic, responsive charts</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 w-12 h-12 rounded-lg bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center">
                  <svg className="w-7 h-7 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-1">Data Export</h3>
                  <p className="text-gray-600 dark:text-gray-400">Export job data in PDF or CSV formats for reports and further analysis</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 w-12 h-12 rounded-lg bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center">
                  <svg className="w-7 h-7 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-1">Detailed Tables</h3>
                  <p className="text-gray-600 dark:text-gray-400">View granular metrics in comprehensive, easy-to-read data tables</p>
                </div>
              </div>
            </div>
          </section>

          {/* Tips */}
          <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 shadow-sm">
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-gray-100 mb-6">Tips for Best Results</h2>
            <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-5">
              <ul className="space-y-3">
                <li className="flex items-start gap-3 text-yellow-900 dark:text-yellow-200">
                  <svg className="w-6 h-6 mt-0.5 flex-shrink-0 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span><strong>Upload complete log files</strong> for comprehensive analysis - partial logs may not show the full picture</span>
                </li>
                <li className="flex items-start gap-3 text-yellow-900 dark:text-yellow-200">
                  <svg className="w-6 h-6 mt-0.5 flex-shrink-0 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span><strong>Check CPU efficiency trends</strong> to optimize resource allocation and reduce waste</span>
                </li>
                <li className="flex items-start gap-3 text-yellow-900 dark:text-yellow-200">
                  <svg className="w-6 h-6 mt-0.5 flex-shrink-0 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span><strong>Use time series charts</strong> to identify performance bottlenecks and optimize job parameters</span>
                </li>
                <li className="flex items-start gap-3 text-yellow-900 dark:text-yellow-200">
                  <svg className="w-6 h-6 mt-0.5 flex-shrink-0 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span><strong>Compare multiple jobs</strong> to establish performance baselines and identify anomalies</span>
                </li>
              </ul>
            </div>
          </section>

          {/* Backend API */}
          <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 shadow-sm">
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-gray-100 mb-4">Backend API Reference</h2>
            <p className="text-gray-700 dark:text-gray-300 mb-6">
              The HPC Resource Dashboard backend provides a RESTful API for job data ingestion, retrieval, and management.
            </p>

            {/* Base URL */}
            <div className="bg-gray-50 dark:bg-gray-700/40 rounded-lg p-4 mb-6">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-2">Base URL</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">Development:</p>
              <code className="block bg-gray-200 dark:bg-gray-600 px-3 py-2 rounded font-mono text-sm">http://localhost:5001/</code>
            </div>

            {/* Authentication */}
            <div className="mb-6">
              <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-3 flex items-center gap-2">
                <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
                Authentication
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                  <h4 className="font-medium text-blue-900 dark:text-blue-200 mb-2">Scheme</h4>
                  <p className="text-sm text-blue-800 dark:text-blue-300">HTTP Bearer (JWT) via Clerk</p>
                  <div className="mt-2 bg-gray-900 dark:bg-black rounded p-2 font-mono text-xs text-gray-100">
                    <code>Authorization: Bearer &lt;JWT&gt;</code>
                  </div>
                </div>
                
                <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
                  <h4 className="font-medium text-green-900 dark:text-green-200 mb-2">Testing Tip</h4>
                  <p className="text-xs text-green-800 dark:text-green-300">Get a token in the browser console:</p>
                  <div className="mt-2 bg-gray-900 dark:bg-black rounded p-2 font-mono text-xs text-gray-100 overflow-x-auto">
                    <code>await window.Clerk.session.getToken(&#123; template: "Authentication" &#125;)</code>
                  </div>
                </div>
              </div>

              {/* Access Control */}
              <div className="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 border border-purple-200 dark:border-purple-800 rounded-lg p-4">
                <h4 className="font-semibold text-purple-900 dark:text-purple-200 mb-3">Access Control</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="font-medium text-purple-800 dark:text-purple-300 mb-1">User Role:</p>
                    <ul className="space-y-1 text-purple-700 dark:text-purple-400">
                      <li>• View only their own jobs</li>
                      <li>• Ingest only their own data</li>
                      <li>• Delete only their own jobs</li>
                    </ul>
                  </div>
                  <div>
                    <p className="font-medium text-pink-800 dark:text-pink-300 mb-1">Admin Role:</p>
                    <ul className="space-y-1 text-pink-700 dark:text-pink-400">
                      <li>• View all jobs from all users</li>
                      <li>• Ingest data for any user</li>
                      <li>• Delete any job</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            {/* Data Flow */}
            <div className="mb-6">
              <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-3 flex items-center gap-2">
                <svg className="w-6 h-6 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                </svg>
                Data Flow
              </h3>
              <div className="bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-800 rounded-lg p-4">
                <p className="text-indigo-800 dark:text-indigo-300 text-sm mb-3">
                  Clients insert JSON/NDJSON into <code className="bg-indigo-100 dark:bg-indigo-800 px-1.5 py-0.5 rounded font-mono text-xs">job_insert_buffer</code>. 
                  A database trigger automatically normalizes data into internal tables and views (e.g., 
                  <code className="bg-indigo-100 dark:bg-indigo-800 px-1.5 py-0.5 rounded font-mono text-xs">vw_job_overview</code>, 
                  <code className="bg-indigo-100 dark:bg-indigo-800 px-1.5 py-0.5 rounded font-mono text-xs">vw_job_detail</code>).
                </p>
                <p className="text-xs text-indigo-700 dark:text-indigo-400 font-medium">
                  ⚠️ Do not query the buffer directly - always use the provided views.
                </p>
              </div>
            </div>

            {/* Key Endpoints */}
            <div className="mb-6">
              <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">Key API Endpoints</h3>
              
              {/* Ingestion Endpoints */}
              <div className="mb-5">
                <h4 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-3 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-green-500"></span>
                  Data Ingestion
                </h4>
                
                <div className="space-y-3">
                  <div className="border border-gray-200 dark:border-gray-600 rounded-lg p-3">
                    <div className="flex items-start gap-2 mb-2">
                      <span className="bg-green-100 dark:bg-green-900/40 text-green-800 dark:text-green-300 px-2 py-0.5 rounded font-mono text-xs font-semibold">POST</span>
                      <code className="text-sm font-mono text-gray-900 dark:text-gray-100">/ingest/buffer/upload</code>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400 ml-[60px]">Upload a file containing NDJSON or JSON array</p>
                  </div>
                  
                  <div className="border border-gray-200 dark:border-gray-600 rounded-lg p-3">
                    <div className="flex items-start gap-2 mb-2">
                      <span className="bg-green-100 dark:bg-green-900/40 text-green-800 dark:text-green-300 px-2 py-0.5 rounded font-mono text-xs font-semibold">POST</span>
                      <code className="text-sm font-mono text-gray-900 dark:text-gray-100">/ingest/buffer/bulk</code>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400 ml-[60px]">Send NDJSON or JSON array in request body</p>
                  </div>
                  
                  <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-3 ml-[60px]">
                    <p className="text-xs text-amber-800 dark:text-amber-300">
                      <strong>Note:</strong> Each job must first have a <code className="bg-amber-100 dark:bg-amber-800 px-1 py-0.5 rounded font-mono">job_start</code> record 
                      before psutil records can be ingested. Otherwise, a 400 error will be returned.
                    </p>
                  </div>
                </div>
              </div>

              {/* Job Retrieval */}
              <div className="mb-5">
                <h4 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-3 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                  Job Retrieval
                </h4>
                
                <div className="space-y-3">
                  <div className="border border-gray-200 dark:border-gray-600 rounded-lg p-3">
                    <div className="flex items-start gap-2 mb-2">
                      <span className="bg-blue-100 dark:bg-blue-900/40 text-blue-800 dark:text-blue-300 px-2 py-0.5 rounded font-mono text-xs font-semibold">GET</span>
                      <code className="text-sm font-mono text-gray-900 dark:text-gray-100">/jobs</code>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400 ml-[48px] mb-2">List jobs with filtering and pagination</p>
                    <details className="ml-[48px] text-xs">
                      <summary className="cursor-pointer text-blue-600 dark:text-blue-400 font-medium">Query Parameters</summary>
                      <div className="mt-2 bg-gray-50 dark:bg-gray-700/40 rounded p-2 space-y-1">
                        <p><code className="bg-gray-200 dark:bg-gray-600 px-1.5 py-0.5 rounded">project</code> - Filter by project</p>
                        <p><code className="bg-gray-200 dark:bg-gray-600 px-1.5 py-0.5 rounded">queue</code> - Filter by queue</p>
                        <p><code className="bg-gray-200 dark:bg-gray-600 px-1.5 py-0.5 rounded">status</code> - active | completed | incomplete | deleted</p>
                        <p><code className="bg-gray-200 dark:bg-gray-600 px-1.5 py-0.5 rounded">sort_by</code> - job_id | project | avg_cpu | booked_mem_gb | job_status</p>
                        <p><code className="bg-gray-200 dark:bg-gray-600 px-1.5 py-0.5 rounded">sort_dir</code> - asc | desc</p>
                        <p><code className="bg-gray-200 dark:bg-gray-600 px-1.5 py-0.5 rounded">page</code> - Page number (default: 1)</p>
                        <p><code className="bg-gray-200 dark:bg-gray-600 px-1.5 py-0.5 rounded">page_size</code> - Items per page (default: 20, max: 200)</p>
                      </div>
                    </details>
                  </div>
                  
                  <div className="border border-gray-200 dark:border-gray-600 rounded-lg p-3">
                    <div className="flex items-start gap-2 mb-2">
                      <span className="bg-blue-100 dark:bg-blue-900/40 text-blue-800 dark:text-blue-300 px-2 py-0.5 rounded font-mono text-xs font-semibold">GET</span>
                      <code className="text-sm font-mono text-gray-900 dark:text-gray-100">/jobs/&#123;job_id&#125;</code>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400 ml-[48px]">Get detailed job summary (requests vs usage)</p>
                  </div>
                  
                  <div className="border border-gray-200 dark:border-gray-600 rounded-lg p-3">
                    <div className="flex items-start gap-2 mb-2">
                      <span className="bg-blue-100 dark:bg-blue-900/40 text-blue-800 dark:text-blue-300 px-2 py-0.5 rounded font-mono text-xs font-semibold">GET</span>
                      <code className="text-sm font-mono text-gray-900 dark:text-gray-100">/jobs/&#123;job_id&#125;/timeseries</code>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400 ml-[48px]">Get time-series data for charts (CPU, memory, processes)</p>
                  </div>
                </div>
              </div>

              {/* Real-time Streaming */}
              <div className="mb-5">
                <h4 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-3 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-purple-500"></span>
                  Real-time Streaming
                </h4>
                
                <div className="space-y-3">
                  <div className="border border-gray-200 dark:border-gray-600 rounded-lg p-3">
                    <div className="flex items-start gap-2 mb-2">
                      <span className="bg-purple-100 dark:bg-purple-900/40 text-purple-800 dark:text-purple-300 px-2 py-0.5 rounded font-mono text-xs font-semibold">GET</span>
                      <code className="text-sm font-mono text-gray-900 dark:text-gray-100">/jobs/stream</code>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400 ml-[48px]">Server-Sent Events stream for job overview updates</p>
                  </div>
                  
                  <div className="border border-gray-200 dark:border-gray-600 rounded-lg p-3">
                    <div className="flex items-start gap-2 mb-2">
                      <span className="bg-purple-100 dark:bg-purple-900/40 text-purple-800 dark:text-purple-300 px-2 py-0.5 rounded font-mono text-xs font-semibold">GET</span>
                      <code className="text-sm font-mono text-gray-900 dark:text-gray-100">/jobs/&#123;job_id&#125;/stream</code>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400 ml-[48px]">Per-job live feed for real-time monitoring</p>
                  </div>
                </div>
              </div>

              {/* Job Management */}
              <div>
                <h4 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-3 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-red-500"></span>
                  Job Management
                </h4>
                
                <div className="space-y-3">
                  <div className="border border-gray-200 dark:border-gray-600 rounded-lg p-3">
                    <div className="flex items-start gap-2 mb-2">
                      <span className="bg-red-100 dark:bg-red-900/40 text-red-800 dark:text-red-300 px-2 py-0.5 rounded font-mono text-xs font-semibold">DELETE</span>
                      <code className="text-sm font-mono text-gray-900 dark:text-gray-100">/jobs/&#123;job_id&#125;</code>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400 ml-[68px]">Delete a job and all its logs</p>
                  </div>
                  
                  <div className="border border-gray-200 dark:border-gray-600 rounded-lg p-3">
                    <div className="flex items-start gap-2 mb-2">
                      <span className="bg-blue-100 dark:bg-blue-900/40 text-blue-800 dark:text-blue-300 px-2 py-0.5 rounded font-mono text-xs font-semibold">GET</span>
                      <code className="text-sm font-mono text-gray-900 dark:text-gray-100">/whoami</code>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400 ml-[48px]">Returns decoded JWT claims and user information</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Response Examples */}
            <div className="mb-6">
              <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-3">Common Response Codes</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="border border-green-300 dark:border-green-700 rounded-lg p-3">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="bg-green-100 dark:bg-green-900/40 text-green-800 dark:text-green-300 px-2 py-0.5 rounded font-mono text-xs font-bold">200</span>
                    <span className="font-medium text-green-900 dark:text-green-200">Success</span>
                  </div>
                  <p className="text-xs text-gray-600 dark:text-gray-400">Request completed successfully</p>
                </div>
                
                <div className="border border-red-300 dark:border-red-700 rounded-lg p-3">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="bg-red-100 dark:bg-red-900/40 text-red-800 dark:text-red-300 px-2 py-0.5 rounded font-mono text-xs font-bold">400</span>
                    <span className="font-medium text-red-900 dark:text-red-200">Bad Request</span>
                  </div>
                  <p className="text-xs text-gray-600 dark:text-gray-400">Invalid data or missing job_start record</p>
                </div>
                
                <div className="border border-orange-300 dark:border-orange-700 rounded-lg p-3">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="bg-orange-100 dark:bg-orange-900/40 text-orange-800 dark:text-orange-300 px-2 py-0.5 rounded font-mono text-xs font-bold">403</span>
                    <span className="font-medium text-orange-900 dark:text-orange-200">Forbidden</span>
                  </div>
                  <p className="text-xs text-gray-600 dark:text-gray-400">Non-admin trying to access/modify others' data</p>
                </div>
                
                <div className="border border-yellow-300 dark:border-yellow-700 rounded-lg p-3">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="bg-yellow-100 dark:bg-yellow-900/40 text-yellow-800 dark:text-yellow-300 px-2 py-0.5 rounded font-mono text-xs font-bold">404</span>
                    <span className="font-medium text-yellow-900 dark:text-yellow-200">Not Found</span>
                  </div>
                  <p className="text-xs text-gray-600 dark:text-gray-400">Job doesn't exist or not authorized to view</p>
                </div>
              </div>
            </div>

            <div className="bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-800 rounded-lg p-4">
              <p className="text-sm text-indigo-800 dark:text-indigo-300">
                <strong>Pro Tip:</strong> For interactive API testing, use the built-in Swagger UI documentation available at 
                <code className="bg-indigo-100 dark:bg-indigo-800 px-1.5 py-0.5 rounded font-mono text-xs ml-1">/docs</code> endpoint when running the development server.
              </p>
            </div>
          </section>

          {/* Database Operations */}
          <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 shadow-sm">
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-gray-100 mb-4">Database Operations Guide</h2>
            <p className="text-gray-700 dark:text-gray-300 mb-6">
              Essential commands and workflows for running, maintaining, backing up, and resetting the PostgreSQL database used by the HPC Resource Dashboard system.
            </p>

            {/* Database Configuration Info */}
            <div className="bg-gray-50 dark:bg-gray-700/40 rounded-lg p-4 mb-6">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-2">Configuration Details</h3>
              <ul className="space-y-1 text-sm text-gray-600 dark:text-gray-400">
                <li className="flex items-start gap-2">
                  <span className="font-mono text-gray-800 dark:text-gray-200">Docker service:</span>
                  <code className="bg-gray-200 dark:bg-gray-600 px-2 py-0.5 rounded">my_postgres</code>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono text-gray-800 dark:text-gray-200">Database name:</span>
                  <code className="bg-gray-200 dark:bg-gray-600 px-2 py-0.5 rounded">hpcrmdb</code>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono text-gray-800 dark:text-gray-200">DB user:</span>
                  <code className="bg-gray-200 dark:bg-gray-600 px-2 py-0.5 rounded">postgres_agent</code>
                </li>
              </ul>
            </div>

            {/* Reset Database */}
            <div className="mb-6">
              <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-3 flex items-center gap-2">
                <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                1. Reset Database
              </h3>
              <p className="text-gray-700 dark:text-gray-300 mb-3">
                Use this when you want a completely clean database, including removing all stored data and volumes.
              </p>
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-3">
                <p className="text-sm text-red-800 dark:text-red-300 font-semibold mb-2">⚠️ Warning</p>
                <p className="text-sm text-red-700 dark:text-red-400 mb-3">
                  This will erase all stored data permanently.
                </p>
                <div className="bg-gray-900 dark:bg-black rounded-md p-3 font-mono text-sm text-gray-100 overflow-x-auto">
                  <code>docker compose down --volumes</code>
                </div>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                After resetting, recreate the container by starting the server normally. A fresh copy of the database will be created for you.
              </p>
            </div>

            {/* Backup & Restore */}
            <div className="mb-6">
              <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-3 flex items-center gap-2">
                <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
                </svg>
                2. Backup & Restore
              </h3>
              
              {/* Create Backup */}
              <div className="mb-4">
                <h4 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">Create a Backup (SQL Dump)</h4>
                <p className="text-gray-700 dark:text-gray-300 mb-3 text-sm">
                  Exports the full database to a file where you can copy to another computer:
                </p>
                <div className="bg-gray-900 dark:bg-black rounded-md p-3 font-mono text-sm text-gray-100 overflow-x-auto mb-2">
                  <code>docker exec -t my_postgres pg_dump -U postgres_agent -d hpcrmdb &gt; backup.sql</code>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  The file <code className="bg-gray-200 dark:bg-gray-700 px-1.5 py-0.5 rounded font-mono text-xs">backup.sql</code> will appear on your host machine.
                </p>
              </div>

              {/* Restore Backup */}
              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                <h4 className="text-lg font-medium text-blue-900 dark:text-blue-200 mb-2">Restore from Backup</h4>
                <p className="text-blue-800 dark:text-blue-300 mb-3 text-sm">
                  Load a previously saved SQL dump (requires dropping and recreating the database):
                </p>
                <div className="bg-gray-900 dark:bg-black rounded-md p-3 font-mono text-xs text-gray-100 overflow-x-auto mb-3 space-y-1">
                  <code className="block">docker exec -it my_postgres psql -U postgres_agent -d postgres -c "DROP DATABASE hpcrmdb;"</code>
                  <code className="block">docker exec -it my_postgres psql -U postgres_agent -d postgres -c "CREATE DATABASE hpcrmdb OWNER postgres_agent;"</code>
                  <code className="block">docker exec -i my_postgres psql -U postgres_agent -d hpcrmdb &lt; backup.sql</code>
                </div>
                <p className="text-sm text-blue-800 dark:text-blue-300 font-medium mb-2">Use this when:</p>
                <ul className="space-y-1 text-sm text-blue-700 dark:text-blue-400">
                  <li className="flex items-start gap-2">
                    <span>•</span>
                    <span>Migrating to a new machine</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span>•</span>
                    <span>Recovering from errors</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Accessing Database */}
            <div className="mb-6">
              <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-3 flex items-center gap-2">
                <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                3. Accessing the Database (psql Shell)
              </h3>
              <p className="text-gray-700 dark:text-gray-300 mb-3">
                To manually run SQL queries, connect to the database using:
              </p>
              <div className="bg-gray-900 dark:bg-black rounded-md p-3 font-mono text-sm text-gray-100 overflow-x-auto mb-4">
                <code>docker exec -it my_postgres psql -U postgres_agent -d hpcrmdb</code>
              </div>
              
              <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
                <h4 className="text-sm font-semibold text-green-900 dark:text-green-200 mb-3">Example Commands Inside psql:</h4>
                <div className="bg-gray-900 dark:bg-black rounded-md p-3 font-mono text-xs text-gray-100 overflow-x-auto">
                  <code className="block">SELECT COUNT(*) FROM hpc_job;</code>
                  <code className="block">SELECT * FROM hpc_job LIMIT 5;</code>
                  <code className="block">SELECT * FROM hpc_psutil_log LIMIT 5;</code>
                  <code className="block">SELECT * FROM hpc_log_cpu LIMIT 5;</code>
                  <code className="block mt-2">\dt    -- list all tables</code>
                  <code className="block">\dv    -- list all views</code>
                  <code className="block mt-2">exit   -- exit psql</code>
                </div>
              </div>
            </div>

            {/* Maintenance Functions */}
            <div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-3 flex items-center gap-2">
                <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                4. Maintenance Functions
              </h3>
              <p className="text-gray-700 dark:text-gray-300 mb-3">
                The system includes utility functions to simplify maintenance.
              </p>
              
              <div className="bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 rounded-lg p-4">
                <h4 className="text-lg font-medium text-purple-900 dark:text-purple-200 mb-2">Delete All Jobs and Logs</h4>
                <p className="text-purple-800 dark:text-purple-300 mb-3 text-sm">
                  Inside the psql shell, run:
                </p>
                <div className="bg-gray-900 dark:bg-black rounded-md p-3 font-mono text-sm text-gray-100 overflow-x-auto mb-3">
                  <code>SELECT delete_all_jobs();</code>
                </div>
                <p className="text-sm text-purple-800 dark:text-purple-300 font-medium mb-2">This will:</p>
                <ul className="space-y-1 text-sm text-purple-700 dark:text-purple-400">
                  <li className="flex items-start gap-2">
                    <span>•</span>
                    <span>Delete all rows from <code className="bg-purple-100 dark:bg-purple-800 px-1.5 py-0.5 rounded font-mono text-xs">hpc_log_cpu</code></span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span>•</span>
                    <span>Delete all rows from <code className="bg-purple-100 dark:bg-purple-800 px-1.5 py-0.5 rounded font-mono text-xs">hpc_psutil_log</code></span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span>•</span>
                    <span>Delete all rows from <code className="bg-purple-100 dark:bg-purple-800 px-1.5 py-0.5 rounded font-mono text-xs">hpc_job</code></span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span>•</span>
                    <span>In the correct order to maintain referential integrity</span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="mt-6 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-4">
              <p className="text-sm text-amber-800 dark:text-amber-300">
                <strong>Note:</strong> All database commands require the server to be up and running (except for the reset command).
              </p>
            </div>
          </section>

          {/* Support */}
          <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 shadow-sm">
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-gray-100 mb-4">Need Help?</h2>
            <p className="text-gray-700 dark:text-gray-300 mb-4">
              For additional support or questions, please contact your system administrator or refer to your HPC cluster's documentation.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => window.location.href = '/dashboard'}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
              >
                Back to Dashboard
              </button>
              <button
                onClick={() => window.location.href = '/profile'}
                className="px-6 py-2 bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors font-medium"
              >
                View Profile
              </button>
            </div>
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-12 border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 py-6">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 text-center text-sm text-gray-600 dark:text-gray-400">
          <p>&copy; 2025 HPC Resource Dashboard. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}

