import React from 'react';

// --- Updated again: use latest samples with booked memory, and compute memory utilization vs booked_mem_bytes ---
// All CPU metrics still derived from system_percpu_pct; total efficiency uses system_cpu_efficiency.
// Dataset: latest "updated data with booked memory" you provided for job 151911718.gadi-pbs
const updatedData = [
  {"user_id":"ss5270","job_id":"151911718.gadi-pbs","t":1759917223.7858222,"allowed_cpus":[0,1,2,3],"cpu_pct_sum":309.561,"rss_bytes_sum":154927104,"n_procs":9,"system_percpu_pct":[79.2,75.5,80.8,76.9],"tree_percpu_pct":[75.6,76.2,80.2,77.6],"system_cpu_efficiency":312.369,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151911718.gadi-pbs","t":1759917224.2875326,"allowed_cpus":[0,1,2,3],"cpu_pct_sum":202.042,"rss_bytes_sum":544788480,"n_procs":9,"system_percpu_pct":[88.2,83.3,82.0,80.0],"tree_percpu_pct":[82.7,81.9,21.7,15.7],"system_cpu_efficiency":333.569,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151911718.gadi-pbs","t":1759917224.7882771,"allowed_cpus":[0,1,2,3],"cpu_pct_sum":401.992,"rss_bytes_sum":545099776,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,98.0],"tree_percpu_pct":[98.5,100.0,137.1,66.4],"system_cpu_efficiency":398.039,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151911718.gadi-pbs","t":1759917225.2890143,"allowed_cpus":[0,1,2,3],"cpu_pct_sum":392.665,"rss_bytes_sum":545214464,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[98.3,100.1,64.0,130.3],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151911718.gadi-pbs","t":1759917225.7897544,"allowed_cpus":[0,1,2,3],"cpu_pct_sum":334.53,"rss_bytes_sum":545214464,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[98.5,100.1,135.9,0.0],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151911718.gadi-pbs","t":1759917226.2909195,"allowed_cpus":[0,1,2,3],"cpu_pct_sum":475.889,"rss_bytes_sum":545214464,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[100.1,100.0,67.9,207.9],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151911718.gadi-pbs","t":1759917226.792157,"allowed_cpus":[0,1,2,3],"cpu_pct_sum":334.029,"rss_bytes_sum":545214464,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[98.0,100.0,136.0,0.0],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151911718.gadi-pbs","t":1759917227.2928758,"allowed_cpus":[0,1,2,3],"cpu_pct_sum":476.964,"rss_bytes_sum":545214464,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[99.0,100.1,70.0,207.8],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151911718.gadi-pbs","t":1759917227.7936287,"allowed_cpus":[0,1,2,3],"cpu_pct_sum":350.351,"rss_bytes_sum":545304576,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[100.4,63.5,131.9,54.6],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151911718.gadi-pbs","t":1759917228.2943664,"allowed_cpus":[0,1,2,3],"cpu_pct_sum":425.022,"rss_bytes_sum":545304576,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[99.7,96.0,76.0,153.3],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151911718.gadi-pbs","t":1759917228.79511,"allowed_cpus":[0,1,2,3],"cpu_pct_sum":278.981,"rss_bytes_sum":545304576,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[99.9,53.2,125.9,0.0],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151911718.gadi-pbs","t":1759917229.2958772,"allowed_cpus":[0,1,2,3],"cpu_pct_sum":564.259,"rss_bytes_sum":545341440,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[99.7,174.7,82.0,207.9],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151911718.gadi-pbs","t":1759917229.7966182,"allowed_cpus":[0,1,2,3],"cpu_pct_sum":219.753,"rss_bytes_sum":545341440,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[99.8,0.0,119.9,0.0],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151911718.gadi-pbs","t":1759917230.2973292,"allowed_cpus":[0,1,2,3],"cpu_pct_sum":583.652,"rss_bytes_sum":545341440,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[99.8,187.9,88.0,207.9],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151911718.gadi-pbs","t":1759917230.7980676,"allowed_cpus":[0,1,2,3],"cpu_pct_sum":213.727,"rss_bytes_sum":545341440,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[99.8,0.0,113.9,0.0],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151911718.gadi-pbs","t":1759917231.2988167,"allowed_cpus":[0,1,2,3],"cpu_pct_sum":609.608,"rss_bytes_sum":545341440,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[99.8,207.9,94.0,207.9],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151911718.gadi-pbs","t":1759917231.7996154,"allowed_cpus":[0,1,2,3],"cpu_pct_sum":206.696,"rss_bytes_sum":545341440,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[98.8,0.0,107.9,0.0],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151911718.gadi-pbs","t":1759917232.3003583,"allowed_cpus":[0,1,2,3],"cpu_pct_sum":615.911,"rss_bytes_sum":545341440,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[99.8,208.0,100.0,208.0],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151911718.gadi-pbs","t":1759917232.8010817,"allowed_cpus":[0,1,2,3],"cpu_pct_sum":201.789,"rss_bytes_sum":545341440,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[99.8,0.0,101.9,0.0],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151911718.gadi-pbs","t":1759917233.3018107,"allowed_cpus":[0,1,2,3],"cpu_pct_sum":621.579,"rss_bytes_sum":545341440,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[99.8,207.9,106.0,207.9],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151911718.gadi-pbs","t":1759917233.8025498,"allowed_cpus":[0,1,2,3],"cpu_pct_sum":195.73,"rss_bytes_sum":545341440,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[99.8,0.0,95.9,0.0],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151911718.gadi-pbs","t":1759917234.3032572,"allowed_cpus":[0,1,2,3],"cpu_pct_sum":167.809,"rss_bytes_sum":545341440,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[99.8,0.0,68.0,0.0],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151911718.gadi-pbs","t":1759917234.804026,"allowed_cpus":[0,1,2,3],"cpu_pct_sum":649.427,"rss_bytes_sum":545341440,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[99.7,207.9,133.9,207.9],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151911718.gadi-pbs","t":1759917235.304754,"allowed_cpus":[0,1,2,3],"cpu_pct_sum":167.814,"rss_bytes_sum":545341440,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[99.8,0.0,68.0,0.0],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151911718.gadi-pbs","t":1759917235.8054817,"allowed_cpus":[0,1,2,3],"cpu_pct_sum":649.491,"rss_bytes_sum":545341440,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[99.7,207.9,134.0,207.9],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151911718.gadi-pbs","t":1759917236.3061986,"allowed_cpus":[0,1,2,3],"cpu_pct_sum":167.811,"rss_bytes_sum":545341440,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[99.8,0.0,68.0,0.0],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151911718.gadi-pbs","t":1759917236.8069174,"allowed_cpus":[0,1,2,3],"cpu_pct_sum":649.646,"rss_bytes_sum":545341440,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[99.8,207.9,134.0,208.0],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151911718.gadi-pbs","t":1759917237.307656,"allowed_cpus":[0,1,2,3],"cpu_pct_sum":167.729,"rss_bytes_sum":545341440,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[99.8,0.0,68.0,0.0],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151911718.gadi-pbs","t":1759917237.8083715,"allowed_cpus":[0,1,2,3],"cpu_pct_sum":583.515,"rss_bytes_sum":545341440,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[99.8,207.9,68.0,207.9],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151911718.gadi-pbs","t":1759917238.3090854,"allowed_cpus":[0,1,2,3],"cpu_pct_sum":233.768,"rss_bytes_sum":545341440,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[99.8,0.0,134.0,0.0],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151911718.gadi-pbs","t":1759917238.809828,"allowed_cpus":[0,1,2,3],"cpu_pct_sum":583.593,"rss_bytes_sum":545341440,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[99.8,207.9,68.0,207.9],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151911718.gadi-pbs","t":1759917239.3105671,"allowed_cpus":[0,1,2,3],"cpu_pct_sum":233.643,"rss_bytes_sum":545341440,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[99.7,0.0,133.9,0.0],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151911718.gadi-pbs","t":1759917239.8113012,"allowed_cpus":[0,1,2,3],"cpu_pct_sum":589.408,"rss_bytes_sum":545341440,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[99.6,207.9,74.0,207.9],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151911718.gadi-pbs","t":1759917240.3120136,"allowed_cpus":[0,1,2,3],"cpu_pct_sum":227.78,"rss_bytes_sum":545349632,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[99.8,0.0,127.9,0.0],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151911718.gadi-pbs","t":1759917240.813692,"allowed_cpus":[0,1,2,3],"cpu_pct_sum":538.918,"rss_bytes_sum":545374208,"n_procs":9,"system_percpu_pct":[100.0,45.1,27.5,32.0],"tree_percpu_pct":[99.1,199.6,52.6,187.7],"system_cpu_efficiency":204.549,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151911718.gadi-pbs","t":1759917241.3154247,"allowed_cpus":[0,1,2,3],"cpu_pct_sum":56.486,"rss_bytes_sum":545374208,"n_procs":9,"system_percpu_pct":[16.0,14.3,10.2,12.0],"tree_percpu_pct":[16.0,15.3,12.9,12.3],"system_cpu_efficiency":52.49,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296}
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
const bookedMemBytes = updatedData[0]?.booked_mem_bytes || null;
const memUtilPct = bookedMemBytes ? Math.max(0, Math.min(100, (peakRSS / bookedMemBytes) * 100)) : null;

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
// Build KPIs, conditionally adding booked-mem rows without nulls
  const kpis = [
    { label: "Job ID", value: jobId },
    { label: "Avg efficiency (sum)", value: `${avgEfficiency.toFixed(1)}%` },
    { label: "Avg efficiency of HW", value: `${avgEffPctOfHW.toFixed(1)}%` },
    { label: "Peak efficiency (clamped)", value: `${clampedPeakEfficiency.toFixed(1)}% / ${hardwareCeiling}%` },
    { label: "Peak RSS", value: bytesToHuman(peakRSS) },
    ...(bookedMemBytes
      ? [
          { label: "Booked memory", value: bytesToHuman(bookedMemBytes) },
          {
            label: "Mem util (peak/booked)",
            value: memUtilPct != null ? `${memUtilPct.toFixed(1)}%` : "N/A",
          },
        ]
      : []),
    { label: "Peak processes", value: nProcsPeak },
    { label: "Duration", value: `${durationSec.toFixed(2)}s` },
    { label: "CPUs used", value: allowedCpus.join(", ") || "—" },
  ];

  // Memory MB series for chart
  const memMB = memSeries.map((b) => b / (1024 * 1024));

  // Recent jobs (this run + two mocks), CPU column reflects avgEffPctOfHW
  const recentJobs = [
    {
      id: jobId,
      name: 'Real run (system ↑)',
      project: 'gadi-pbs',
      cpu: Math.round(avgEffPctOfHW),
      mem: bookedMemBytes ? Math.round(memUtilPct) : Math.round((peakRSS / (1024 ** 3)) / 0.52 * 100), // prefer booked memory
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
              <span className="text-xs text-gray-500">peak {bytesToHuman(peakRSS)}{bookedMemBytes ? ` • booked ${bytesToHuman(bookedMemBytes)}` : ''}</span>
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
                        <span className="w-14 text-right">{j.mem}%</span>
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
                  {bookedMemBytes && <tr className="border-t border-gray-100 dark:border-gray-700/60"><td className="py-2 pr-4">Booked memory</td><td className="py-2 pr-4">{bytesToHuman(bookedMemBytes)}</td></tr>}
                  {bookedMemBytes && <tr className="border-t border-gray-100 dark:border-gray-700/60"><td className="py-2 pr-4">Mem util (peak/booked)</td><td className="py-2 pr-4">{memUtilPct.toFixed(1)}%</td></tr>}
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
