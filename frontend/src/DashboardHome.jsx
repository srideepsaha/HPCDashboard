import React from 'react';
import { postTestBulk } from './api'; // <-- uses API_BASE ("/api" by default)
import SubmitJobModal from './SubmitJobModal';

// Mock user and data
const mockUser = { name: 'Sam Green', initials: 'SG', lastLogin: 'Oct 1, 2025' };
const kpis = [
  { label: 'Total jobs', value: 128 },
  { label: 'Active jobs', value: 3 },
  { label: 'Avg CPU efficiency', value: '58%' },
  { label: 'Avg memory utilized', value: '72%' },
];

function CpuLineChart() {
  // 7 days mock values
  const values = [42, 55, 60, 50, 62, 58, 59];
  const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const max = 100;
  const width = 360;
  const height = 160;
  const margin = { top: 16, right: 16, bottom: 32, left: 32 };
  const innerW = width - margin.left - margin.right;
  const innerH = height - margin.top - margin.bottom;

  const stepX = innerW / (values.length - 1);
  const x = (i) => margin.left + i * stepX;
  const y = (v) => margin.top + (innerH - (v / max) * innerH);
  const points = values.map((v, i) => `${x(i)},${y(v)}`).join(' ');

  const yTicks = [0, 20, 40, 60, 80, 100];

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-40">
      <defs>
        <linearGradient id="stroke" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#60a5fa" />
          <stop offset="100%" stopColor="#2563eb" />
        </linearGradient>
      </defs>

      {/* Y grid lines and ticks */}
      {yTicks.map((t) => (
        <g key={t}>
          <line
            x1={margin.left}
            y1={y(t)}
            x2={width - margin.right}
            y2={y(t)}
            stroke="currentColor"
            className="opacity-10"
          />
          <text x={margin.left - 8} y={y(t)} textAnchor="end" dominantBaseline="middle" className="fill-current text-[10px] opacity-70">
            {t}
          </text>
        </g>
      ))}

      {/* Axes */}
      <line x1={margin.left} y1={height - margin.bottom} x2={width - margin.right} y2={height - margin.bottom} stroke="currentColor" className="opacity-40" />
      <line x1={margin.left} y1={margin.top} x2={margin.left} y2={height - margin.bottom} stroke="currentColor" className="opacity-40" />

      {/* X labels */}
      {labels.map((d, i) => (
        <text key={d} x={x(i)} y={height - margin.bottom + 16} textAnchor="middle" className="fill-current text-[10px] opacity-80">
          {d}
        </text>
      ))}

      {/* Line */}
      <polyline fill="none" stroke="url(#stroke)" strokeWidth="2.5" points={points} />

      {/* Points and value labels */}
      {values.map((v, i) => (
        <g key={i}>
          <circle cx={x(i)} cy={y(v)} r={2.5} fill="#2563eb" />
          <text x={x(i)} y={y(v) - 8} textAnchor="middle" className="fill-current text-[10px] opacity-80">
            {v}%
          </text>
        </g>
      ))}

      {/* Chart title */}
      <text x={width / 2} y={12} textAnchor="middle" className="fill-current text-[11px] opacity-80">
        CPU efficiency (%)
      </text>
    </svg>
  );
}

function Heatmap() {
  // 7 days x 12 bins (2-hour bins)
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const bins = Array.from({ length: 12 });
  // fixed seed-like deterministic values
  function cellValue(d, b) {
    return (d * 17 + b * 29) % 100; // 0..99
  }
  function level(v) {
    if (v > 75) return 'bg-green-600';
    if (v > 50) return 'bg-green-500';
    if (v > 25) return 'bg-green-400';
    return 'bg-green-300';
  }
  return (
    <div className="flex gap-3">
      <div className="flex flex-col text-xs text-gray-500 dark:text-gray-400 pr-1">
        {days.map((d) => (
          <div key={d} className="h-5 flex items-center">{d}</div>
        ))}
      </div>
      <div className="grid grid-rows-7 grid-flow-col gap-1">
        {days.map((_, di) =>
          bins.map((_, bi) => (
            <div
              key={`${di}-${bi}`}
              className={`w-4 h-5 rounded-sm ${level(cellValue(di, bi))} opacity-80`}
              title={`Load: ${cellValue(di, bi)}%`}
            />
          )),
        )}
      </div>
    </div>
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
  const [showDocumentation, setShowDocumentation] = React.useState(false);

  const handleThemeToggle = () => {
    console.log('Theme toggle clicked');
  };

  const handleJobSubmitSuccess = (result) => {
    console.log('Job submitted successfully:', result);
    alert('Job submitted successfully!');
    // Redirect to job details page
    if (result.job_id) {
      window.location.href = `/job/${result.job_id}`;
    }
  };

  // NEW: send sample rows to backend via /api/test/bulk
  const handleSendSample = async () => {
    if (isPosting) return;
    setIsPosting(true);
    const rows = [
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
      },
    ];
    try {
      const result = await postTestBulk(rows);
      console.log("Bulk insert result:", result);
      alert(`Inserted ${result.count} rows into /test`);
    } catch (err) {
      console.error(err);
      alert(`Insert failed: ${err.message}`);
    } finally {
      setIsPosting(false);
    }
  };

  // Optional: quick fetch to view current /test data (through nginx proxy)
  const handleViewData = async () => {
    try {
      const res = await fetch('/api/test');
      const json = await res.json();
      console.log('Current /test:', json);
      alert(`Fetched ${json?.test?.length ?? 0} rows (see console)`);
    } catch (e) {
      console.error(e);
      alert('Failed to fetch /api/test');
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


            {/* NEW: quick view of /api/test */}
            <button
              onClick={handleViewData}
              className="inline-flex items-center px-3 py-1.5 rounded-md bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600"
              title="GET /api/test"
            >
              View /test data
            </button>

            <button onClick={handleThemeToggle} className="inline-flex items-center px-3 py-1.5 rounded-md bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600" title="Toggle dark mode">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
              </svg>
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

              {/* Notifications Dropdown */}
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
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {kpis.map((k) => (
            <div key={k.label} className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 shadow-sm">
              <div className="text-sm text-gray-600 dark:text-gray-300">{k.label}</div>
              <div className="mt-1 text-2xl font-semibold">{k.value}</div>
            </div>
          ))}
        </section>

        {/* Charts */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium">CPU efficiency (last 7 days)</h3>
              <span className="text-xs text-gray-500">mock</span>
            </div>
            <div className="mt-3">
              <CpuLineChart />
            </div>
          </div>
          <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium">Cluster activity heatmap</h3>
              <span className="text-xs text-gray-500">mock</span>
            </div>
            <div className="mt-3 overflow-x-auto">
              <Heatmap />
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
            <button className="px-4 py-2 rounded-lg border border-gray-300 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-700" onClick={() => setShowDocumentation(true)}>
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
        onSuccess={handleJobSubmitSuccess}
      />

      {/* Documentation Panel */}
      {showDocumentation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto">
          <div className="absolute inset-0 bg-black/50" onClick={() => setShowDocumentation(false)} />
          <div className="relative z-50 w-full max-w-4xl mx-4 my-8 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 shadow-xl overflow-hidden">
            {/* Header */}
            <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-4 flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">Documentation</h2>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Learn how to use the HPC Resource Dashboard</p>
              </div>
              <button
                onClick={() => setShowDocumentation(false)}
                className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Content */}
            <div className="px-6 py-6 space-y-8 max-h-[70vh] overflow-y-auto">
              {/* Overview */}
              <section>
                <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-3">Overview</h3>
                <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                  The HPC Resource Dashboard is a comprehensive tool for monitoring and analyzing high-performance computing job performance. 
                  It helps you track CPU efficiency, memory usage, and resource utilization across your computing jobs.
                </p>
              </section>

              {/* Getting Started */}
              <section>
                <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-3">Getting Started</h3>
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 flex items-center justify-center font-semibold">1</div>
                    <div>
                      <h4 className="font-medium text-gray-900 dark:text-gray-100">Upload Job Data</h4>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                        Click the "New Job" button in the navigation bar to open the job submission modal.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 flex items-center justify-center font-semibold">2</div>
                    <div>
                      <h4 className="font-medium text-gray-900 dark:text-gray-100">Choose Your Method</h4>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                        Either upload a JSON/NDJSON log file or manually enter job data through the form.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 flex items-center justify-center font-semibold">3</div>
                    <div>
                      <h4 className="font-medium text-gray-900 dark:text-gray-100">View Results</h4>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                        After uploading, you'll be redirected to the job details page with comprehensive metrics and visualizations.
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              {/* File Upload Guide */}
              <section>
                <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-3">Uploading Log Files</h3>
                <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 space-y-3">
                  <h4 className="font-medium text-blue-900 dark:text-blue-200">Supported Formats</h4>
                  <ul className="space-y-2 text-sm text-blue-800 dark:text-blue-300">
                    <li className="flex items-start gap-2">
                      <svg className="w-5 h-5 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span><strong>JSON:</strong> Array of job metrics objects</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <svg className="w-5 h-5 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span><strong>NDJSON:</strong> Newline-delimited JSON (one object per line)</span>
                    </li>
                  </ul>
                  <div className="pt-2">
                    <p className="text-sm text-blue-800 dark:text-blue-300 font-medium mb-2">Note:</p>
                    <p className="text-sm text-blue-700 dark:text-blue-400">
                      Event markers (lines with <code className="bg-blue-100 dark:bg-blue-800 px-1.5 py-0.5 rounded text-xs font-mono">"event"</code> field like 
                      <code className="bg-blue-100 dark:bg-blue-800 px-1.5 py-0.5 rounded text-xs font-mono">job_start</code> or 
                      <code className="bg-blue-100 dark:bg-blue-800 px-1.5 py-0.5 rounded text-xs font-mono">job_end</code>) are automatically filtered out. 
                      Only metrics data will be displayed.
                    </p>
                  </div>
                </div>
              </section>

              {/* Required Fields */}
              <section>
                <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-3">Required Data Fields</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-gray-50 dark:bg-gray-700/40 rounded-lg p-4">
                    <h4 className="font-medium text-gray-900 dark:text-gray-100 mb-2">Job Identification</h4>
                    <ul className="space-y-1 text-sm text-gray-600 dark:text-gray-400">
                      <li>• <code className="text-xs">user_id</code> - User identifier</li>
                      <li>• <code className="text-xs">job_id</code> - Unique job ID</li>
                      <li>• <code className="text-xs">job_name</code> - Job name</li>
                      <li>• <code className="text-xs">project</code> - Project name</li>
                      <li>• <code className="text-xs">queue</code> - Queue name</li>
                    </ul>
                  </div>
                  <div className="bg-gray-50 dark:bg-gray-700/40 rounded-lg p-4">
                    <h4 className="font-medium text-gray-900 dark:text-gray-100 mb-2">Resource Metrics</h4>
                    <ul className="space-y-1 text-sm text-gray-600 dark:text-gray-400">
                      <li>• <code className="text-xs">cpu_pct_sum</code> - Total CPU usage</li>
                      <li>• <code className="text-xs">rss_bytes_sum</code> - Memory usage</li>
                      <li>• <code className="text-xs">allowed_cpus</code> - CPU allocation</li>
                      <li>• <code className="text-xs">n_procs</code> - Process count</li>
                      <li>• <code className="text-xs">t</code> - Timestamp</li>
                    </ul>
                  </div>
                </div>
              </section>

              {/* Understanding Metrics */}
              <section>
                <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-3">Understanding Metrics</h3>
                <div className="space-y-4">
                  <div className="border-l-4 border-green-500 pl-4">
                    <h4 className="font-medium text-gray-900 dark:text-gray-100">CPU Efficiency</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                      Shows how effectively your job uses allocated CPU resources. Higher percentages indicate better utilization.
                      <span className="block mt-1 text-green-600 dark:text-green-400">• &gt;70% = Excellent</span>
                      <span className="block text-yellow-600 dark:text-yellow-400">• 40-70% = Good</span>
                      <span className="block text-red-600 dark:text-red-400">• &lt;40% = Needs Optimization</span>
                    </p>
                  </div>
                  <div className="border-l-4 border-purple-500 pl-4">
                    <h4 className="font-medium text-gray-900 dark:text-gray-100">Memory Usage</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                      Displays memory consumption relative to booked memory. Helps identify over or under-provisioning.
                    </p>
                  </div>
                  <div className="border-l-4 border-blue-500 pl-4">
                    <h4 className="font-medium text-gray-900 dark:text-gray-100">Time Series Charts</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                      Visualize how resource usage changes over the job's runtime to identify patterns and bottlenecks.
                    </p>
                  </div>
                </div>
              </section>

              {/* Features */}
              <section>
                <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-3">Key Features</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-start gap-3">
                    <svg className="w-6 h-6 text-blue-600 dark:text-blue-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                    </svg>
                    <div>
                      <h4 className="font-medium text-gray-900 dark:text-gray-100">Real-time Monitoring</h4>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Track job performance with detailed time-series data</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <svg className="w-6 h-6 text-blue-600 dark:text-blue-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" />
                    </svg>
                    <div>
                      <h4 className="font-medium text-gray-900 dark:text-gray-100">Interactive Charts</h4>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Visualize CPU and memory trends over time</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <svg className="w-6 h-6 text-blue-600 dark:text-blue-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    <div>
                      <h4 className="font-medium text-gray-900 dark:text-gray-100">Data Export</h4>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Export job data in PDF or CSV formats</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <svg className="w-6 h-6 text-blue-600 dark:text-blue-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                    <div>
                      <h4 className="font-medium text-gray-900 dark:text-gray-100">Detailed Tables</h4>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">View granular metrics in sortable data tables</p>
                    </div>
                  </div>
                </div>
              </section>

              {/* Tips */}
              <section>
                <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-3">Tips for Best Results</h3>
                <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
                  <ul className="space-y-2 text-sm text-yellow-900 dark:text-yellow-200">
                    <li className="flex items-start gap-2">
                      <svg className="w-5 h-5 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span>Upload complete log files for comprehensive analysis</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <svg className="w-5 h-5 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span>Check CPU efficiency trends to optimize resource allocation</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <svg className="w-5 h-5 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span>Use the time series charts to identify performance bottlenecks</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <svg className="w-5 h-5 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span>Compare multiple jobs to establish performance baselines</span>
                    </li>
                  </ul>
                </div>
              </section>

              {/* Support */}
              <section className="border-t border-gray-200 dark:border-gray-700 pt-6">
                <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-3">Need Help?</h3>
                <p className="text-gray-700 dark:text-gray-300">
                  For additional support or questions, please contact your system administrator or refer to your HPC cluster's documentation.
                </p>
              </section>
            </div>

            {/* Footer */}
            <div className="sticky bottom-0 bg-gray-50 dark:bg-gray-700/40 border-t border-gray-200 dark:border-gray-700 px-6 py-4">
              <button
                onClick={() => setShowDocumentation(false)}
                className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
              >
                Got it!
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
