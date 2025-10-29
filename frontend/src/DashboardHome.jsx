import React from 'react';
import {
  postJobsBulkArray,
  fetchJobsOverview,
  fetchDashboardKpis,
  fetchCpuEfficiencySeries,
  fetchMemoryUtilizationSeries,
} from './api';
import SubmitJobModal from './SubmitJobModal';
import { useTheme } from './hooks/useTheme';

// Mock user and data
const mockUser = { name: 'Sam Green', initials: 'SG', lastLogin: 'Oct 1, 2025' };

function MetricLineChart({
  points,
  loading,
  valueKey,
  chartTitle,
  gradientId,
  gradientStops = [
    { offset: '0%', color: '#60a5fa' },
    { offset: '100%', color: '#2563eb' },
  ],
  dotColor = '#2563eb',
  emptyMessage = 'No samples recorded in the last week.',
  valueFormatter,
}) {
  const data = Array.isArray(points) ? points : [];
  const max = 100;
  const width = 360;
  const height = 160;
  const margin = { top: 16, right: 16, bottom: 32, left: 32 };
  const innerW = width - margin.left - margin.right;
  const innerH = height - margin.top - margin.bottom;
  const yTicks = [0, 20, 40, 60, 80, 100];

  const labels = data.map((d) => {
    try {
      return new Date(d.date).toLocaleDateString(undefined, { weekday: 'short' });
    } catch {
      return '';
    }
  });
  const rawValues = data.map((d) => {
    const val = d ? d[valueKey] : null;
    return typeof val === 'number' ? val : null;
  });
  const hasData = rawValues.some((v) => typeof v === 'number');

  const sanitizedValues = [];
  for (let i = 0; i < rawValues.length; i += 1) {
    const current = rawValues[i];
    if (typeof current === 'number') {
      sanitizedValues.push(current);
    } else {
      sanitizedValues.push(i > 0 ? sanitizedValues[i - 1] : 0);
    }
  }

  const stepX = sanitizedValues.length > 1 ? innerW / (sanitizedValues.length - 1) : innerW;
  const x = (i) => margin.left + i * stepX;
  const y = (v) => margin.top + (innerH - (v / max) * innerH);
  const polylinePoints = sanitizedValues.map((v, i) => `${x(i)},${y(v)}`).join(' ');

  const formatValue =
    typeof valueFormatter === 'function'
      ? valueFormatter
      : (v) => `${Number(v).toFixed(1)}%`;

  if (loading) {
    return <div className="h-40 flex items-center justify-center text-sm text-gray-500 dark:text-gray-400">Loading…</div>;
  }

  if (!hasData) {
    return <div className="h-40 flex items-center justify-center text-sm text-gray-500 dark:text-gray-400">{emptyMessage}</div>;
  }

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-40">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="0">
          {gradientStops.map(({ offset, color }) => (
            <stop key={offset} offset={offset} stopColor={color} />
          ))}
        </linearGradient>
      </defs>

      {yTicks.map((t) => (
        <g key={t}>
          <line x1={margin.left} y1={y(t)} x2={width - margin.right} y2={y(t)} stroke="currentColor" className="opacity-10" />
          <text x={margin.left - 8} y={y(t)} textAnchor="end" dominantBaseline="middle" className="fill-current text-[10px] opacity-70">{t}</text>
        </g>
      ))}

      <line x1={margin.left} y1={height - margin.bottom} x2={width - margin.right} y2={height - margin.bottom} stroke="currentColor" className="opacity-40" />
      <line x1={margin.left} y1={margin.top} x2={margin.left} y2={height - margin.bottom} stroke="currentColor" className="opacity-40" />

      {labels.map((d, i) => (
        <text key={`${d}-${i}`} x={x(i)} y={height - margin.bottom + 16} textAnchor="middle" className="fill-current text-[10px] opacity-80">{d}</text>
      ))}

      <polyline fill="none" stroke={`url(#${gradientId})`} strokeWidth="2.5" points={polylinePoints} />

      {sanitizedValues.map((v, i) => (
        <g key={i}>
          <circle cx={x(i)} cy={y(v)} r={2.5} fill={dotColor} />
          {typeof rawValues[i] === 'number' && (
            <text x={x(i)} y={y(v) - 8} textAnchor="middle" className="fill-current text-[10px] opacity-80">
              {formatValue(rawValues[i])}
            </text>
          )}
        </g>
      ))}

      <text x={width / 2} y={12} textAnchor="middle" className="fill-current text-[11px] opacity-80">
        {chartTitle}
      </text>
    </svg>
  );
}

function ProgressBar({ value, color = 'bg-blue-600' }) {
  return (
    <div className="w-full h-2 bg-gray-200 rounded-full dark:bg-gray-700">
      <div className={`h-2 ${color} rounded-full`} style={{ width: `${value}%` }} />
    </div>
  );
}

export default function DashboardHome() {
  const [selectedJob, setSelectedJob] = React.useState(null);
  const [showNotifications, setShowNotifications] = React.useState(false);
  const [isPosting, setIsPosting] = React.useState(false);
  const [showSubmitModal, setShowSubmitModal] = React.useState(false);
  const { theme, toggleTheme } = useTheme();
  const [kpiData, setKpiData] = React.useState({
    totalJobs: null,
    activeJobs: null,
    avgCpuEfficiency: null,
    avgMemoryUtilized: null,
  });
  const [kpiLoading, setKpiLoading] = React.useState(true);
  const [kpiError, setKpiError] = React.useState(null);
  const [cpuSeries, setCpuSeries] = React.useState({ points: [], start: null, end: null });
  const [cpuLoading, setCpuLoading] = React.useState(true);
  const [cpuError, setCpuError] = React.useState(null);
  const [memorySeries, setMemorySeries] = React.useState({ points: [], start: null, end: null });
  const [memoryLoading, setMemoryLoading] = React.useState(true);
  const [memoryError, setMemoryError] = React.useState(null);

  const handleJobSubmitSuccess = (result) => {
    console.log('Job submitted successfully:', result);
    alert('Job submitted successfully!');
    if (result.job_id) {
      window.location.href = `/job/${result.job_id}`;
    }
  };

  React.useEffect(() => {
    let cancelled = false;

    const loadKpis = async () => {
      setKpiLoading(true);
      setKpiError(null);
      try {
        const data = await fetchDashboardKpis();
        if (cancelled) return;
        const numberOrNull = (val) => {
          const num = Number(val);
          return Number.isFinite(num) ? num : null;
        };
        setKpiData({
          totalJobs: numberOrNull(data?.total_jobs) ?? 0,
          activeJobs: numberOrNull(data?.active_jobs) ?? 0,
          avgCpuEfficiency: numberOrNull(data?.avg_cpu_efficiency),
          avgMemoryUtilized: numberOrNull(data?.avg_memory_utilized),
        });
      } catch (err) {
        if (!cancelled) {
          setKpiError(err?.message || 'Failed to load dashboard metrics');
        }
      } finally {
        if (!cancelled) {
          setKpiLoading(false);
        }
      }
    };

    const loadCpu = async () => {
      setCpuLoading(true);
      setCpuError(null);
      try {
        const data = await fetchCpuEfficiencySeries();
        if (cancelled) return;
        setCpuSeries({
          points: Array.isArray(data?.points) ? data.points : [],
          start: data?.start ?? null,
          end: data?.end ?? null,
        });
      } catch (err) {
        if (!cancelled) {
          setCpuError(err?.message || 'Failed to load CPU efficiency series');
        }
      } finally {
        if (!cancelled) {
          setCpuLoading(false);
        }
      }
    };

    const loadMemory = async () => {
      setMemoryLoading(true);
      setMemoryError(null);
      try {
        const data = await fetchMemoryUtilizationSeries();
        if (cancelled) return;
        setMemorySeries({
          points: Array.isArray(data?.points) ? data.points : [],
          start: data?.start ?? null,
          end: data?.end ?? null,
        });
      } catch (err) {
        if (!cancelled) {
          setMemoryError(err?.message || 'Failed to load memory utilization series');
        }
      } finally {
        if (!cancelled) {
          setMemoryLoading(false);
        }
      }
    };

    loadKpis();
    loadCpu();
    loadMemory();

    return () => {
      cancelled = true;
    };
  }, []);

  // Send sample rows: job_start -> logs -> job_end
  const handleSendSample = async () => {
    if (isPosting) return;
    setIsPosting(true);
    const ingestToken = (sessionStorage.getItem('hpc_ingest_token') || '').trim();
    if (!ingestToken) {
      alert('Enter an ingest token in the "New Job" dialog before sending samples.');
      setIsPosting(false);
      return;
    }
    const rows = [
      // job_start (REQUIRED)
      {
        event: "job_start",
        user_id: "ss5270",
        job_id: "151913322.gadi-pbs",
        queue: "normal-exec",
        job_name: "mpi_pi",
        project: "nf33",
        booked_walltime: "00:10:00",
        booked_mem: "4294967296b",
        t: 1759922070.0
      },
      // logs
      {
        user_id: "ss5270",
        job_id: "151913322.gadi-pbs",
        queue: "normal-exec",
        job_name: "mpi_pi",
        project: "nf33",
        t: 1759922070.2453945,
        allowed_cpus: [36, 37, 38, 39],
        cpu_pct_sum: 280.513,
        rss_bytes_sum: 149229568,
        n_procs: 10,
        system_percpu_pct: [70.0, 68.0, 71.5, 69.0],
        tree_percpu_pct: [68.0, 67.5, 70.2, 69.3],
        system_cpu_efficiency: 280.5
      },
      {
        user_id: "ss5270",
        job_id: "151913322.gadi-pbs",
        queue: "normal-exec",
        job_name: "mpi_pi",
        project: "nf33",
        t: 1759922070.747178,
        allowed_cpus: [36, 37, 38, 39],
        cpu_pct_sum: 253.988,
        rss_bytes_sum: 557727744,
        n_procs: 9,
        system_percpu_pct: [63.0, 61.0, 65.5, 64.0],
        tree_percpu_pct: [62.5, 60.2, 64.8, 63.5],
        system_cpu_efficiency: 254.0
      },
      // job_end
      {
        event: "job_end",
        user_id: "ss5270",
        job_id: "151913322.gadi-pbs",
        t: 1759922135.0,
        exit_status: 0,
        exit_reason: "finished",
        su_actual: 0.05
      }
    ];
    try {
      const result = await postJobsBulkArray(rows, ingestToken);
      console.log("Bulk insert result:", result);
      alert(`Inserted ${result.inserted} rows into job_insert_buffer`);
    } catch (err) {
      console.error(err);
      alert(`Insert failed: ${err.message}`);
    } finally {
      setIsPosting(false);
    }
  };

  // quick view jobs
  const handleViewData = async () => {
    try {
      const json = await fetchJobsOverview({ project: 'nf33' });
      console.log('Jobs overview:', json);
      alert(`Fetched ${json?.count ?? 0} job(s) (see console)`);
    } catch (e) {
      console.error(e);
      alert('Failed to fetch /api/jobs');
    }
  };

  const mockNotifications = [
    { id: 1, message: 'Job 812345 completed successfully', time: '2 hours ago', type: 'success' },
    { id: 2, message: 'Job 812346 incomplete - insufficient memory', time: '1 day ago', type: 'warning' },
    { id: 3, message: 'New queue allocation approved', time: '1 week ago', type: 'info' },
    { id: 4, message: 'System maintenance scheduled for tonight', time: '2 days ago', type: 'warning' },
  ];

  const handleExportJob = (format) => {
    if (!selectedJob) return;
    console.log(`Exporting job ${selectedJob.id} as ${format}`);
    alert(`Exporting job ${selectedJob.id} as ${format.toUpperCase()}`);
  };

  const recentJobs = [
    { id: '812345', name: 'ProteinSim-Alpha', project: 'bio-queue', cpu: 76, mem: 64, wall: '01:42 / 02:00', status: 'Completed' },
    { id: '812346', name: 'CFD-Turbulence', project: 'mech-queue', cpu: 45, mem: 80, wall: '03:10 / 04:00', status: 'Incomplete' },
    { id: '812347', name: 'Genome-Map', project: 'bio-queue', cpu: 88, mem: 72, wall: '00:55 / 01:30', status: 'Completed' },
    { id: '812348', name: 'MonteCarlo-Pi', project: 'math-queue', cpu: 33, mem: 28, wall: '00:20 / 00:45', status: 'Completed' },
  ];

  function efficiencyColors(value) {
    if (value >= 70) {
      return { bar: 'bg-green-600', text: 'text-green-600 dark:text-green-400' };
    }
    if (value >= 40) {
      return { bar: 'bg-yellow-500', text: 'text-yellow-600 dark:text-yellow-400' };
    }
    return { bar: 'bg-red-600', text: 'text-red-600 dark:text-red-400' };
  }

  const displayValue = (val, formatter) => {
    if (val === null || val === undefined) {
      return kpiLoading ? 'Loading…' : '—';
    }
    return formatter(val);
  };

  const formatCount = (val) => new Intl.NumberFormat().format(val);
  const formatPercent = (val) => `${Number(val).toFixed(1)}%`;

  const kpiCards = [
    { label: 'Total jobs', value: displayValue(kpiData.totalJobs, formatCount) },
    { label: 'Active jobs', value: displayValue(kpiData.activeJobs, formatCount) },
    { label: 'Avg CPU efficiency', value: displayValue(kpiData.avgCpuEfficiency, formatPercent) },
    { label: 'Avg memory utilized', value: displayValue(kpiData.avgMemoryUtilized, formatPercent) },
  ];

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 dark:bg-gray-900 dark:text-gray-100">
      {/* Top Nav */}
      <nav className="sticky top-0 z-10 backdrop-blur bg-white/75 dark:bg-gray-800/70 border-b border-gray-200 dark:border-gray-700">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="text-base sm:text-lg font-semibold">HPC Resource Dashboard</div>
          </div>
          <div className="flex items-center gap-3">
            <button
              className="hidden sm:inline-flex items-center px-3 py-1.5 rounded-md bg-blue-600 text-white hover:bg-blue-700"
              onClick={() => setShowSubmitModal(true)}
            >
              New Job
            </button>

            {/* quick jobs view */}
            <button
              onClick={handleViewData}
              className="inline-flex items-center px-3 py-1.5 rounded-md bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600"
              title="GET /api/jobs"
            >
              View jobs
            </button>

            {/* optional: send sample */}
            <button
              onClick={handleSendSample}
              disabled={isPosting}
              className="inline-flex items-center px-3 py-1.5 rounded-md bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600"
              title="POST sample to /api/ingest/buffer/bulk"
            >
              {isPosting ? 'Posting…' : 'Send sample'}
            </button>

            <button onClick={toggleTheme} className="inline-flex items-center px-3 py-1.5 rounded-md bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600" title="Toggle dark mode">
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

            {/* Notifications Bell */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative inline-flex items-center px-3 py-1.5 rounded-md bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 transition-colors"
                title="Notifications"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
                {mockNotifications.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                    {mockNotifications.length}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 z-50">
                  <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                    <h3 className="text-sm font-semibold">Notifications</h3>
                  </div>
                  <div className="max-h-64 overflow-y-auto">
                    {mockNotifications.map((notification) => (
                      <div key={notification.id} className="p-3 border-b border-gray-100 dark:border-gray-700/60 last:border-b-0 hover:bg-gray-50 dark:hover:bg-gray-700/40">
                        <div className="flex items-start gap-3">
                          <div className={`w-2 h-2 rounded-full mt-2 ${notification.type === 'success' ? 'bg-green-500' :
                            notification.type === 'error' ? 'bg-red-500' :
                              notification.type === 'warning' ? 'bg-yellow-500' :
                                'bg-blue-500'
                            }`}></div>
                          <div className="flex-1">
                            <p className="text-sm text-gray-900 dark:text-gray-100">{notification.message}</p>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{notification.time}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="p-3 border-t border-gray-200 dark:border-gray-700">
                    <button className="w-full text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300">
                      View all notifications
                    </button>
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={() => window.location.href = '/profile'}
              className="w-8 h-8 rounded-full overflow-hidden bg-blue-600 text-white flex items-center justify-center text-sm font-medium hover:bg-blue-700 transition-colors"
              title={`${mockUser.name} (Last login: ${mockUser.lastLogin})`}
            >
              <img
                src="/photo_Sam.jpeg"
                alt="Dr Sam Green"
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.target.style.display = 'none';
                  e.target.nextSibling.style.display = 'flex';
                }}
              />
              <div className="w-full h-full bg-blue-600 text-white flex items-center justify-center text-sm font-medium" style={{ display: 'none' }}>
                {mockUser.initials}
              </div>
            </button>
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Welcome */}
        <section className="flex items-center justify-between">
          <div>
            <h2 className="text-xl sm:text-2xl font-semibold">Welcome back, {mockUser.name}</h2>
            <p className="text-sm text-gray-600 dark:text-gray-300">Last login: {mockUser.lastLogin}</p>
          </div>
        </section>

        {/* KPIs */}
        {kpiError && !kpiLoading && (
          <p className="text-sm text-red-600 dark:text-red-400">Failed to load live metrics. Values may be unavailable.</p>
        )}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {kpiCards.map((card) => (
            <div key={card.label} className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 shadow-sm">
              <div className="text-sm text-gray-600 dark:text-gray-300">{card.label}</div>
              <div className="mt-1 text-2xl font-semibold">{card.value}</div>
            </div>
          ))}
        </section>

        {/* Charts */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium">CPU efficiency (last 7 days)</h3>
              {cpuSeries.start && cpuSeries.end && (
                <span className="text-xs text-gray-500">
                  {cpuSeries.start} → {cpuSeries.end}
                </span>
              )}
            </div>
            <div className="mt-3">
              <MetricLineChart
                points={cpuSeries.points}
                loading={cpuLoading}
                valueKey="avg_cpu_efficiency"
                chartTitle="CPU efficiency (%)"
                gradientId="cpuStroke"
                gradientStops={[
                  { offset: '0%', color: '#60a5fa' },
                  { offset: '100%', color: '#2563eb' },
                ]}
                dotColor="#2563eb"
                emptyMessage="No CPU efficiency samples recorded in the last week."
              />
              {cpuError && !cpuLoading && (
                <p className="mt-2 text-xs text-red-600 dark:text-red-400">{cpuError}</p>
              )}
            </div>
          </div>
          <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium">Memory utilized (last 7 days)</h3>
              {memorySeries.start && memorySeries.end && (
                <span className="text-xs text-gray-500">
                  {memorySeries.start} → {memorySeries.end}
                </span>
              )}
            </div>
            <div className="mt-3">
              <MetricLineChart
                points={memorySeries.points}
                loading={memoryLoading}
                valueKey="avg_memory_utilized"
                chartTitle="Memory utilized (%)"
                gradientId="memoryStroke"
                gradientStops={[
                  { offset: '0%', color: '#6ee7b7' },
                  { offset: '100%', color: '#10b981' },
                ]}
                dotColor="#059669"
                emptyMessage="No memory utilization samples recorded in the last week."
              />
              {memoryError && !memoryLoading && (
                <p className="mt-2 text-xs text-red-600 dark:text-red-400">{memoryError}</p>
              )}
            </div>
          </div>
        </section>

        {/* Recent Jobs */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium">Recent jobs</h3>
            <span className="text-xs text-gray-500">last 4</span>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="text-left text-gray-600 dark:text-gray-300">
                <tr>
                  <th className="py-2 pr-4">Job ID</th>
                  <th className="py-2 pr-4">Name</th>
                  <th className="py-2 pr-4">Queue/Project</th>
                  <th className="py-2 pr-4">CPU</th>
                  <th className="py-2 pr-4">Memory</th>
                  <th className="py-2 pr-4">Walltime</th>
                  <th className="py-2 pr-4">Status</th>
                </tr>
              </thead>
              <tbody>
                {recentJobs.map((j) => (
                  <tr
                    key={j.id}
                    className="border-t border-gray-100 dark:border-gray-700/60 hover:bg-gray-50 dark:hover:bg-gray-700/40 cursor-pointer"
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedJob(j)}
                    onKeyDown={(e) => { if (e.key === 'Enter') setSelectedJob(j); }}
                  >
                    <td className="py-2 pr-4 font-mono">{j.id}</td>
                    <td className="py-2 pr-4">{j.name}</td>
                    <td className="py-2 pr-4">{j.project}</td>
                    <td className="py-2 pr-4 min-w-[140px]">
                      {(() => {
                        const eff = efficiencyColors(j.cpu); return (
                          <div className="flex items-center gap-2">
                            <ProgressBar value={j.cpu} color={eff.bar} />
                            <span className={`w-10 text-right ${eff.text}`}>{j.cpu}%</span>
                          </div>
                        );
                      })()}
                    </td>
                    <td className="py-2 pr-4 min-w-[120px]">
                      <div className="flex items-center gap-2">
                        <ProgressBar value={j.mem} color="bg-purple-600" />
                        <span className="w-10 text-right">{j.mem}%</span>
                      </div>
                    </td>
                    <td className="py-2 pr-4">{j.wall}</td>
                    <td className="py-2 pr-4">
                      {j.status === 'Completed' ? (
                        <span className="inline-flex items-center px-2 py-0.5 text-xs rounded-full bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-200">Completed</span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 text-xs rounded-full bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-200">Incomplete</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Footer */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-sm text-gray-600 dark:text-gray-300">Need help getting started?</p>
          <div className="flex gap-3">
            <button className="px-4 py-2 rounded-lg border border-gray-300 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-700" onClick={() => console.log('View documentation')}>
              View documentation
            </button>
          </div>
        </section>
      </main>

      {selectedJob && (
        <div className="fixed inset-0 z-20 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={() => setSelectedJob(null)} />
          <div className="relative z-30 w-full max-w-lg mx-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 shadow-xl p-6">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-lg font-semibold">Job details</h4>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleExportJob('pdf')}
                  className="px-3 py-1.5 text-sm rounded-md bg-blue-600 text-white hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
                >
                  Export PDF
                </button>
                <button
                  onClick={() => handleExportJob('csv')}
                  className="px-3 py-1.5 text-sm rounded-md bg-green-600 text-white hover:bg-green-700 dark:bg-green-500 dark:hover:bg-green-600"
                >
                  Export CSV
                </button>
                <button onClick={() => setSelectedJob(null)} className="px-2 py-1 rounded-md bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600">Close</button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="text-left text-gray-600 dark:text-gray-300">
                  <tr>
                    <th className="py-2 pr-4">Field</th>
                    <th className="py-2 pr-4">Value</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-t border-gray-100 dark:border-gray-700/60"><td className="py-2 pr-4">Job ID</td><td className="py-2 pr-4 font-mono">{selectedJob.id}</td></tr>
                  <tr className="border-t border-gray-100 dark:border-gray-700/60"><td className="py-2 pr-4">Name</td><td className="py-2 pr-4">{selectedJob.name}</td></tr>
                  <tr className="border-t border-gray-100 dark:border-gray-700/60"><td className="py-2 pr-4">Queue/Project</td><td className="py-2 pr-4">{selectedJob.project}</td></tr>
                  <tr className="border-t border-gray-100 dark:border-gray-700/60"><td className="py-2 pr-4">CPU</td><td className={`py-2 pr-4 ${efficiencyColors(selectedJob.cpu).text}`}>{selectedJob.cpu}%</td></tr>
                  <tr className="border-t border-gray-100 dark:border-gray-700/60"><td className="py-2 pr-4">Memory</td><td className="py-2 pr-4">{selectedJob.mem}%</td></tr>
                  <tr className="border-t border-gray-100 dark:border-gray-700/60"><td className="py-2 pr-4">Walltime</td><td className="py-2 pr-4">{selectedJob.wall}</td></tr>
                  <tr className="border-t border-gray-100 dark:border-gray-700/60"><td className="py-2 pr-4">Status</td><td className="py-2 pr-4">{selectedJob.status}</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Submit Job Modal */}
      <SubmitJobModal
        isOpen={showSubmitModal}
        onClose={() => setShowSubmitModal(false)}
        onSuccess={handleJobSubmitSuccess} // expects { job_id } or any object
      />
    </div>
  );
}
