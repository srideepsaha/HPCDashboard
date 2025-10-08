import React from 'react';

// --- Latest samples including job_name / queue / project + booked memory ---
const updatedData = [
  {"user_id":"ss5270","job_id":"151913322.gadi-pbs","queue":"normal-exec","job_name":"mpi_pi","project":"nf33","t":1759922070.2453945,"allowed_cpus":[36,37,38,39],"cpu_pct_sum":280.513,"rss_bytes_sum":149229568,"n_procs":10,"system_percpu_pct":[67.3,70.2,68.7,72.9],"tree_percpu_pct":[69.2,69.5,70.4,71.4],"system_cpu_efficiency":279.226,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151913322.gadi-pbs","queue":"normal-exec","job_name":"mpi_pi","project":"nf33","t":1759922070.747178,"allowed_cpus":[36,37,38,39],"cpu_pct_sum":253.988,"rss_bytes_sum":557727744,"n_procs":9,"system_percpu_pct":[70.0,68.0,69.4,68.6],"tree_percpu_pct":[61.8,61.6,68.7,61.9],"system_cpu_efficiency":276.015,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151913322.gadi-pbs","queue":"normal-exec","job_name":"mpi_pi","project":"nf33","t":1759922071.2479057,"allowed_cpus":[36,37,38,39],"cpu_pct_sum":307.896,"rss_bytes_sum":557903872,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[103.9,103.9,100.1,0.0],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151913322.gadi-pbs","queue":"normal-exec","job_name":"mpi_pi","project":"nf33","t":1759922071.7486491,"allowed_cpus":[36,37,38,39],"cpu_pct_sum":252.025,"rss_bytes_sum":558002176,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[82.0,70.0,100.1,0.0],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151913322.gadi-pbs","queue":"normal-exec","job_name":"mpi_pi","project":"nf33","t":1759922072.2493713,"allowed_cpus":[36,37,38,39],"cpu_pct_sum":559.948,"rss_bytes_sum":558002176,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[120.0,132.0,100.1,207.9],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151913322.gadi-pbs","queue":"normal-exec","job_name":"mpi_pi","project":"nf33","t":1759922072.7501109,"allowed_cpus":[36,37,38,39],"cpu_pct_sum":240.03,"rss_bytes_sum":558080000,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[70.0,70.0,100.1,0.0],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151913322.gadi-pbs","queue":"normal-exec","job_name":"mpi_pi","project":"nf33","t":1759922073.2513456,"allowed_cpus":[36,37,38,39],"cpu_pct_sum":568.882,"rss_bytes_sum":558080000,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[130.5,130.5,100.0,207.9],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151913322.gadi-pbs","queue":"normal-exec","job_name":"mpi_pi","project":"nf33","t":1759922073.7520761,"allowed_cpus":[36,37,38,39],"cpu_pct_sum":248.948,"rss_bytes_sum":558080000,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[79.4,69.4,100.1,0.0],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151913322.gadi-pbs","queue":"normal-exec","job_name":"mpi_pi","project":"nf33","t":1759922074.2528002,"allowed_cpus":[36,37,38,39],"cpu_pct_sum":429.861,"rss_bytes_sum":558080000,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[56.0,66.0,100.0,207.9],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151913322.gadi-pbs","queue":"normal-exec","job_name":"mpi_pi","project":"nf33","t":1759922074.7535732,"allowed_cpus":[36,37,38,39],"cpu_pct_sum":369.963,"rss_bytes_sum":558080000,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[135.9,133.9,100.1,0.0],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151913322.gadi-pbs","queue":"normal-exec","job_name":"mpi_pi","project":"nf33","t":1759922075.2543159,"allowed_cpus":[36,37,38,39],"cpu_pct_sum":441.984,"rss_bytes_sum":558080000,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[66.0,68.0,100.1,207.9],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151913322.gadi-pbs","queue":"normal-exec","job_name":"mpi_pi","project":"nf33","t":1759922075.7550693,"allowed_cpus":[36,37,38,39],"cpu_pct_sum":375.976,"rss_bytes_sum":558080000,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[141.9,133.9,100.1,0.0],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151913322.gadi-pbs","queue":"normal-exec","job_name":"mpi_pi","project":"nf33","t":1759922076.2558131,"allowed_cpus":[36,37,38,39],"cpu_pct_sum":481.842,"rss_bytes_sum":558153728,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[60.0,68.0,100.1,253.8],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151913322.gadi-pbs","queue":"normal-exec","job_name":"mpi_pi","project":"nf33","t":1759922076.7565696,"allowed_cpus":[36,37,38,39],"cpu_pct_sum":369.961,"rss_bytes_sum":558153728,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[135.9,133.9,100.1,0.0],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151913322.gadi-pbs","queue":"normal-exec","job_name":"mpi_pi","project":"nf33","t":1759922077.2573183,"allowed_cpus":[36,37,38,39],"cpu_pct_sum":396.165,"rss_bytes_sum":558153728,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[66.0,68.0,100.1,162.1],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151913322.gadi-pbs","queue":"normal-exec","job_name":"mpi_pi","project":"nf33","t":1759922077.758074,"allowed_cpus":[36,37,38,39],"cpu_pct_sum":375.91,"rss_bytes_sum":558153728,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[139.9,135.9,100.1,0.0],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151913322.gadi-pbs","queue":"normal-exec","job_name":"mpi_pi","project":"nf33","t":1759922078.25882,"allowed_cpus":[36,37,38,39],"cpu_pct_sum":447.987,"rss_bytes_sum":558186496,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[68.0,72.0,100.1,207.9],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151913322.gadi-pbs","queue":"normal-exec","job_name":"mpi_pi","project":"nf33","t":1759922078.7595646,"allowed_cpus":[36,37,38,39],"cpu_pct_sum":357.959,"rss_bytes_sum":558186496,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[129.9,127.9,100.1,0.0],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151913322.gadi-pbs","queue":"normal-exec","job_name":"mpi_pi","project":"nf33","t":1759922079.2603145,"allowed_cpus":[36,37,38,39],"cpu_pct_sum":465.993,"rss_bytes_sum":558186496,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[78.0,80.0,100.1,207.9],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151913322.gadi-pbs","queue":"normal-exec","job_name":"mpi_pi","project":"nf33","t":1759922079.7610538,"allowed_cpus":[36,37,38,39],"cpu_pct_sum":347.943,"rss_bytes_sum":558186496,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[123.9,123.9,100.1,0.0],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151913322.gadi-pbs","queue":"normal-exec","job_name":"mpi_pi","project":"nf33","t":1759922080.2617862,"allowed_cpus":[36,37,38,39],"cpu_pct_sum":476.004,"rss_bytes_sum":558186496,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[84.0,84.0,100.1,207.9],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151913322.gadi-pbs","queue":"normal-exec","job_name":"mpi_pi","project":"nf33","t":1759922080.7625465,"allowed_cpus":[36,37,38,39],"cpu_pct_sum":331.957,"rss_bytes_sum":558190592,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[115.9,115.9,100.1,0.0],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151913322.gadi-pbs","queue":"normal-exec","job_name":"mpi_pi","project":"nf33","t":1759922081.2632873,"allowed_cpus":[36,37,38,39],"cpu_pct_sum":491.976,"rss_bytes_sum":558190592,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[92.0,92.0,100.1,207.9],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151913322.gadi-pbs","queue":"normal-exec","job_name":"mpi_pi","project":"nf33","t":1759922081.7640195,"allowed_cpus":[36,37,38,39],"cpu_pct_sum":319.955,"rss_bytes_sum":558190592,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[109.9,109.9,100.1,0.0],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151913322.gadi-pbs","queue":"normal-exec","job_name":"mpi_pi","project":"nf33","t":1759922082.2647603,"allowed_cpus":[36,37,38,39],"cpu_pct_sum":503.986,"rss_bytes_sum":558190592,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[98.0,98.0,100.1,207.9],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151913322.gadi-pbs","queue":"normal-exec","job_name":"mpi_pi","project":"nf33","t":1759922082.7655084,"allowed_cpus":[36,37,38,39],"cpu_pct_sum":309.959,"rss_bytes_sum":558198784,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[103.9,105.9,100.1,0.0],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151913322.gadi-pbs","queue":"normal-exec","job_name":"mpi_pi","project":"nf33","t":1759922083.266255,"allowed_cpus":[36,37,38,39],"cpu_pct_sum":513.99,"rss_bytes_sum":558198784,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[104.0,102.0,100.1,207.9],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151913322.gadi-pbs","queue":"normal-exec","job_name":"mpi_pi","project":"nf33","t":1759922083.7670057,"allowed_cpus":[36,37,38,39],"cpu_pct_sum":295.96,"rss_bytes_sum":558198784,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[97.9,97.9,100.1,0.0],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151913322.gadi-pbs","queue":"normal-exec","job_name":"mpi_pi","project":"nf33","t":1759922084.2677534,"allowed_cpus":[36,37,38,39],"cpu_pct_sum":527.975,"rss_bytes_sum":558198784,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[110.0,110.0,100.1,207.9],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151913322.gadi-pbs","queue":"normal-exec","job_name":"mpi_pi","project":"nf33","t":1759922084.7685163,"allowed_cpus":[36,37,38,39],"cpu_pct_sum":285.971,"rss_bytes_sum":558198784,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[91.9,93.9,100.1,0.0],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151913322.gadi-pbs","queue":"normal-exec","job_name":"mpi_pi","project":"nf33","t":1759922085.269279,"allowed_cpus":[36,37,38,39],"cpu_pct_sum":234.04,"rss_bytes_sum":558198784,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[68.0,66.0,100.1,0.0],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151913322.gadi-pbs","queue":"normal-exec","job_name":"mpi_pi","project":"nf33","t":1759922085.7700093,"allowed_cpus":[36,37,38,39],"cpu_pct_sum":575.939,"rss_bytes_sum":558198784,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[133.9,133.9,100.1,207.9],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151913322.gadi-pbs","queue":"normal-exec","job_name":"mpi_pi","project":"nf33","t":1759922086.2707434,"allowed_cpus":[36,37,38,39],"cpu_pct_sum":236.048,"rss_bytes_sum":558198784,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[68.0,68.0,100.1,0.0],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151913322.gadi-pbs","queue":"normal-exec","job_name":"mpi_pi","project":"nf33","t":1759922086.771472,"allowed_cpus":[36,37,38,39],"cpu_pct_sum":575.898,"rss_bytes_sum":558198784,"n_procs":9,"system_percpu_pct":[100.0,100.0,100.0,100.0],"tree_percpu_pct":[133.9,133.9,100.1,207.9],"system_cpu_efficiency":400.0,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151913322.gadi-pbs","queue":"normal-exec","job_name":"mpi_pi","project":"nf33","t":1759922087.2732348,"allowed_cpus":[36,37,38,39],"cpu_pct_sum":235.883,"rss_bytes_sum":558215168,"n_procs":9,"system_percpu_pct":[44.0,100.0,100.0,49.0],"tree_percpu_pct":[55.4,0.0,42.2,138.3],"system_cpu_efficiency":293.02,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296},
  {"user_id":"ss5270","job_id":"151913322.gadi-pbs","queue":"normal-exec","job_name":"mpi_pi","project":"nf33","t":1759922087.7749922,"allowed_cpus":[36,37,38,39],"cpu_pct_sum":255.427,"rss_bytes_sum":558215168,"n_procs":9,"system_percpu_pct":[10.0,30.0,31.4,14.0],"tree_percpu_pct":[11.4,142.2,88.2,13.7],"system_cpu_efficiency":85.373,"booked_walltime":"00:10:00","booked_walltime_sec":600,"booked_mem":"4294967296b","booked_mem_bytes":4294967296}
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
const jobName = updatedData[0]?.job_name ?? '—';
const queue = updatedData[0]?.queue ?? '—';
const project = updatedData[0]?.project ?? '—';

const hardwareCeiling = allowedCpus.length * 100; // e.g., 4 CPUs → 400%
const samples = updatedData.length;
const t0 = updatedData[0]?.t ?? 0;
const tN = updatedData[updatedData.length - 1]?.t ?? t0;
const durationSec = Math.max(0, tN - t0);

// Series
const systemEffSeries = updatedData.map((s) =>
  typeof s.system_cpu_efficiency === 'number'
    ? s.system_cpu_efficiency
    : (s.system_percpu_pct || []).reduce((a, b) => a + b, 0)
);
const systemEffSeriesClamped = systemEffSeries.map((v) => Math.min(v, hardwareCeiling));
const memSeries = updatedData.map((s) => s.rss_bytes_sum || 0);
const timelineLabels = updatedData.map((s) => `${(s.t - t0).toFixed(1)}s`);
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

// --- UI helpers (no TypeScript) ---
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

function PolylineSpark({ values, width = 420, height = 120, pad = 10, title, showMaxLine, maxLine }) {
  const { scaleX, scaleY } = sparkScale(values, width, height, pad);
  const pts = values.map((v, i) => `${scaleX(i)},${scaleY(v)}`).join(' ');
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-28">
      {showMaxLine && typeof maxLine === 'number' && (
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
      <div className="text-right font-mono">{typeof value === 'number' && value.toFixed ? value.toFixed(1) : String(value)}</div>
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

  // KPIs built from updatedData; conditionally include booked memory rows
  const kpis = [
    { label: 'Job ID', value: jobId },
    { label: 'Avg efficiency (sum)', value: `${avgEfficiency.toFixed(1)}%` },
    { label: 'Avg efficiency of HW', value: `${avgEffPctOfHW.toFixed(1)}%` },
    { label: 'Peak efficiency', value: `${clampedPeakEfficiency.toFixed(1)}% / ${hardwareCeiling}%` },
    { label: 'Peak RSS', value: bytesToHuman(peakRSS) },
    ...(bookedMemBytes
      ? [
          { label: 'Booked memory', value: bytesToHuman(bookedMemBytes) },
          { label: 'Mem util (peak/booked)', value: memUtilPct != null ? `${memUtilPct.toFixed(1)}%` : 'N/A' },
        ]
      : []),
    { label: 'Peak processes', value: nProcsPeak },
    { label: 'Duration', value: `${durationSec.toFixed(2)}s` },
    { label: 'CPUs used', value: allowedCpus.join(', ') || '—' },
  ];

  // Memory MB series for chart
  const memMB = memSeries.map((b) => b / (1024 * 1024));

  // Recent jobs (this run + two mocks), CPU column reflects avgEffPctOfHW
  const recentJobs = [
    {
      id: jobId,
      name: jobName || 'Real run (system ↑)',
      project: `${queue}/${project}`,
      cpu: Math.round(avgEffPctOfHW),
      mem: bookedMemBytes && memUtilPct != null
        ? Math.round(memUtilPct)
        : Math.round(((peakRSS / (1024 ** 3)) / 0.52) * 100), // fallback, unchanged
      wall: `${durationSec.toFixed(0)}s / ${updatedData[0]?.booked_walltime || '—'}`,
      status: 'Completed',
    },
    { id: '812346', name: 'CFD-Turbulence', project: 'mech-queue', cpu: 45, mem: 80, wall: '03:10 / 04:00', status: 'Failed' },
    { id: '812347', name: 'Genome-Map', project: 'bio-queue', cpu: 88, mem: 72, wall: '00:55 / 01:30', status: 'Completed' },
  ];

  const mockNotifications = [
    { id: 1, message: `Job ${jobId} (${jobName}) metrics captured (system-based)`, time: 'just now', type: 'success' },
    { id: 4, message: 'System maintenance scheduled for tonight', time: '2 days ago', type: 'warning' },
  ];

  const firstLabel = timelineLabels[0] || '';
  const lastLabel = timelineLabels[timelineLabels.length - 1] || '';
  const memStart = memSeries[0] ?? 0;
  const memEnd = memSeries[memSeries.length - 1] ?? 0;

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
            <p className="text-sm text-gray-600 dark:text-gray-300">
              {userId} • {jobId} • {jobName} • {queue}/{project}
            </p>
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
              <span className="text-xs text-gray-500">
                peak {bytesToHuman(peakRSS)}{bookedMemBytes ? ` • booked ${bytesToHuman(bookedMemBytes)}` : ''}
              </span>
            </div>
            <div className="mt-3">
              <PolylineSpark values={memMB} />
              <div className="grid grid-cols-2 gap-2 text-xs text-gray-600 dark:text-gray-300">
                <div>Start: {bytesToHuman(memStart)}</div>
                <div>End: {bytesToHuman(memEnd)}</div>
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
                        const eff = efficiencyColors(j.cpu);
                        return (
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
                  <tr className="border-t border-gray-100 dark:border-gray-700/60"><td className="py-2 pr-4">Avg HW efficiency</td><td className={`${efficiencyColors(selectedJob.cpu).text} py-2 pr-4`}>{selectedJob.cpu}%</td></tr>
                  <tr className="border-t border-gray-100 dark:border-gray-700/60"><td className="py-2 pr-4">Peak RSS</td><td className="py-2 pr-4">{bytesToHuman(peakRSS)}</td></tr>
                  {bookedMemBytes && <tr className="border-t border-gray-100 dark:border-gray-700/60"><td className="py-2 pr-4">Booked memory</td><td className="py-2 pr-4">{bytesToHuman(bookedMemBytes)}</td></tr>}
                  {bookedMemBytes && <tr className="border-t border-gray-100 dark:border-gray-700/60"><td className="py-2 pr-4">Mem util (peak/booked)</td><td className="py-2 pr-4">{memUtilPct != null ? `${memUtilPct.toFixed(1)}%` : 'N/A'}</td></tr>}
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
