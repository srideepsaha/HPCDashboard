import React from 'react';
import {
  postJobsBulkArray,
  fetchJobsOverview,
  fetchDashboardKpis,
  fetchCpuEfficiencySeries,
  fetchMemoryUtilizationSeries,
  fetchUserNotifications,
  API_BASE,
  openJobsOverviewStream,
  markNotificationsRead,
} from './api';
import SubmitJobModal from './SubmitJobModal';
import { useTheme } from './hooks/useTheme';
import { useClerk, useAuth, useUser } from '@clerk/clerk-react';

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

  // weekday labels
  const labels = data.map((d) => {
    try {
      return new Date(d.date).toLocaleDateString(undefined, { weekday: 'short' });
    } catch {
      return '';
    }
  });

  const rawValues = data.map((d) => {
    if (!d) return null;
    const n = Number(d[valueKey]);
    if (!Number.isFinite(n)) return null;

    // Treat 0 as “no data”, not as a real 0% sample
    if (n === 0) return null;

    return n;
  });

  const hasRealData = rawValues.some((v) => Number.isFinite(v));

  // line goes to real value or 0 if missing
  const lineValues = rawValues.map((v) => (Number.isFinite(v) ? v : 0));

  const stepX = data.length > 1 ? innerW / (data.length - 1) : innerW;
  const x = (i) => margin.left + i * stepX;
  const y = (v) => margin.top + (innerH - (v / max) * innerH);

  const polylinePoints = hasRealData
    ? lineValues.map((v, i) => `${x(i)},${y(v)}`).join(' ')
    : '';

  const formatValue =
    typeof valueFormatter === 'function'
      ? valueFormatter
      : (v) => `${Number(v).toFixed(1)}%`;

  return (
    <div className="relative w-full h-40">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-40">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="0">
            {gradientStops.map(({ offset, color }) => (
              <stop key={offset} offset={offset} stopColor={color} />
            ))}
          </linearGradient>
        </defs>

        {/* grid + axes */}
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
            <text
              x={margin.left - 8}
              y={y(t)}
              textAnchor="end"
              dominantBaseline="middle"
              className="fill-current text-[10px] opacity-70"
            >
              {t}
            </text>
          </g>
        ))}

        <line
          x1={margin.left}
          y1={height - margin.bottom}
          x2={width - margin.right}
          y2={height - margin.bottom}
          stroke="currentColor"
          className="opacity-40"
        />
        <line
          x1={margin.left}
          y1={margin.top}
          x2={margin.left}
          y2={height - margin.bottom}
          stroke="currentColor"
          className="opacity-40"
        />

        {/* X labels */}
        {labels.map((d, i) => (
          <text
            key={`${d}-${i}`}
            x={x(i)}
            y={height - margin.bottom + 16}
            textAnchor="middle"
            className="fill-current text-[10px] opacity-80"
          >
            {d}
          </text>
        ))}

        {/* line: real values + zeros */}
        {hasRealData && (
          <polyline
            fill="none"
            stroke={`url(#${gradientId})`}
            strokeWidth="2.5"
            points={polylinePoints}
          />
        )}

        {/* dots: blue + label for real samples, tiny gray dot at 0 for "no data" */}
        {hasRealData &&
          data.map((_, i) => {
            const v = rawValues[i];
            const hasSample = Number.isFinite(v);

            if (hasSample) {
              return (
                <g key={i}>
                  <circle cx={x(i)} cy={y(v)} r={2.5} fill={dotColor} />
                  <text
                    x={x(i)}
                    y={y(v) - 8}
                    textAnchor="middle"
                    className="fill-current text-[10px] opacity-80"
                  >
                    {formatValue(v)}
                  </text>
                </g>
              );
            }

            // no data that day -> just a small gray dot on the baseline, no "0.0%" label
            return (
              <circle
                key={i}
                cx={x(i)}
                cy={y(0)}
                r={2}
                className="fill-gray-300 dark:fill-gray-600"
              />
            );
          })}

        {/* title */}
        <text
          x={width / 2}
          y={12}
          textAnchor="middle"
          className="fill-current text-[11px] opacity-80"
        >
          {chartTitle}
        </text>
      </svg>

      {!hasRealData && !loading && (
        <div className="absolute inset-0 flex items-center justify-center text-[11px] text-gray-500 dark:text-gray-400">
          {emptyMessage}
        </div>
      )}
      {loading && (
        <div className="absolute right-2 top-2 text-[11px] text-gray-400 dark:text-gray-500">
          Loading…
        </div>
      )}
    </div>
  );
}


function ProgressBar({ value, color = 'bg-blue-600' }) {
  const numeric = Number(value);
  const widthPercent = Number.isFinite(numeric) ? Math.max(0, Math.min(100, numeric)) : 0;
  const effectiveColor = Number.isFinite(numeric) ? color : 'bg-gray-300 dark:bg-gray-600';
  return (
    <div className="w-full h-2 bg-gray-200 rounded-full dark:bg-gray-700">
      <div className={`h-2 ${effectiveColor} rounded-full`} style={{ width: `${widthPercent}%` }} />
    </div>
  );
}

export default function DashboardHome() {
  const { getToken } = useAuth();
  const { user } = useUser();
  const [showNotifications, setShowNotifications] = React.useState(false);
  const [isAdmin, setIsAdmin] = React.useState(false);

  const firstName = user?.firstName || '';
  const lastName = user?.lastName || '';
  const displayName =
    (firstName || lastName)
      ? `${firstName} ${lastName}`.trim()
      : (user?.username ||
        user?.primaryEmailAddress?.emailAddress ||
        user?.id);

  const initials = (firstName || lastName)
    ? `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase()
    : (displayName?.slice(0, 2) || 'U');

  const lastLoginText = (() => {
    try {
      const d = user?.lastSignInAt ? new Date(user.lastSignInAt) : null;
      return d ? d.toLocaleString() : '—';
    } catch {
      return '—';
    }
  })();

  // Ask backend if current user is admin (source of truth)
  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const token = await getToken({ template: 'Authentication', skipCache: true });
        const res = await fetch(`${API_BASE}/whoami`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error('whoami failed');
        const data = await res.json();
        if (!cancelled) setIsAdmin(Boolean(data?.is_admin));
      } catch {
        if (!cancelled) setIsAdmin(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [getToken]);

  const [isPosting, setIsPosting] = React.useState(false);
  const [showSubmitModal, setShowSubmitModal] = React.useState(false);
  const { theme, toggleTheme } = useTheme();
  const { signOut } = useClerk();
  const [kpiData, setKpiData] = React.useState({
    totalJobs: null,
    activeJobs: null,
    avgCpuEfficiency: null,
    avgMemoryUtilized: null,
  });
  const [kpiLoading, setKpiLoading] = React.useState(true);
  const [kpiError, setKpiError] = React.useState(null);

  const loadKpis = React.useCallback(async () => {
    setKpiLoading(true);
    setKpiError(null);
    try {
      const data = await fetchDashboardKpis();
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
      // NEW: if backend says we have terminal jobs, enable charts now
      if (Number(data?.total_jobs) > 0) {
        setChartsEnabled(true);
      }
    } catch (err) {
      setKpiError(err?.message || 'Failed to load dashboard metrics');
    } finally {
      setKpiLoading(false);
    }
  }, []);

  const [cpuSeries, setCpuSeries] = React.useState({ points: [], start: null, end: null });
  const [cpuLoading, setCpuLoading] = React.useState(true);
  const [cpuError, setCpuError] = React.useState(null);
  const [memorySeries, setMemorySeries] = React.useState({ points: [], start: null, end: null });
  const [memoryLoading, setMemoryLoading] = React.useState(true);
  const [memoryError, setMemoryError] = React.useState(null);
  const [recentJobs, setRecentJobs] = React.useState([]);
  const [recentLoading, setRecentLoading] = React.useState(true);
  const [recentError, setRecentError] = React.useState(null);
  const [notifications, setNotifications] = React.useState([]);
  const [notificationsLoading, setNotificationsLoading] = React.useState(false);
  const [notificationsError, setNotificationsError] = React.useState(null);
  const [badgeCount, setBadgeCount] = React.useState(0);
  const [jobFilters, setJobFilters] = React.useState({
    jobId: '',
    name: '',
    queueProject: '',
  });
  const filtersActive = React.useMemo(() => {
    return Object.values(jobFilters).some((value) => value.trim() !== '');
  }, [jobFilters]);
  const filteredRecentJobs = React.useMemo(() => {
    const jobIdFilter = jobFilters.jobId.trim().toLowerCase();
    const nameFilter = jobFilters.name.trim().toLowerCase();
    const queueFilter = jobFilters.queueProject.trim().toLowerCase();

    if (!jobIdFilter && !nameFilter && !queueFilter) {
      return recentJobs;
    }

    return recentJobs.filter((job) => {
      const idValue = (job.id ?? '').toString().toLowerCase();
      const nameValue = (job.name ?? '').toString().toLowerCase();
      const queueValue = (job.queueProject ?? '').toString().toLowerCase();

      if (jobIdFilter && !idValue.includes(jobIdFilter)) return false;
      if (nameFilter && !nameValue.includes(nameFilter)) return false;
      if (queueFilter && !queueValue.includes(queueFilter)) return false;
      return true;
    });
  }, [recentJobs, jobFilters]);
  const clearJobFilters = React.useCallback(() => {
    setJobFilters({ jobId: '', name: '', queueProject: '' });
  }, []);

  // Live job store so SSE patches can merge into the same rows the table renders
  const jobsByIdRef = React.useRef(new Map());

  const overviewCloseRef = React.useRef(null);   // expose a safe closer
  const isConnectedRef = React.useRef(false);    // truthy across BFCache

  const prevRowsJsonRef = React.useRef('[]');

  // --- Live KPI helpers/refs ---

  const statusBucket = (s) => {
    const v = String(s || '').toLowerCase();
    if (v.includes('active') || v.includes('running')) return 'active';
    if (v.includes('queued') || v.includes('pending')) return 'queued';
    if (v.includes('incomplete') || v.includes('fail') || v.includes('error')) return 'failed'; // treat as terminal-failed bucket
    if (v.includes('complete') || v.includes('success')) return 'completed';
    if (v.includes('deleted') || v.includes('cancel')) return 'closed';
    return 'unknown';
  };

  const isTerminal = (b) => b === 'completed' || b === 'failed' || b === 'closed';

  // ADD: infer active/completed/failed when job_status isn't on the card yet
  const inferBucketFromCard = React.useCallback(function inferBucketFromCard(card) {
    const s = statusBucket(card?.status || card?.job_status);
    if (s !== 'unknown') return s;

    // Treat frames that look like a running job as active
    if (card?.event === 'job_start') return 'active';
    if (card?.cpu_pct_sum != null) return 'active';
    if (Array.isArray(card?.allowed_cpus) && card.allowed_cpus.length > 0) return 'active';

    // Terminal if explicit exit_status present
    if (card?.exit_status != null) {
      return Number(card.exit_status) === 0 ? 'completed' : 'failed';
    }
    return 'unknown';
  }, []);

  // Last seen bucket for each job id
  const lastBucketByIdRef = React.useRef(new Map());
  // Whether we saw a job in active state during this session
  const sawActiveRef = React.useRef(new Set());
  // Whether we have already counted this job into Total jobs
  const countedIntoTotalRef = React.useRef(new Set());

  // --- Soft chart refresh (no spinner/flicker) ---
  const softRefreshCharts = React.useCallback(async () => {
    try {
      const [cpu, mem] = await Promise.all([
        fetchCpuEfficiencySeries(),
        fetchMemoryUtilizationSeries(),
      ]);

      setCpuSeries((prev) => {
        const next = {
          points: Array.isArray(cpu?.points) ? cpu.points : [],
          start: cpu?.start ?? null,
          end: cpu?.end ?? null,
        };
        return JSON.stringify(prev) === JSON.stringify(next) ? prev : next;
      });

      setMemorySeries((prev) => {
        const next = {
          points: Array.isArray(mem?.points) ? mem.points : [],
          start: mem?.start ?? null,
          end: mem?.end ?? null,
        };
        return JSON.stringify(prev) === JSON.stringify(next) ? prev : next;
      });
    } catch {
      // keep prior chart data on error
    }
  }, []);

  const deriveRowsFromMap = React.useCallback(() => {
    // newest first by our synthetic _updated_at, then by job id desc
    const arr = Array.from(jobsByIdRef.current.values());
    arr.sort((a, b) => {
      const ta = a._updated_at || 0;
      const tb = b._updated_at || 0;
      if (tb !== ta) return tb - ta;
      return String(b.id || '').localeCompare(String(a.id || ''));
    });
    return arr.slice(0, 4); // show the last 4, like before
  }, []);

  const normalizeOverviewJob = React.useCallback((item) => {
    if (!item || typeof item !== 'object') return null;

    const jobId = item.job_id || item.jobid || null;
    const queueProject = [item.queue, item.project].filter(Boolean).join(' / ') || '—';

    // Only decide completed/failed when exit_status is actually present
    let derivedStatus;
    if (item.exit_status !== undefined && item.exit_status !== null && String(item.exit_status) !== '') {
      const exit = Number(item.exit_status);
      if (Number.isFinite(exit)) {
        derivedStatus = (exit === 0) ? 'completed' : 'failed';
      } else {
        derivedStatus = 'failed';
      }
    }

    // CPU %
    let cpuRaw =
      item.avg_cpu_efficiency ??
      item.cpu_efficiency_pct ??
      item.cpu_efficiency ??
      item.avg_cpu_pct ??
      item.cpu_pct ??
      null;

    if (cpuRaw == null) {
      const cpuSum = Number(item.cpu_pct_sum);
      const nAllowed = Array.isArray(item.allowed_cpus) ? item.allowed_cpus.length : null;
      if (Number.isFinite(cpuSum) && nAllowed && nAllowed > 0) {
        cpuRaw = cpuSum / nAllowed;
      }
    }

    // Memory %
    let memRaw =
      item.avg_mem_utilized ??
      item.mem_utilized_pct ??
      item.mem_utilized ??
      item.mem_pct ??
      null;

    if (memRaw == null) {
      const bookedBytes =
        Number(item.booked_mem_byte) ||
        Number(item.booked_mem_bytes) ||
        (Number(item.booked_mem_gbyte_display) * 1024 * 1024 * 1024) ||
        (Number(item.booked_mem_gbyte) * 1024 * 1024 * 1024) ||
        null;
      const rssBytes = Number(item.rss_bytes_sum);
      if (Number.isFinite(bookedBytes) && bookedBytes > 0 && Number.isFinite(rssBytes)) {
        memRaw = rssBytes / bookedBytes; // ratio 0..1
      }
    }

    const asPercent = (val) => {
      if (val === null || val === undefined) return null;
      const num = Number(val);
      if (!Number.isFinite(num)) return null;
      const pct = (num > 0 && num <= 1) ? num * 100 : num;
      const clamped = Math.max(0, Math.min(100, pct));
      return Number(clamped.toFixed(1));
    };

    return {
      id: jobId,
      user_id: item.user_id || '—',
      name: item.job_name || jobId || '—',
      queueProject,
      cpu: asPercent(cpuRaw),
      mem: asPercent(memRaw),
      wall: item.booked_walltime_display || item.booked_walltime || '—',
      // if we didn't have exit_status yet, fall back to backend status (often "active"/"queued")
      status: derivedStatus ?? (item.job_status != null ? String(item.job_status) : undefined),
    };
  }, []);


  const applyOverviewCard = React.useCallback((card) => {
    const normalized = normalizeOverviewJob(card);
    if (!normalized || !normalized.id) return;

    const prev = jobsByIdRef.current.get(normalized.id) || {};
    // Only overwrite keys that are present (undefined fields don’t blow away existing data)
    const merged = {
      ...prev, ...Object.fromEntries(
        Object.entries(normalized).filter(([, v]) => v !== undefined)
      )
    };
    merged._updated_at = Date.now(); // for sorting newest-first

    jobsByIdRef.current.set(normalized.id, merged);
  }, [normalizeOverviewJob]);


  const refreshRecentJobs = React.useCallback(
    async ({ signal, suppressLoading = false } = {}) => {
      const isAborted = () => Boolean(signal?.aborted);
      if (isAborted()) return 0;

      if (!suppressLoading) setRecentLoading(true);
      setRecentError(null);
      try {
        const json = await fetchJobsOverview({ page_size: 4, sort_dir: 'desc' });
        if (isAborted()) return 0;
        const items = Array.isArray(json?.items) ? json.items : [];

        // Seed the map so the table renders immediately
        for (const it of items) {
          applyOverviewCard(it);
        }
        const rows = deriveRowsFromMap();
        if (!isAborted()) setRecentJobs(rows);
        return rows.length;
      } catch (err) {
        if (!isAborted() && !suppressLoading) setRecentError(err?.message || 'Failed to load recent jobs');
        throw err;
      } finally {
        if (!isAborted() && !suppressLoading) setRecentLoading(false);
      }
    },
    [applyOverviewCard, deriveRowsFromMap],
  );

  const refreshNotifications = React.useCallback(
    async ({ preserveBadge = false } = {}) => {
      setNotificationsLoading(true);
      setNotificationsError(null);
      try {
        const data = await fetchUserNotifications({ limit: 20 });
        const items = Array.isArray(data?.items) ? data.items : [];
        setNotifications(items);

        if (!preserveBadge) {
          const unread = items.filter((n) => n && n.read === false).length;
          setBadgeCount(unread);
        }
      } catch (err) {
        setNotificationsError(err?.message || 'Failed to load notifications');
      } finally {
        setNotificationsLoading(false);
      }
    },
    [],
  );

  const handleBellClick = () => {
    const opening = !showNotifications;
    setShowNotifications(opening);

    if (opening && badgeCount > 0) {
      // optimistic UI: clear badge right away
      setBadgeCount(0);

      // tell backend they're read, then refresh list (badge preserved = 0)
      markNotificationsRead()
        .then(() => {
          // pull latest from backend; keep badge as-is
          refreshNotifications({ preserveBadge: true }).catch(() => { });
        })
        .catch(() => {
          // if you want, restore badge on error:
          // setBadgeCount((prev) => Math.max(prev, 1));
        });
    }
  };

  const handleJobSubmitSuccess = (result) => {
    console.log('Job submitted successfully:', result);
    if (result.job_id) {
      window.location.href = `/job/${result.job_id}`;
    }
  };

  const [chartsEnabled, setChartsEnabled] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    loadKpis();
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

    if (chartsEnabled) {
      loadCpu();
      loadMemory();
    }

    return () => {
      cancelled = true;
    };
  }, [loadKpis, chartsEnabled]);

  React.useEffect(() => {
    const controller = new AbortController();
    refreshRecentJobs({ signal: controller.signal }).catch(() => { });
    return () => controller.abort();
  }, [refreshRecentJobs]);

  // Live updates for "Recent jobs" via /jobs/stream
  React.useEffect(() => {
    let closed = false;
    let reconnectTimer = null;
    let handle = null;

    const setRowsIfChanged = () => {
      const rows = deriveRowsFromMap();
      const nextJson = JSON.stringify(rows);
      if (nextJson !== prevRowsJsonRef.current) {
        prevRowsJsonRef.current = nextJson;
        setRecentJobs(rows);
      }
    };

    const cleanupHandle = () => {
      try { handle?.close?.(); } catch { }
      handle = null;
      isConnectedRef.current = false;
    };

    const scheduleReconnect = (delay = 800) => {
      if (closed) return;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      reconnectTimer = setTimeout(() => {
        if (!closed) connect();
      }, delay);
    };

    // inside React.useEffect(() => { ... }, [applyOverviewCard, deriveRowsFromMap, refreshRecentJobs, loadKpis, softRefreshCharts])
    const connect = () => {
      cleanupHandle();
      handle = openJobsOverviewStream({
        onOpen: async () => {
          isConnectedRef.current = true;

          // reset local transition bookkeeping to avoid double counts after a reconnect / bfcache return
          lastBucketByIdRef.current.clear();
          sawActiveRef.current.clear();
          countedIntoTotalRef.current.clear();

          // snap back to server truth for list & KPIs
          await Promise.all([
            refreshRecentJobs({ suppressLoading: true }).catch(() => { }),
            loadKpis().catch(() => { }),
          ]);

          // Seed baseline from the current table snapshot
          for (const r of jobsByIdRef.current.values()) {
            const b = statusBucket(r.status);
            lastBucketByIdRef.current.set(r.id, b);
            if (b === 'active') sawActiveRef.current.add(r.id);
          }

          // If any job is already terminal when we connect, enable charts now.
          if ([...jobsByIdRef.current.values()].some(r => isTerminal(statusBucket(r.status)))) {
            setChartsEnabled(true);
          }

        },

        onMessage: (msg) => {
          const card = (msg && msg.data) ? msg.data : msg;
          applyOverviewCard(card);
          if (!closed) setRowsIfChanged();

          // Live notifications backed by DB
          const evType = card?.event;
          if (evType === 'job_start' || evType === 'job_end') {
            // optimistically bump badge
            setBadgeCount((prev) => prev + 1);

            // refresh list from backend, but don't override the badge we just set
            refreshNotifications({ preserveBadge: true }).catch(() => { });

            // OPTIONAL: browser Notification API (you already had this)
            if (typeof window !== 'undefined' && 'Notification' in window) {
              const jobId = card?.job_id || card?.jobid;
              const message =
                evType === 'job_start'
                  ? `Job ${jobId} has started and is now running.`
                  : (Number(card?.exit_status) === 0
                    ? `Job ${jobId} completed successfully.`
                    : `Job ${jobId} finished with errors.`);
              try {
                if (Notification.permission === 'granted') {
                  new Notification('HPC job update', { body: message });
                }
              } catch {
                // ignore
              }
            }
          }

          try {
            const id = String(card?.job_id || card?.jobid || '');
            if (!id) return;

            // Use smarter inference for frames that don't include job_status
            const newB = inferBucketFromCard(card);
            const prevB = lastBucketByIdRef.current.get(id);

            // Establish baseline for unseen job ids (first sighting)
            if (prevB === undefined) {
              lastBucketByIdRef.current.set(id, newB);

              // If the very first frame we ever see for this job is ACTIVE,
              // bump activeJobs immediately so the KPI reflects reality even if /jobs or /kpis lag.
              if (newB === 'active' && !sawActiveRef.current.has(id)) {
                sawActiveRef.current.add(id);
                setKpiData(prev => ({
                  ...prev,
                  activeJobs: Number(prev.activeJobs || 0) + 1,
                }));
              }

              // Cold-start edge case: first frame is already terminal
              if (isTerminal(newB) && !countedIntoTotalRef.current.has(id)) {
                countedIntoTotalRef.current.add(id);

                // If we had seen this job active, decrement the local active count
                if (sawActiveRef.current.has(id)) {
                  setKpiData(prev => ({
                    ...prev,
                    activeJobs: Math.max(0, Number(prev.activeJobs || 0) - 1),
                  }));
                }

                // Turn charts on and refresh from backend truth (terminal-only totals)
                setChartsEnabled(true);
                loadKpis().catch(() => { });
                softRefreshCharts();
              }

              return;
            }

            const nowTerminal = isTerminal(newB);
            const wasActive = prevB === 'active';

            // Increment on first sighting of active (prevB may be undefined)
            if (newB === 'active' && prevB !== 'active') {
              sawActiveRef.current.add(id);
              setKpiData((prev) => ({
                ...prev,
                activeJobs: Number(prev.activeJobs || 0) + 1,
              }));
            }

            // Decrement when leaving active into a non-terminal state
            if (prevB !== undefined && wasActive && newB !== 'active' && !nowTerminal) {
              setKpiData((prev) => ({
                ...prev,
                activeJobs: Math.max(0, Number(prev.activeJobs || 0) - 1),
              }));
            }

            // Handle terminal transitions
            if (prevB !== undefined && nowTerminal && prevB !== newB) {
              if (!countedIntoTotalRef.current.has(id)) {
                countedIntoTotalRef.current.add(id);
              }

              if (wasActive || sawActiveRef.current.has(id)) {
                setKpiData(prev => ({
                  ...prev,
                  activeJobs: Math.max(0, Number(prev.activeJobs || 0) - 1),
                }));
              }

              // Enable charts (if not already) and refresh KPIs/charts from backend
              setChartsEnabled(true);
              loadKpis().catch(() => { });
              softRefreshCharts();
            }

            if (prevB !== newB) {
              lastBucketByIdRef.current.set(id, newB);
            }

          } catch {
            /* ignore per-event issues */
          }
        },

        onError: (err) => {
          console.warn('overview SSE error:', err?.message || err);
          isConnectedRef.current = false;
          scheduleReconnect(1200);
        },
      });
    };

    // expose a safe closer used before navigation
    overviewCloseRef.current = () => {
      cleanupHandle();
      // make absolutely sure the next time we see the page we reconnect
      isConnectedRef.current = false;
    };

    // initial connect
    connect();

    // Reconnect when tab becomes active / page returns from BFCache
    const onFocus = () => {
      if (document.visibilityState === 'visible' && !isConnectedRef.current) connect();
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible' && !isConnectedRef.current) connect();
      // optionally pause when hidden
      if (document.visibilityState === 'hidden') cleanupHandle();
    };
    const onPageShow = (e) => {
      // BFCache restore fires pageshow with persisted=true
      if (e.persisted && !isConnectedRef.current) connect();
    };
    const onPageHide = () => {
      // going away (BFCache candidate) — close cleanly
      cleanupHandle();
    };

    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pageshow', onPageShow);
    window.addEventListener('pagehide', onPageHide);

    return () => {
      closed = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pageshow', onPageShow);
      window.removeEventListener('pagehide', onPageHide);
      cleanupHandle();
    };
  }, [applyOverviewCard, deriveRowsFromMap, refreshRecentJobs, loadKpis, softRefreshCharts, inferBucketFromCard, refreshNotifications]);



  React.useEffect(() => {
    refreshNotifications().catch(() => { });
  }, [refreshNotifications]);

  React.useEffect(() => {
    if (showNotifications) {
      refreshNotifications({ preserveBadge: true }).catch(() => { });
    }
  }, [showNotifications, refreshNotifications]);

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
      const count = await refreshRecentJobs();
      alert(`Fetched ${count} job(s).`);
    } catch (e) {
      console.error(e);
      alert('Failed to refresh /api/jobs');
    }
  };

  const handleLogout = async () => {
    try {
      await signOut();
    } finally {
      window.location.href = '/signin';
    }
  };

  function efficiencyColors(value) {
    if (!Number.isFinite(value)) {
      return { bar: 'bg-gray-300 dark:bg-gray-600', text: 'text-gray-500 dark:text-gray-400' };
    }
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

  const notificationBadge = badgeCount > 99 ? '99+' : String(badgeCount);

  const formatNotificationTime = (iso) => {
    if (!iso) return '—';
    try {
      return new Date(iso).toLocaleString();
    } catch (e) {
      return '—';
    }
  };

  const notificationAccent = (status) => {
    const value = (status || '').toLowerCase();
    if (value.includes('incomplete') || value.includes('fail') || value.includes('error')) return 'bg-red-500';
    if (value.includes('complete') || value.includes('success')) return 'bg-green-500';
    if (value.includes('active') || value.includes('running')) return 'bg-blue-500';
    if (value.includes('queue')) return 'bg-yellow-500';
    return 'bg-purple-500';
  };
  const tableColSpan = isAdmin ? 8 : 7;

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

            <button
              onClick={handleLogout}
              className="inline-flex items-center px-3 py-1.5 rounded-md bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600"
            >
              Logout
            </button>

            {/* Notifications Bell */}
            <div className="relative">
              <button
                onClick={handleBellClick}
                className="relative inline-flex items-center px-3 py-1.5 rounded-md bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 transition-colors"
                title="Notifications"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
                {badgeCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[1.25rem] h-5 px-1 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                    {notificationBadge}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 z-50">
                  <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
                    <h3 className="text-sm font-semibold">Notifications</h3>
                    <button
                      onClick={() => refreshNotifications().catch(() => { })}
                      className="text-xs text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
                    >
                      Refresh
                    </button>
                  </div>
                  <div className="max-h-64 overflow-y-auto">
                    {notificationsLoading ? (
                      <div className="p-4 text-sm text-gray-500 dark:text-gray-400">Loading notifications…</div>
                    ) : notificationsError ? (
                      <div className="p-4 text-sm text-red-600 dark:text-red-400">{notificationsError}</div>
                    ) : notifications.length === 0 ? (
                      <div className="p-4 text-sm text-gray-500 dark:text-gray-400">You're all caught up.</div>
                    ) : (
                      notifications.map((notification) => {
                        const jobId = notification?.job_id;
                        const key = notification?.id || `${notification?.message}-${notification?.created_at}`;
                        const dotClass = notificationAccent(notification?.job_status);
                        const timestamp = formatNotificationTime(notification?.created_at);
                        const goToJob = () => {
                          if (jobId) {
                            window.location.href = `/job/${encodeURIComponent(jobId)}`;
                            setShowNotifications(false);
                          }
                        };
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={goToJob}
                            className="w-full text-left p-3 border-b border-gray-100 dark:border-gray-700/60 last:border-b-0 hover:bg-gray-50 dark:hover:bg-gray-700/40"
                          >
                            <div className="flex items-start gap-3">
                              <div className={`w-2 h-2 rounded-full mt-2 ${dotClass}`}></div>
                              <div className="flex-1">
                                <p className="text-sm text-gray-900 dark:text-gray-100">{notification?.message || 'Notification'}</p>
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{timestamp}</p>
                                {jobId && (
                                  <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">
                                    View job {jobId}
                                  </p>
                                )}
                              </div>
                            </div>
                          </button>
                        );
                      })
                    )}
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
              title={`${displayName} (Last login: ${lastLoginText})`}
            >
              {user?.imageUrl ? (
                <img
                  src={user.imageUrl}
                  alt={displayName}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    // fall back to initials if avatar fails
                    e.currentTarget.style.display = 'none';
                    e.currentTarget.nextElementSibling?.classList?.remove('hidden');
                  }}
                />
              ) : null}
              <div
                className={`w-full h-full bg-blue-600 text-white flex items-center justify-center text-sm font-medium ${user?.imageUrl ? 'hidden' : ''}`}
              >
                {initials}
              </div>
            </button>

          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Welcome */}
        <section className="flex items-center justify-between">
          <div>
            <h2 className="text-xl sm:text-2xl font-semibold">Welcome back, {displayName}</h2>
            <p className="text-sm text-gray-600 dark:text-gray-300">Last login: {lastLoginText}</p>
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
                loading={chartsEnabled ? cpuLoading : false}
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
                loading={chartsEnabled ? memoryLoading : false}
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
          <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="grid w-full gap-3 md:grid-cols-3">
              <input
                type="search"
                name="jobId"
                value={jobFilters.jobId}
                onChange={(event) => setJobFilters((prev) => ({ ...prev, jobId: event.target.value }))}
                placeholder="Search Job ID"
                className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-900 dark:text-gray-100"
              />
              <input
                type="search"
                name="jobName"
                value={jobFilters.name}
                onChange={(event) => setJobFilters((prev) => ({ ...prev, name: event.target.value }))}
                placeholder="Search name"
                className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-900 dark:text-gray-100"
              />
              <input
                type="search"
                name="queueProject"
                value={jobFilters.queueProject}
                onChange={(event) => setJobFilters((prev) => ({ ...prev, queueProject: event.target.value }))}
                placeholder="Search queue or project"
                className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-900 dark:text-gray-100"
              />
            </div>
            <button
              type="button"
              onClick={clearJobFilters}
              disabled={!filtersActive}
              className={`shrink-0 rounded-md border px-3 py-2 text-sm font-medium transition-colors ${filtersActive
                ? 'border-gray-300 bg-gray-100 text-gray-700 hover:bg-gray-200 dark:border-gray-700 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600'
                : 'cursor-not-allowed border-gray-200 bg-gray-100 text-gray-400 dark:border-gray-700/60 dark:bg-gray-800/60 dark:text-gray-500'
                }`}
            >
              Clear filters
            </button>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="text-left text-gray-600 dark:text-gray-300">
                <tr>
                  {isAdmin && <th className="py-2 pr-4">User ID</th>}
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
                {recentLoading ? (
                  <tr>
                    <td colSpan={tableColSpan} className="py-6 text-center ...">Loading recent jobs…</td>
                  </tr>
                ) : recentError ? (
                  <tr>
                    <td colSpan={tableColSpan} className="py-6 text-center ...">{recentError}</td>
                  </tr>
                ) : recentJobs.length === 0 ? (
                  <tr>
                    <td colSpan={tableColSpan} className="py-6 text-center ...">No jobs have been ingested yet.</td>
                  </tr>
                ) : filteredRecentJobs.length === 0 ? (
                  <tr>
                    <td colSpan={tableColSpan} className="py-6 text-center ...">No jobs match the current filters.</td>
                  </tr>
                ) : (
                  filteredRecentJobs.map((job, idx) => {
                    const hasId = Boolean(job.id);
                    const navigateToJob = () => {
                      if (!hasId) return;
                      try { overviewCloseRef.current?.(); } catch { }
                      window.location.href = `/job/${encodeURIComponent(job.id)}`;
                    };
                    const cpuColors = efficiencyColors(job.cpu);
                    const cpuLabel = Number.isFinite(job.cpu) ? `${job.cpu.toFixed(1)}%` : '—';
                    const memLabel = Number.isFinite(job.mem) ? `${job.mem.toFixed(1)}%` : '—';
                    const statusLabel = job.status || 'Unknown';
                    const statusLower = statusLabel.toLowerCase();
                    let statusClasses = 'bg-gray-200 text-gray-700 dark:bg-gray-700/60 dark:text-gray-200';

                    if (statusLower.includes('incomplete') || statusLower.includes('fail') || statusLower.includes('error')) {
                      statusClasses = 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-200';
                    } else if (statusLower.includes('active') || statusLower.includes('running')) {
                      statusClasses = 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-200';
                    } else if (statusLower.includes('queued')) {
                      statusClasses = 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-200';
                    } else if (statusLower.includes('complete') || statusLower.includes('success')) {
                      statusClasses = 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-200';
                    }
                    return (
                      <tr
                        key={job.id || job.name || idx}
                        className={`border-t border-gray-100 dark:border-gray-700/60 ${hasId ? 'hover:bg-gray-50 dark:hover:bg-gray-700/40 cursor-pointer' : ''}`}
                        role={hasId ? 'button' : undefined}
                        tabIndex={hasId ? 0 : -1}
                        onClick={hasId ? navigateToJob : undefined}
                        onKeyDown={hasId ? (e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            navigateToJob();
                          }
                        } : undefined}
                      >
                        {isAdmin && <td className="py-2 pr-4 font-mono">{job.user_id || '—'}</td>}
                        <td className="py-2 pr-4 font-mono">{job.id || '—'}</td>
                        <td className="py-2 pr-4">{job.name}</td>
                        <td className="py-2 pr-4">{job.queueProject}</td>
                        <td className="py-2 pr-4 min-w-[140px]">
                          <div className="flex items-center gap-2">
                            <ProgressBar value={job.cpu} color={cpuColors.bar} />
                            <span className={`w-12 text-right ${cpuColors.text}`}>{cpuLabel}</span>
                          </div>
                        </td>
                        <td className="py-2 pr-4 min-w-[120px]">
                          <div className="flex items-center gap-2">
                            <ProgressBar value={job.mem} color="bg-purple-600" />
                            <span className="w-12 text-right">{memLabel}</span>
                          </div>
                        </td>
                        <td className="py-2 pr-4">{job.wall}</td>
                        <td className="py-2 pr-4">
                          <span className={`inline-flex items-center px-2 py-0.5 text-xs rounded-full ${statusClasses}`}>
                            {statusLabel}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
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

      {/* Submit Job Modal */}
      <SubmitJobModal
        isOpen={showSubmitModal}
        onClose={() => setShowSubmitModal(false)}
        onSuccess={handleJobSubmitSuccess} // expects { job_id } or any object
      />
    </div>
  );
}
