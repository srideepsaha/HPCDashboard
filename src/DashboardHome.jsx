import React from 'react';

// --- Updated: drive everything from new data samples (no separate summary object) ---
// All CPU metrics now derived from system_percpu_pct; total efficiency uses system_cpu_efficiency.
// The array below is exactly the "updated data" you provided.
const updatedData = [
  {"user_id":"ss5270","job_id":"151910054.gadi-pbs","t":1759914986.1607919,"allowed_cpus":[33,34,35,39],"cpu_pct_sum":379.361,"rss_bytes_sum":316874752,"n_procs":9,"system_percpu_pct":[92.3,94.0,100.0,88.0],"tree_percpu_pct":[92.7,96.3,100.3,90.1],"system_cpu_efficiency":374.308,"booked_walltime":"00:10:00","booked_walltime_sec":600},
  {"user_id":"ss5270","job_id":"151910054.gadi-pbs","t":1759914986.663939,"allowed_cpus":[33,34,35,39],"cpu_pct_sum":75.39,"rss_bytes_sum":508731392,"n_procs":9,"system_percpu_pct":[2.1,10.0,98.0,8.3],"tree_percpu_pct":[3.4,7.9,55.2,8.9],"system_cpu_efficiency":118.456,"booked_walltime":"00:10:00","booked_walltime_sec":600},
  {"user_id":"ss5270","job_id":"151910054.gadi-pbs","t":1759914987.164805,"allowed_cpus":[33,34,35,39],"cpu_pct_sum":223.688,"rss_bytes_sum":556691456,"n_procs":9,"system_percpu_pct":[65.4,64.0,96.1,67.9],"tree_percpu_pct":[17.5,45.5,95.2,65.5],"system_cpu_efficiency":293.388,"booked_walltime":"00:10:00","booked_walltime_sec":600},
  {"user_id":"ss5270","job_id":"151910054.gadi-pbs","t":1759914987.665507,"allowed_cpus":[33,34,35,39],"cpu_pct_sum":250.058,"rss_bytes_sum":557412352,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[54.0,96.0,0.0,100.1],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600},
  {"user_id":"ss5270","job_id":"151910054.gadi-pbs","t":1759914988.16621,"allowed_cpus":[33,34,35,39],"cpu_pct_sum":546.047,"rss_bytes_sum":557412352,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[154.0,84.0,208.0,100.1],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600},
  {"user_id":"ss5270","job_id":"151910054.gadi-pbs","t":1759914988.6668851,"allowed_cpus":[33,34,35,39],"cpu_pct_sum":218.022,"rss_bytes_sum":557412352,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[0.0,117.9,0.0,100.1],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600},
  {"user_id":"ss5270","job_id":"151910054.gadi-pbs","t":1759914989.1681268,"allowed_cpus":[33,34,35,39],"cpu_pct_sum":617.779,"rss_bytes_sum":557412352,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[207.9,102.0,207.9,100.0],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600},
  {"user_id":"ss5270","job_id":"151910054.gadi-pbs","t":1759914989.6688166,"allowed_cpus":[33,34,35,39],"cpu_pct_sum":198.056,"rss_bytes_sum":557412352,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[0.0,98.0,0.0,100.1],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600},
  {"user_id":"ss5270","job_id":"151910054.gadi-pbs","t":1759914990.169483,"allowed_cpus":[33,34,35,39],"cpu_pct_sum":614.016,"rss_bytes_sum":557412352,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[208.0,98.0,208.0,100.0],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600},
  {"user_id":"ss5270","job_id":"151910054.gadi-pbs","t":1759914990.6701639,"allowed_cpus":[33,34,35,39],"cpu_pct_sum":237.834,"rss_bytes_sum":557412352,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[33.8,103.9,0.0,100.1],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600},
  {"user_id":"ss5270","job_id":"151910054.gadi-pbs","t":1759914991.170845,"allowed_cpus":[33,34,35,39],"cpu_pct_sum":586.052,"rss_bytes_sum":557412352,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[174.1,104.0,207.9,100.1],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600},
  {"user_id":"ss5270","job_id":"151910054.gadi-pbs","t":1759914991.6715062,"allowed_cpus":[33,34,35,39],"cpu_pct_sum":196.052,"rss_bytes_sum":557514752,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[0.0,96.0,0.0,100.1],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600},
  {"user_id":"ss5270","job_id":"151910054.gadi-pbs","t":1759914992.1721857,"allowed_cpus":[33,34,35,39],"cpu_pct_sum":628.098,"rss_bytes_sum":557514752,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[208.0,112.0,208.0,100.1],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600},
  {"user_id":"ss5270","job_id":"151910054.gadi-pbs","t":1759914992.6728382,"allowed_cpus":[33,34,35,39],"cpu_pct_sum":190.011,"rss_bytes_sum":557514752,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[0.0,89.9,0.0,100.1],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600},
  {"user_id":"ss5270","job_id":"151910054.gadi-pbs","t":1759914993.173487,"allowed_cpus":[33,34,35,39],"cpu_pct_sum":198.063,"rss_bytes_sum":557514752,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[0.0,98.0,0.0,100.1],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600},
  {"user_id":"ss5270","job_id":"151910054.gadi-pbs","t":1759914993.674152,"allowed_cpus":[33,34,35,39],"cpu_pct_sum":672.239,"rss_bytes_sum":557514752,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[207.9,104.0,260.3,100.1],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600},
  {"user_id":"ss5270","job_id":"151910054.gadi-pbs","t":1759914994.1748025,"allowed_cpus":[33,34,35,39],"cpu_pct_sum":166.079,"rss_bytes_sum":557514752,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[0.0,66.0,0.0,100.1],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600},
  {"user_id":"ss5270","job_id":"151910054.gadi-pbs","t":1759914994.6754725,"allowed_cpus":[33,34,35,39],"cpu_pct_sum":599.584,"rss_bytes_sum":557518848,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[208.0,136.0,155.6,100.1],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600},
  {"user_id":"ss5270","job_id":"151910054.gadi-pbs","t":1759914995.1761339,"allowed_cpus":[33,34,35,39],"cpu_pct_sum":194.066,"rss_bytes_sum":557518848,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[0.0,94.0,0.0,100.1],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600},
  {"user_id":"ss5270","job_id":"151910054.gadi-pbs","t":1759914995.6768062,"allowed_cpus":[33,34,35,39],"cpu_pct_sum":621.871,"rss_bytes_sum":557518848,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[207.9,106.0,207.9,100.1],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600},
  {"user_id":"ss5270","job_id":"151910054.gadi-pbs","t":1759914996.1774638,"allowed_cpus":[33,34,35,39],"cpu_pct_sum":166.075,"rss_bytes_sum":557518848,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[0.0,66.0,0.0,100.1],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600},
  {"user_id":"ss5270","job_id":"151910054.gadi-pbs","t":1759914996.6781478,"allowed_cpus":[33,34,35,39],"cpu_pct_sum":651.972,"rss_bytes_sum":557518848,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[208.0,136.0,208.0,100.1],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600},
  {"user_id":"ss5270","job_id":"151910054.gadi-pbs","t":1759914997.178826,"allowed_cpus":[33,34,35,39],"cpu_pct_sum":194.065,"rss_bytes_sum":557518848,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[0.0,94.0,0.0,100.1],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600},
  {"user_id":"ss5270","job_id":"151910054.gadi-pbs","t":1759914997.6795073,"allowed_cpus":[33,34,35,39],"cpu_pct_sum":621.818,"rss_bytes_sum":557518848,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[207.9,106.0,207.9,100.0],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600},
  {"user_id":"ss5270","job_id":"151910054.gadi-pbs","t":1759914998.1801667,"allowed_cpus":[33,34,35,39],"cpu_pct_sum":166.076,"rss_bytes_sum":557518848,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[0.0,66.0,0.0,100.1],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600},
  {"user_id":"ss5270","job_id":"151910054.gadi-pbs","t":1759914998.6808515,"allowed_cpus":[33,34,35,39],"cpu_pct_sum":651.966,"rss_bytes_sum":557518848,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[208.0,135.9,208.0,100.1],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600},
  {"user_id":"ss5270","job_id":"151910054.gadi-pbs","t":1759914999.1815145,"allowed_cpus":[33,34,35,39],"cpu_pct_sum":192.07,"rss_bytes_sum":557518848,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[0.0,92.0,0.0,100.1],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600},
  {"user_id":"ss5270","job_id":"151910054.gadi-pbs","t":1759914999.6821842,"allowed_cpus":[33,34,35,39],"cpu_pct_sum":623.864,"rss_bytes_sum":557518848,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[207.9,108.0,207.9,100.1],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600},
  {"user_id":"ss5270","job_id":"151910054.gadi-pbs","t":1759915000.182849,"allowed_cpus":[33,34,35,39],"cpu_pct_sum":166.074,"rss_bytes_sum":557518848,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[0.0,66.0,0.0,100.1],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600},
  {"user_id":"ss5270","job_id":"151910054.gadi-pbs","t":1759915000.6835182,"allowed_cpus":[33,34,35,39],"cpu_pct_sum":651.979,"rss_bytes_sum":557518848,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[208.0,136.0,208.0,100.1],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600},
  {"user_id":"ss5270","job_id":"151910054.gadi-pbs","t":1759915001.184187,"allowed_cpus":[33,34,35,39],"cpu_pct_sum":190.064,"rss_bytes_sum":557518848,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[0.0,90.0,0.0,100.1],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600},
  {"user_id":"ss5270","job_id":"151910054.gadi-pbs","t":1759915001.6848679,"allowed_cpus":[33,34,35,39],"cpu_pct_sum":627.867,"rss_bytes_sum":557518848,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[207.9,112.0,207.9,100.1],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600},
  {"user_id":"ss5270","job_id":"151910054.gadi-pbs","t":1759915002.185567,"allowed_cpus":[33,34,35,39],"cpu_pct_sum":164.067,"rss_bytes_sum":557522944,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[0.0,64.0,0.0,100.1],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600},
  {"user_id":"ss5270","job_id":"151910054.gadi-pbs","t":1759915002.6862416,"allowed_cpus":[33,34,35,39],"cpu_pct_sum":651.99,"rss_bytes_sum":557522944,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[208.0,136.0,208.0,100.1],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600},
  {"user_id":"ss5270","job_id":"151910054.gadi-pbs","t":1759915003.1869068,"allowed_cpus":[33,34,35,39],"cpu_pct_sum":188.071,"rss_bytes_sum":557522944,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[0.0,88.0,0.0,100.1],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600},
  {"user_id":"ss5270","job_id":"151910054.gadi-pbs","t":1759915003.6876385,"allowed_cpus":[33,34,35,39],"cpu_pct_sum":614.938,"rss_bytes_sum":557563904,"n_procs":9,"system_percpu_pct":[98.0,100.0,39.6,100.0],"tree_percpu_pct":[228.6,118.7,168.5,99.1],"system_cpu_efficiency":337.583,"booked_walltime":"00:10:00","booked_walltime_sec":600},
  {"user_id":"ss5270","job_id":"151910054.gadi-pbs","t":1759915004.1893194,"allowed_cpus":[33,34,35,39],"cpu_pct_sum":18.421,"rss_bytes_sum":533078016,"n_procs":9,"system_percpu_pct":[4.0,5.9,7.7,6.0],"tree_percpu_pct":[4.0,4.0,4.7,5.7],"system_cpu_efficiency":23.575,"booked_walltime":"00:10:00","booked_walltime_sec":600},
];

// Convert bytes → human readable
function bytesToHuman(b) {
  if (b < 1024) return `${b} B`;
  if (b < 1024 ** 2) return `${(b / 1024).toFixed(1)} KB`;
  if (b < 1024 ** 3) return `${(b / 1024 ** 2).toFixed(1)} MB`;
  return `${(b / 1024 ** 3).toFixed(3)} GB`;
}

// --- Derived series & KPIs from updatedData ---
const allowedCpus = updatedData[0]?.allowed_cpus ?? [];
const jobId = updatedData[0]?.job_id ?? '—';
const userId = updatedData[0]?.user_id ?? '—';
const hardwareCeiling = allowedCpus.length * 100; // e.g., 4 CPUs → 400%
const samples = updatedData.length;
const t0 = updatedData[0]?.t ?? 0;
const tN = updatedData[updatedData.length - 1]?.t ?? t0;
const durationSec = Math.max(0, tN - t0);

// Series
const systemEffSeries = updatedData.map((s) =>
  typeof s.system_cpu_efficiency === 'number' ? s.system_cpu_efficiency : (s.system_percpu_pct || []).reduce((a, b) => a + b, 0)
);
const systemEffSeriesClamped = systemEffSeries.map((v) => Math.min(v, hardwareCeiling));
const memSeries = updatedData.map((s) => s.rss_bytes_sum || 0);
const timelineLabels = updatedData.map((s, i) => `${((s.t - t0)).toFixed(1)}s`);
const nProcsPeak = Math.max(...updatedData.map((s) => s.n_procs ?? 0));

// Per-CPU averages (system_percpu_pct)
const k = allowedCpus.length;
const sumPerCpu = Array(k).fill(0);
updatedData.forEach((s) => {
  (s.system_percpu_pct || []).forEach((v, i) => {
    if (i < k) sumPerCpu[i] += v;
  });
});
const avgPerCpu = sumPerCpu.map((sum) => (samples ? sum / samples : 0));

// Aggregates
const avgEfficiency = systemEffSeries.reduce((a, b) => a + b, 0) / (samples || 1);
const avgEffPctOfHW = (avgEfficiency / (hardwareCeiling || 1)) * 100;
const peakEfficiency = Math.max(...systemEffSeries);
const clampedPeakEfficiency = Math.min(peakEfficiency, hardwareCeiling);
const peakRSS = Math.max(...memSeries);

// Approximate integration to core-seconds using piecewise linear over timestamps
let coreSeconds = 0;
for (let i = 1; i < updatedData.length; i++) {
  const dt = updatedData[i].t - updatedData[i - 1].t; // seconds
  if (dt > 0) {
    const effPrev = systemEffSeries[i - 1];
    const effCurr = systemEffSeries[i];
    const effAvg = (effPrev + effCurr) / 2; // percent of all cores
    coreSeconds += (effAvg / 100) * dt; // summed core-seconds over window
  }
}

// --- UI helpers (unchanged visuals) ---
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

function sparkScale(values, w, h, pad = 0) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const dx = (w - pad * 2) / Math.max(1, values.length - 1);
  const scaleX = (i) => pad + i * dx;
  const normY = (v) => (max === min ? 0.5 : (v - min) / (max - min));
  const scaleY = (v) => pad + (h - pad * 2) * (1 - normY(v));
  return { scaleX, scaleY, min, max };
}

function PolylineSpark({ values, width = 420, height = 120, pad = 10, labels, title, showMaxLine, maxLine }) {
  const { scaleX, scaleY } = sparkScale(values, width, height, pad);
  const pts = values.map((v, i) => `${scaleX(i)},${scaleY(v)}`).join(' ');
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-28">
      {showMaxLine && (
        <line x1={0} x2={width} y1={scaleY(maxLine)} y2={scaleY(maxLine)} strokeDasharray="4 3" className="stroke-current opacity-30" />
      )}
      <polyline fill="none" stroke="currentColor" strokeWidth="2.5" points={pts} className="text-blue-600" />
      {values.map((v, i) => (
        <circle key={i} cx={scaleX(i)} cy={scaleY(v)} r={2} className="fill-blue-600" />
      ))}
      {title && (
        <text x={width / 2} y={12} textAnchor="middle" className="fill-current text-[11px] opacity-80">{title}</text>
      )}
    </svg>
  );
}

function BarRow({ label, value, max = 100 }) {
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

  // KPIs sourced from updatedData (system_* fields)
  const kpis = [
    { label: 'Job ID', value: jobId },
    { label: 'Avg efficiency (sum)', value: `${avgEfficiency.toFixed(1)}%` },
    { label: 'Avg efficiency of HW', value: `${avgEffPctOfHW.toFixed(1)}%` },
    { label: 'Peak efficiency (clamped)', value: `${clampedPeakEfficiency.toFixed(1)}% / ${hardwareCeiling}%` },
    { label: 'Peak RSS', value: bytesToHuman(peakRSS) },
    { label: 'Peak processes', value: nProcsPeak },
    { label: 'Duration', value: `${durationSec.toFixed(2)}s` },
    { label: 'CPUs used', value: allowedCpus.join(', ') || '—' },
  ];

  // Memory MB
  const memMB = memSeries.map((b) => b / (1024 * 1024));

  // Recent jobs (this run + two mocks), CPU column reflects avgEffPctOfHW
  const recentJobs = [
    {
      id: jobId,
      name: 'Real run (system \u2191)',
      project: 'gadi-pbs',
      cpu: Math.round(avgEffPctOfHW),
      mem: Math.round((peakRSS / (1024 ** 3)) / 0.52 * 100), // scale vs ~0.52 GB
      wall: `${durationSec.toFixed(0)}s / ${updatedData[0]?.booked_walltime || '—'}`,
      status: 'Completed',
    },
    { id: '812346', name: 'CFD-Turbulence', project: 'mech-queue', cpu: 45, mem: 80, wall: '03:10 / 04:00', status: 'Failed' },
    { id: '812347', name: 'Genome-Map', project: 'bio-queue', cpu: 88, mem: 72, wall: '00:55 / 01:30', status: 'Completed' },
  ];

  const mockNotifications = [
    { id: 1, message: `Job ${jobId} metrics captured (system-based)`, time: 'just now', type: 'success' },
    { id: 4, message: 'System maintenance scheduled for tonight', time: '2 days ago', type: 'warning' },
  ];

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 dark:bg-gray-900 dark:text-gray-100">
      {/* Top Nav */}
      <nav className="sticky top-0 z-10 backdrop-blur bg-white/75 dark:bg-gray-800/70 border-b border-gray-200 dark:border-gray-700">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="text-base sm:text-lg font-semibold">HPC Resource Dashboard</div>
            <Badge color="blue">live: {jobId}</Badge>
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
              title={`Sam Green (Last login: Oct 1, 2025)`}
            >
              SG
            </button>
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Welcome */}
        <section className="flex items-center justify-between">
          <div>
            <h2 className="text-xl sm:text-2xl font-semibold">Job metrics wired (system)</h2>
            <p className="text-sm text-gray-600 dark:text-gray-300">{userId} • {jobId}</p>
          </div>
          <Badge color={avgEffPctOfHW >= 70 ? 'green' : avgEffPctOfHW >= 40 ? 'yellow' : 'red'}>
            Avg HW efficiency: {avgEffPctOfHW.toFixed(1)}%
          </Badge>
        </section>

        {/* KPIs */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {kpis.map((k) => (
            <div key={k.label} className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 shadow-sm">
              <div className="text-sm text-gray-600 dark:text-gray-300">{k.label}</div>
              <div className="mt-1 text-2xl font-semibold break-all">{k.value}</div>
            </div>
          ))}
        </section>

        {/* Charts */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium">System CPU efficiency over run (sum %)</h3>
              <span className="text-xs text-gray-500">{samples} samples</span>
            </div>
            <div className="mt-3">
              <PolylineSpark
                values={systemEffSeriesClamped}
                title={`Clamped at ${hardwareCeiling}% (${allowedCpus.length} CPUs)`}
                showMaxLine
                maxLine={hardwareCeiling}
              />
              <div className="grid grid-cols-2 gap-2 text-xs text-gray-600 dark:text-gray-300">
                <div>Avg: {avgEfficiency.toFixed(1)}%</div>
                <div>Peak (raw): {peakEfficiency.toFixed(1)}%</div>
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

        {/* Per-CPU averages (system-based) */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium">Per-CPU average utilization (system)</h3>
            <span className="text-xs text-gray-500">CPUs: {allowedCpus.join(', ')}</span>
          </div>
          <div className="mt-4 space-y-3">
            {avgPerCpu.map((v, idx) => (
              <BarRow key={idx} label={`CPU ${allowedCpus[idx] ?? idx}`} value={v} max={100} />
            ))}
          </div>
        </section>

        {/* Recent Jobs (real first) */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium">Recent jobs</h3>
            <span className="text-xs text-gray-500">system metrics</span>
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
                      <Badge>Completed</Badge>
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

      {/* Job details modal */}
      {selectedJob && (
        <div className="fixed inset-0 z-20 flex items-center justify-center pointer-events-none">
          <div className="absolute inset-0 bg-black/40 pointer-events-auto" onClick={() => setSelectedJob(null)} />
          <div className="relative z-30 w-full max-w-lg mx-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 shadow-xl p-6 pointer-events-auto">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-lg font-semibold">Job details</h4>
              <div className="flex items-center gap-2">
                <button onClick={() => alert('Export PDF (demo)')} className="px-3 py-1.5 text-sm rounded-md bg-blue-600 text-white hover:bg-blue-700">Export PDF</button>
                <button onClick={() => alert('Export CSV (demo)')} className="px-3 py-1.5 text-sm rounded-md bg-green-600 text-white hover:bg-green-700">Export CSV</button>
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
                  <tr className="border-t border-gray-100 dark:border-gray-700/60"><td className="py-2 pr-4">Avg HW efficiency</td><td className={`py-2 pr-4 ${efficiencyColors(selectedJob.cpu).text}`}>{selectedJob.cpu}%</td></tr>
                  <tr className="border-t border-gray-100 dark:border-gray-700/60"><td className="py-2 pr-4">Peak RSS</td><td className="py-2 pr-4">{bytesToHuman(peakRSS)}</td></tr>
                  <tr className="border-t border-gray-100 dark:border-gray-700/60"><td className="py-2 pr-4">Walltime</td><td className="py-2 pr-4">{selectedJob.wall}</td></tr>
                  <tr className="border-t border-gray-100 dark:border-gray-700/60"><td className="py-2 pr-4">Status</td><td className="py-2 pr-4">{selectedJob.status}</td></tr>
                  <tr className="border-t border-gray-100 dark:border-gray-700/60"><td className="py-2 pr-4">Core-seconds (approx)</td><td className="py-2 pr-4">{coreSeconds.toFixed(2)}</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
