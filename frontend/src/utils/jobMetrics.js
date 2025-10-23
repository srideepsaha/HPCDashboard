/**
 * Formats bytes to human readable string
 */
export function formatBytes(bytes) {
  let byte = bytes;
  
  // Handle string input with 'b' suffix (e.g., "4294967296b")
  if (typeof byte === 'string') {
    if (byte.endsWith('b')) {
      byte = parseInt(bytes.slice(0, -1));
    }
  }
  
  byte = parseInt(byte);
  
  // Handle zero case
  if (!byte || byte === 0) return '0 B';
  
  // Define units
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const k = 1024;
  
  // Calculate which unit to use
  const i = Math.floor(Math.log(byte) / Math.log(k));
  const value = byte / Math.pow(k, i);
  
  // Format with 2 decimal places
  return `${value.toFixed(2)} ${units[i]}`;
}

/**
 * Calculates CPU efficiency percentage
 */
export function calculateCpuEfficiency(systemCpuEfficiency, numCpus) {
  return (systemCpuEfficiency / (numCpus * 100)) * 100;
}

/**
 * Calculates memory usage percentage
 */
export function calculateMemoryUsage(rssBytes, bookedBytes) {
  return (rssBytes / bookedBytes) * 100; // / 1000000
}

/**
 * Clamp a percentage between 0 and 100
 */
export function clampPercent(value) {
  if (!isFinite(value)) return 0;
  if (value < 0) return 0;
  if (value > 100) return 100;
  return value;
}

/**
 * Compute derived percentages for a single record using cpu_pct_sum and rss/booked
 */
export function derivePercentsFromRecord(record) {
  const numCpus = Array.isArray(record.allowed_cpus) ? record.allowed_cpus.length : 0;
  const cpuEffPctRaw = numCpus > 0 ? (record.cpu_pct_sum / (numCpus * 100)) * 100 : 0;
  const memPctRaw = record.booked_mem_bytes > 0 ? (record.rss_bytes_sum / record.booked_mem_bytes) * 100 : 0;
  return {
    cpu_eff_pct: clampPercent(cpuEffPctRaw),
    mem_pct: clampPercent(memPctRaw),
  };
}

/**
 * Map a dataset to include derived percentages (without changing order)
 */
export function withDerivedPercents(data) {
  if (!Array.isArray(data)) return [];
  return data.map((d) => ({ ...d, ...derivePercentsFromRecord(d) }));
}

/**
 * Compute overall averages for derived percentages over the dataset
 */
export function computeAverages(data) {
  if (!Array.isArray(data) || data.length === 0) {
    return { avgCpuEffPct: 0, avgMemPct: 0 };
  }
  const sum = data.reduce(
    (acc, d) => {
      const { cpu_eff_pct, mem_pct } = derivePercentsFromRecord(d);
      acc.cpu += cpu_eff_pct;
      acc.mem += mem_pct;
      return acc;
    },
    { cpu: 0, mem: 0 }
  );
  return {
    avgCpuEffPct: sum.cpu / data.length,
    avgMemPct: sum.mem / data.length,
  };
}

/**
 * Processes time series data for visualization
 */
export function processTimeSeriesData(data) {
  if (!data || !Array.isArray(data)) return [];

  // Keep order as provided (assumed already time-ordered from upload)
  return [...data];
}

/**
 * Gets color class based on efficiency value
 */
export function getEfficiencyColorClass(value, type = 'text') {
  const prefix = type === 'text' ? 'text' : 'bg';
  if (value >= 70) return `${prefix}-green-600 dark:${prefix}-green-500`;
  if (value >= 30) return `${prefix}-yellow-500 dark:${prefix}-yellow-400`;
  return `${prefix}-red-500 dark:${prefix}-red-400`;
}

/**
 * Formats walltime for display
 */
export function formatWalltime(seconds) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
