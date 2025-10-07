import React from 'react';

// --- Real job metrics wired from user's data ---
// Sampling window: 2025-10-06T20:38:18+1100 → 20:38:41+1100 (~23.05s, 46 samples @ 0.5s)
const realJobSummary = {
  user_id: 'ss5270',
  job_id: '151716500.gadi-pbs',
  duration_sec: 23.04855789244175,
  samples: 46,
  interval_sec: 0.5,
  tree_pid: 2698181,
  allowed_cpus: [0, 1, 3, 6],
  mode: 'cpuacct',
  cpu_pct_sum_peak: 801.6983357110954, // raw peak (can exceed HW ceiling due to measurement overlap)
  rss_bytes_peak: 557043712,
  n_procs_peak: 9,
  cpu_core_seconds: 68.68865921500003,
  avg_cpu_percent_over_run: 298.0171667812888, // ~74.5% of 4 cores
  cpu_core_seconds_by_cpu: [17.304068091, 17.176504992000005, 17.228976673, 16.979109459000004],
  tree_avg_cpu_percent_by_cpu: [75.07657603460942, 74.52312232355608, 74.75077943444718, 73.66668898867601],
  tree_percpu_pct_peak: [99.61051954802028, 266.2142568725669, 287.82848201772833, 266.2706496023179],
  system_percpu_pct_peak: [100.0, 100.0, 100.0, 100.0],
};

// Convert bytes → human readable
function bytesToHuman(b) {
  if (b < 1024) return `${b} B`;
  if (b < 1024 ** 2) return `${(b / 1024).toFixed(1)} KB`;
  if (b < 1024 ** 3) return `${(b / 1024 ** 2).toFixed(1)} MB`;
  return `${(b / 1024 ** 3).toFixed(3)} GB`;
}

// Real per-sample timeline captured (subset is fine; keeping full 46 entries for accuracy)
// Each entry aligns with a 0.5s tick. We'll keep key fields for plotting and tooltips.
const realSamples = [
  { t: 1759743498.5548162, cpu_pct_sum: 270.044, rss_bytes: 147709952, n_procs: 9, system:[69.2,68.0,74.0,65.3], tree:[63.6,67.7,72.7,66.0] },
  { t: 1759743499.0564768, cpu_pct_sum: 293.391, rss_bytes: 556298240, n_procs: 9, system:[80.0,76.0,77.6,75.0], tree:[74.5,71.5,76.7,70.7] },
  { t: 1759743499.5572226, cpu_pct_sum: 222.467, rss_bytes: 556646400, n_procs: 9, system:[100,100,100,100], tree:[97.1,25.2,100.1,0.0] },
  { t: 1759743500.0579343, cpu_pct_sum: 198.873, rss_bytes: 556748800, n_procs: 9, system:[100,100,100,100], tree:[98.8,0.0,100.1,0.0] },
  { t: 1759743500.5586724, cpu_pct_sum: 589.501, rss_bytes: 556875776, n_procs: 9, system:[100,100,100,100], tree:[99.0,182.5,100.1,207.9] },
  { t: 1759743501.0594032, cpu_pct_sum: 199.722, rss_bytes: 556875776, n_procs: 9, system:[100,100,100,100], tree:[99.6,0.0,100.1,0.0] },
  { t: 1759743501.5601163, cpu_pct_sum: 614.188, rss_bytes: 556875776, n_procs: 9, system:[100,100,100,100], tree:[98.2,207.9,100.1,208.0] },
  { t: 1759743502.0608678, cpu_pct_sum: 192.56, rss_bytes: 556875776, n_procs: 9, system:[100,100,100,100], tree:[92.5,0.0,100.1,0.0] },
  { t: 1759743502.561599, cpu_pct_sum: 731.426, rss_bytes: 556908544, n_procs: 9, system:[100,100,100,100], tree:[98.8,266.2,100.1,266.3] },
  { t: 1759743503.0623083, cpu_pct_sum: 199.558, rss_bytes: 556908544, n_procs: 9, system:[100,100,100,100], tree:[99.5,0.0,100.1,0.0] },
  { t: 1759743503.56303, cpu_pct_sum: 496.187, rss_bytes: 556908544, n_procs: 9, system:[100,100,100,100], tree:[97.0,149.6,100.1,149.6] },
  { t: 1759743504.0641856, cpu_pct_sum: 198.436, rss_bytes: 556908544, n_procs: 9, system:[100,100,100,100], tree:[98.5,0.0,100.0,0.0] },
  { t: 1759743504.5649285, cpu_pct_sum: 613.267, rss_bytes: 556908544, n_procs: 9, system:[100,100,100,100], tree:[97.2,208.0,100.1,208.0] },
  { t: 1759743505.065717, cpu_pct_sum: 183.101, rss_bytes: 556908544, n_procs: 9, system:[100,100,100,100], tree:[99.1,0.0,84.0,0.0] },
  { t: 1759743505.5665295, cpu_pct_sum: 571.027, rss_bytes: 556916736, n_procs: 9, system:[100,100,100,100], tree:[97.3,207.8,58.0,207.9] },
  { t: 1759743506.067299, cpu_pct_sum: 240.947, rss_bytes: 556916736, n_procs: 9, system:[100,100,100,100], tree:[99.0,0.0,141.9,0.0] },
  { t: 1759743506.5680718, cpu_pct_sum: 580.782, rss_bytes: 556916736, n_procs: 9, system:[100,100,100,100], tree:[99.0,207.9,66.0,207.9] },
  { t: 1759743507.0688746, cpu_pct_sum: 98.746, rss_bytes: 556916736, n_procs: 9, system:[100,100,100,100], tree:[98.7,0.0,0.0,0.0] },
  { t: 1759743507.569691, cpu_pct_sum: 722.635, rss_bytes: 556916736, n_procs: 9, system:[100,100,100,100], tree:[99.0,207.9,207.9,207.9] },
  { t: 1759743508.0704987, cpu_pct_sum: 223.184, rss_bytes: 556916736, n_procs: 9, system:[100,100,100,100], tree:[99.3,0.0,123.9,0.0] },
  { t: 1759743508.571292, cpu_pct_sum: 597.884, rss_bytes: 556916736, n_procs: 9, system:[100,100,100,100], tree:[98.2,207.9,84.0,207.9] },
  { t: 1759743509.0720944, cpu_pct_sum: 99.141, rss_bytes: 556920832, n_procs: 9, system:[100,100,100,100], tree:[99.1,0.0,0.0,0.0] },
  { t: 1759743509.5729156, cpu_pct_sum: 721.97, rss_bytes: 556920832, n_procs: 9, system:[100,100,100,100], tree:[98.3,207.9,207.9,207.9] },
  { t: 1759743510.0737255, cpu_pct_sum: 208.747, rss_bytes: 556920832, n_procs: 9, system:[100,100,100,100], tree:[98.8,0.0,109.9,0.0] },
  { t: 1759743510.5746078, cpu_pct_sum: 609.169, rss_bytes: 556920832, n_procs: 9, system:[100,100,100,100], tree:[95.5,207.9,98.0,207.9] },
  { t: 1759743511.0754194, cpu_pct_sum: 98.899, rss_bytes: 556920832, n_procs: 9, system:[100,100,100,100], tree:[98.9,0.0,0.0,0.0] },
  { t: 1759743511.5761127, cpu_pct_sum: 722.534, rss_bytes: 556920832, n_procs: 9, system:[100,100,100,100], tree:[98.8,207.9,207.9,208.0] },
  { t: 1759743512.076799, cpu_pct_sum: 195.26, rss_bytes: 556920832, n_procs: 9, system:[100,100,100,100], tree:[99.3,0.0,96.0,0.0] },
  { t: 1759743512.5774791, cpu_pct_sum: 626.708, rss_bytes: 556920832, n_procs: 9, system:[100,100,100,100], tree:[98.9,207.9,112.0,207.9] },
  { t: 1759743513.078177, cpu_pct_sum: 99.238, rss_bytes: 556924928, n_procs: 9, system:[100,100,100,100], tree:[99.2,0.0,0.0,0.0] },
  { t: 1759743513.5788972, cpu_pct_sum: 99.137, rss_bytes: 556924928, n_procs: 9, system:[100,100,100,100], tree:[99.1,0.0,0.0,0.0] },
  { t: 1759743514.0797002, cpu_pct_sum: 801.698, rss_bytes: 556924928, n_procs: 9, system:[100,100,100,100], tree:[98.1,207.9,287.8,207.9] },
  { t: 1759743514.580507, cpu_pct_sum: 99.109, rss_bytes: 556929024, n_procs: 9, system:[100,100,100,100], tree:[99.1,0.0,0.0,0.0] },
  { t: 1759743515.081265, cpu_pct_sum: 642.442, rss_bytes: 556929024, n_procs: 9, system:[100,100,100,100], tree:[98.7,207.9,128.0,207.9] },
  { t: 1759743515.5829394, cpu_pct_sum: 519.171, rss_bytes: 557043712, n_procs: 9, system:[100,42.0,79.6,36.7], tree:[98.0,128.3,167.5,125.4] },
  { t: 1759743516.083882, cpu_pct_sum: 120.677, rss_bytes: 557043712, n_procs: 9, system:[90.4,14.6,20.8,17.6], tree:[75.8,18.2,13.2,13.4] },
  { t: 1759743516.5855384, cpu_pct_sum: 2.541, rss_bytes: 18264064, n_procs: 3, system:[4.2,4.0,0.0,0.0], tree:[0.0,2.5,0.0,0.0] },
  { t: 1759743517.087231, cpu_pct_sum: 3.043, rss_bytes: 18264064, n_procs: 3, system:[6.1,2.0,2.0,0.0], tree:[0.0,3.0,0.0,0.0] },
  { t: 1759743517.5889032, cpu_pct_sum: 2.999, rss_bytes: 18264064, n_procs: 3, system:[0.0,2.0,0.0,0.0], tree:[0.0,3.0,0.0,0.0] },
  { t: 1759743518.0905557, cpu_pct_sum: 3.012, rss_bytes: 18264064, n_procs: 3, system:[0.0,5.8,0.0,0.0], tree:[0.0,3.0,0.0,0.0] },
  { t: 1759743518.592229, cpu_pct_sum: 2.981, rss_bytes: 18264064, n_procs: 3, system:[8.0,4.0,0.0,0.0], tree:[0.0,3.0,0.0,0.0] },
  { t: 1759743519.0939271, cpu_pct_sum: 3.055, rss_bytes: 18264064, n_procs: 3, system:[0.0,3.9,0.0,0.0], tree:[0.0,3.1,0.0,0.0] },
  { t: 1759743519.5956285, cpu_pct_sum: 3.002, rss_bytes: 18264064, n_procs: 3, system:[4.2,4.0,0.0,0.0], tree:[0.0,3.0,0.0,0.0] },
  { t: 1759743520.0973403, cpu_pct_sum: 3.027, rss_bytes: 18264064, n_procs: 3, system:[10.2,2.0,0.0,0.0], tree:[0.0,3.0,0.0,0.0] },
  { t: 1759743520.5990467, cpu_pct_sum: 3.1, rss_bytes: 18264064, n_procs: 3, system:[8.2,2.0,0.0,0.0], tree:[0.0,3.1,0.0,0.0] },
  { t: 1759743521.1007376, cpu_pct_sum: 3.183, rss_bytes: 18264064, n_procs: 3, system:[10.2,3.9,0.0,3.9], tree:[0.0,3.1,0.0,0.0] },
];

// Compute derived arrays for plotting and KPIs
const hardwareCeiling = realJobSummary.allowed_cpus.length * 100; // 4 CPUs → 400%
const cpuSeries = realSamples.map(s => s.cpu_pct_sum);
const cpuSeriesClamped = cpuSeries.map(v => Math.min(v, hardwareCeiling));
const memSeries = realSamples.map(s => s.rss_bytes);
const t0 = realSamples[0]?.t ?? 0;
const timelineLabels = realSamples.map((s,i) => `${((s.t - t0)).toFixed(1)}s`);

// --- UI helpers ---
function Badge({ children, color = 'green' }) {
  const map = {
    green: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-200',
    red: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-200',
    yellow: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-200',
    blue: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-200',
    gray: 'bg-gray-100 text-gray-700 dark:bg-gray-900/40 dark:text-gray-200',
  };
  return <span className={`inline-flex items-center px-2 py-0.5 text-xs rounded-full ${map[color]}`}>{children}</span>;
}

function sparkScale(values, w, h, pad=0) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const dx = (w - pad*2) / Math.max(1, values.length - 1);
  const scaleX = (i) => pad + i * dx;
  const normY = (v) => max === min ? 0.5 : (v - min) / (max - min);
  const scaleY = (v) => pad + (h - pad*2) * (1 - normY(v));
  return { scaleX, scaleY, min, max };
}

function PolylineSpark({ values, width=420, height=120, pad=10, labels, title, showMaxLine, maxLine }) {
  const { scaleX, scaleY } = sparkScale(values, width, height, pad);
  const pts = values.map((v,i) => `${scaleX(i)},${scaleY(v)}`).join(' ');
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-28">
      {/* optional max guide */}
      {showMaxLine && (
        <line x1={0} x2={width} y1={scaleY(maxLine)} y2={scaleY(maxLine)} strokeDasharray="4 3" className="stroke-current opacity-30" />
      )}
      {/* polyline */}
      <polyline fill="none" stroke="currentColor" strokeWidth="2.5" points={pts} className="text-blue-600" />
      {/* points */}
      {values.map((v,i) => (
        <circle key={i} cx={scaleX(i)} cy={scaleY(v)} r={2} className="fill-blue-600" />
      ))}
      {/* title */}
      {title && <text x={width/2} y={12} textAnchor="middle" className="fill-current text-[11px] opacity-80">{title}</text>}
    </svg>
  );
}

function BarRow({ label, value, max=100 }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className="grid grid-cols-6 items-center gap-3 text-sm">
      <div className="col-span-2 text-gray-600 dark:text-gray-300">{label}</div>
      <div className="col-span-3 h-2 bg-gray-200 dark:bg-gray-700 rounded-full">
        <div className="h-2 bg-blue-600 rounded-full" style={{ width: `${pct}%` }} />
      </div>
      <div className="text-right font-mono">{value.toFixed ? value.toFixed(1) : value}</div>
    </div>
  );
}

// ProgressBar from original
function ProgressBar({ value, color = 'bg-blue-600' }) {
  return (
    <div className="w-full h-2 bg-gray-200 rounded-full dark:bg-gray-700">
      <div className={`h-2 ${color} rounded-full`} style={{ width: `${value}%` }} />
    </div>
  );
}

function efficiencyColors(value) {
  if (value >= 70) return { bar: 'bg-green-600', text: 'text-green-600 dark:text-green-400' };
  if (value >= 40) return { bar: 'bg-yellow-500', text: 'text-yellow-600 dark:text-yellow-400' };
  return { bar: 'bg-red-600', text: 'text-red-600 dark:text-red-400' };
}

export default function DashboardHome() {
  const [selectedJob, setSelectedJob] = React.useState(null);
  const [showNotifications, setShowNotifications] = React.useState(false);

  // Derived KPIs from real data
  const avgPct = realJobSummary.avg_cpu_percent_over_run; // 298% total
  const avgEffPctOfHW = (avgPct / hardwareCeiling) * 100; // ~74.5%
  const peakPct = realJobSummary.cpu_pct_sum_peak; // may exceed 400 due to measurement overlap
  const clampedPeakPct = Math.min(peakPct, hardwareCeiling);
  const peakRSS = realJobSummary.rss_bytes_peak;

  const kpis = [
    { label: 'Job ID', value: realJobSummary.job_id },
    { label: 'Avg CPU (sum)', value: `${avgPct.toFixed(1)}%` },
    { label: 'Avg efficiency of HW', value: `${avgEffPctOfHW.toFixed(1)}%` },
    { label: 'Peak CPU (clamped)', value: `${clampedPeakPct.toFixed(1)}% / ${hardwareCeiling}%` },
    { label: 'Peak RSS', value: bytesToHuman(peakRSS) },
    { label: 'Peak processes', value: realJobSummary.n_procs_peak },
    { label: 'Duration', value: `${realJobSummary.duration_sec.toFixed(2)}s` },
    { label: 'CPUs used', value: realJobSummary.allowed_cpus.join(', ') },
  ];

  // Recent jobs now includes the real job first, followed by a couple of mock rows for contrast
  const recentJobs = [
    {
      id: realJobSummary.job_id,
      name: 'Real run (cpuacct)',
      project: 'gadi-pbs',
      cpu: Math.round(avgEffPctOfHW),
      mem: Math.round((peakRSS / (1024 ** 3)) / 0.5188 * 100), // relative to ~0.52 GB peak≈100%
      wall: `${realJobSummary.duration_sec.toFixed(0)}s / —`,
      status: 'Completed',
    },
    { id: '812346', name: 'CFD-Turbulence', project: 'mech-queue', cpu: 45, mem: 80, wall: '03:10 / 04:00', status: 'Failed' },
    { id: '812347', name: 'Genome-Map', project: 'bio-queue', cpu: 88, mem: 72, wall: '00:55 / 01:30', status: 'Completed' },
  ];

  const mockUser = { name: 'Sam Green', initials: 'SG', lastLogin: 'Oct 1, 2025' };

  const handleExportJob = (format) => {
    const j = selectedJob || recentJobs[0];
    alert(`Exporting job ${j.id} as ${format.toUpperCase()} (demo)`);
  };

  const mockNotifications = [
    { id: 1, message: `Job ${realJobSummary.job_id} metrics captured`, time: 'just now', type: 'success' },
    { id: 4, message: 'System maintenance scheduled for tonight', time: '2 days ago', type: 'warning' },
  ];

  // Memory polyline uses MB
  const memMB = memSeries.map(b => b / (1024 * 1024));

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 dark:bg-gray-900 dark:text-gray-100">
      {/* Top Nav */}
      <nav className="sticky top-0 z-10 backdrop-blur bg-white/75 dark:bg-gray-800/70 border-b border-gray-200 dark:border-gray-700">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="text-base sm:text-lg font-semibold">HPC Resource Dashboard</div>
            <Badge color="blue">live: {realJobSummary.job_id}</Badge>
          </div>
          <div className="flex items-center gap-3">
            <button className="hidden sm:inline-flex items-center px-3 py-1.5 rounded-md bg-blue-600 text-white hover:bg-blue-700" onClick={() => console.log('Submit a new job')}>
              Submit a new job
            </button>
            <button onClick={() => console.log('Theme toggle clicked')} className="text-sm px-3 py-1.5 rounded-md bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600">Theme</button>

            {/* Notifications Bell */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative p-2 rounded-md bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 transition-colors"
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
                          <div className={`w-2 h-2 rounded-full mt-2 ${notification.type === 'success' ? 'bg-green-500' : notification.type === 'error' ? 'bg-red-500' : notification.type === 'warning' ? 'bg-yellow-500' : 'bg-blue-500'}`}></div>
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
              onClick={() => (window.location.href = '/profile')}
              className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center text-sm font-medium hover:bg-blue-700 transition-colors"
              title={`${'Sam Green'} (Last login: ${'Oct 1, 2025'})`}
            >
              {'SG'}
            </button>
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Welcome */}
        <section className="flex items-center justify-between">
          <div>
            <h2 className="text-xl sm:text-2xl font-semibold">Job metrics wired</h2>
            <p className="text-sm text-gray-600 dark:text-gray-300">{realJobSummary.user_id} • {realJobSummary.job_id}</p>
          </div>
          <Badge color={avgEffPctOfHW >= 70 ? 'green' : avgEffPctOfHW >= 40 ? 'yellow' : 'red'}>
            Avg HW efficiency: {avgEffPctOfHW.toFixed(1)}%
          </Badge>
        </section>

        {/* KPIs (real) */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {kpis.map((k) => (
            <div key={k.label} className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 shadow-sm">
              <div className="text-sm text-gray-600 dark:text-gray-300">{k.label}</div>
              <div className="mt-1 text-2xl font-semibold break-all">{k.value}</div>
            </div>
          ))}
        </section>

        {/* Charts (real) */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium">CPU usage over run (sum %)</h3>
              <span className="text-xs text-gray-500">{realSamples.length} samples</span>
            </div>
            <div className="mt-3">
              <PolylineSpark
                values={cpuSeriesClamped}
                title={`Clamped at ${hardwareCeiling}% (4 CPUs)`}
                showMaxLine
                maxLine={hardwareCeiling}
              />
              <div className="grid grid-cols-2 gap-2 text-xs text-gray-600 dark:text-gray-300">
                <div>Avg: {avgPct.toFixed(1)}%</div>
                <div>Peak (raw): {peakPct.toFixed(1)}%</div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium">Resident memory over run (MB)</h3>
              <span className="text-xs text-gray-500">peak {bytesToHuman(peakRSS)}</span>
            </div>
            <div className="mt-3">
              <PolylineSpark values={memMB} title={`RSS timeline (${timelineLabels[0]} → ${timelineLabels.at(-1)})`} />
              <div className="grid grid-cols-2 gap-2 text-xs text-gray-600 dark:text-gray-300">
                <div>Start: {bytesToHuman(memSeries[0])}</div>
                <div>End: {bytesToHuman(memSeries.at(-1))}</div>
              </div>
            </div>
          </div>
        </section>

        {/* Per-CPU averages */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium">Per-CPU average utilization over run</h3>
            <span className="text-xs text-gray-500">CPUs: {realJobSummary.allowed_cpus.join(', ')}</span>
          </div>
          <div className="mt-4 space-y-3">
            {realJobSummary.tree_avg_cpu_percent_by_cpu.map((v, idx) => (
              <BarRow key={idx} label={`CPU ${realJobSummary.allowed_cpus[idx]}`} value={v} max={100} />
            ))}
          </div>
        </section>

        {/* Recent Jobs (real first) */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium">Recent jobs</h3>
            <span className="text-xs text-gray-500">includes wired real sample</span>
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
                        <Badge>Completed</Badge>
                      ) : (
                        <Badge color="red">Failed</Badge>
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

      {/* Job details modal (uses selected row; defaults to real job if none) */}
      {(selectedJob || recentJobs[0]) && (
        <div className="fixed inset-0 z-20 flex items-center justify-center pointer-events-none">
          {/* Only show when a job is selected */}
          {selectedJob && <div className="absolute inset-0 bg-black/40 pointer-events-auto" onClick={() => setSelectedJob(null)} />}
          {selectedJob && (
            <div className="relative z-30 w-full max-w-lg mx-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 shadow-xl p-6 pointer-events-auto">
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
                    <tr className="border-t border-gray-100 dark:border-gray-700/60"><td className="py-2 pr-4">CPU (avg HW eff)</td><td className={`py-2 pr-4 ${efficiencyColors(selectedJob.cpu).text}`}>{selectedJob.cpu}%</td></tr>
                    <tr className="border-t border-gray-100 dark:border-gray-700/60"><td className="py-2 pr-4">Peak RSS</td><td className="py-2 pr-4">{bytesToHuman(peakRSS)}</td></tr>
                    <tr className="border-t border-gray-100 dark:border-gray-700/60"><td className="py-2 pr-4">Walltime</td><td className="py-2 pr-4">{selectedJob.wall}</td></tr>
                    <tr className="border-t border-gray-100 dark:border-gray-700/60"><td className="py-2 pr-4">Status</td><td className="py-2 pr-4">{selectedJob.status}</td></tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
