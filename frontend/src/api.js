// src/api.js
import { openSSE } from "./sse";

// Simple API helper. With your nginx proxy, base = "/api".
const RAW_BASE = process.env.REACT_APP_API_BASE_URL || "/api";
// normalize once: remove trailing slashes
export const API_BASE = String(RAW_BASE).replace(/\/+$/, "");

/* ---------------- Auth + fetch wrapper ---------------- */

function getClerk() {
  // ClerkProvider attaches a singleton on window once mounted
  return typeof window !== "undefined" ? window.Clerk : undefined;
}

async function authHeader(forceRefresh = false) {
  const clerk = getClerk();
  try {
    const token = await clerk?.session?.getToken({
      template: "Authentication",
      skipCache: forceRefresh, // <-- optionally force refresh
    });
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch (err) {
    console.warn("authHeader() failed:", err);
    return {};
  }
}

async function fetchWithAuth(url, options = {}) {
  // normal request with cached token
  let hdr = await authHeader();
  let res = await fetch(url, { ...options, headers: { ...(options.headers || {}), ...hdr } });

  // if token expired (403), try once more with a fresh token
  if (res.status === 403) {
    console.warn(`[fetchWithAuth] 403 on ${url} — retrying with fresh token...`);
    hdr = await authHeader(true); // force refresh
    res = await fetch(url, { ...options, headers: { ...(options.headers || {}), ...hdr } });
  }

  return res;
}

/* ---------------- SSE via fetch (so we can send Bearer) ---------------- */

/** Open overview SSE stream that emits "cards" when jobs appear/update. */
export function openJobsOverviewStream({ onOpen, onMessage, onError } = {}) {
  const url = `${API_BASE}/jobs/stream`;
  return openSSE(url, { onOpen, onMessage, onError, heartbeatTimeoutMs: 300000});
}

/** Open per-job SSE stream that emits raw rows for a given job_id. */
export function openJobStream(jobId, { onOpen, onMessage, onError } = {}) {
  const url = `${API_BASE}/jobs/${encodeURIComponent(jobId)}/stream`;
  return openSSE(url, { onOpen, onMessage, onError, heartbeatTimeoutMs: 0 });
}

/* ---------------- JSON upload/ingest helpers ---------------- */

/** Upload an NDJSON or JSON file (text/plain is best for NDJSON). */
export async function postJobsBulkFile(file) {
  const text = await file.text();
  const res = await fetchWithAuth(`${API_BASE}/ingest/buffer/bulk`, {
    method: "POST",
    headers: { "Content-Type": "text/plain" }, // backend accepts text/plain / x-ndjson / json
    body: text,
  });
  if (!res.ok) throw new Error(`/ingest/buffer/bulk failed: ${res.status}`);
  return res.json(); // { inserted: N, to: "job_insert_buffer" }
}

/** Send an array of objects (JSON array) to the buffer (convenience for samples). */
export async function postJobsBulkArray(rows, ingestToken) {
  const headers = { "Content-Type": "application/json" };
  if (ingestToken) {
    headers["X-Ingest-Token"] = ingestToken;
  }
  const res = await fetchWithAuth(`${API_BASE}/ingest/buffer/bulk`, {
    method: "POST",
    headers,
    body: JSON.stringify(rows),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Bulk insert failed: ${res.status} ${text}`);
  }
  return res.json(); // { inserted: N, to: "job_insert_buffer" }
}

/** Post a single JSON object (used by the manual form: job_start). */
export async function submitJobStart(payload) {
  const res = await fetchWithAuth(`${API_BASE}/ingest/buffer/record`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Job submission failed: ${res.status} ${text}`);
  }
  return res.json(); // { inserted: 1, mode: "single" }
}

/** Fetch job details (summary) from the view-backed endpoint. */
export async function fetchJob(jobId) {
  const r = await fetchWithAuth(`${API_BASE}/jobs/${encodeURIComponent(jobId)}`);
  if (!r.ok) throw new Error(`Job details failed: ${r.status}`);
  return r.json(); // { summary: {...} }
}

/** Fetch timeseries for charts. */
export async function fetchJobTimeseries(jobId) {
  const r = await fetchWithAuth(`${API_BASE}/jobs/${encodeURIComponent(jobId)}/timeseries`);
  if (r.status === 404) {
    // No samples yet — show a friendly note and return empty series so UI can render immediately
    // (UI stays unchanged; charts just have empty data until SSE rows arrive)
    console.info(`Job ${jobId}: metrics not available yet — job starting soon…`);
    return {
      job_id: jobId,
      note: "job starting soon…",
      series: {
        t: [],
        rss_bytes_sum: [],
        n_procs: [],
        allowed_cpus: [],
        system_cpu_efficiency: [],
        system_percpu_pct: [],
      },
    };
  }
  if (!r.ok) throw new Error(`Timeseries failed: ${r.status}`);
  return r.json(); // { job_id, series: { t, rss_bytes_sum, system_cpu_efficiency, system_percpu_pct, ... } }
}

/* ---------------- Convenience: overview (with auth) ---------------- */

/** Fetch paginated jobs overview (filters optional). */
export async function fetchJobsOverview({
  project,
  queue,
  status,
  page = 1,
  page_size = 20,
  sort_by = "job_id",
  sort_dir = "desc",
} = {}) {
  const qs = new URLSearchParams();
  if (project) qs.set("project", project);
  if (queue) qs.set("queue", queue);
  if (status) qs.set("status", status);
  if (page) qs.set("page", String(page));
  if (page_size) qs.set("page_size", String(page_size));
  if (sort_by) qs.set("sort_by", sort_by);
  if (sort_dir) qs.set("sort_dir", sort_dir);

  const res = await fetchWithAuth(`${API_BASE}/jobs?${qs.toString()}`);
  if (!res.ok) throw new Error(`/jobs failed: ${res.status}`);
  return res.json(); // { page, page_size, items, count }
}

export async function fetchDashboardKpis() {
  const res = await fetchWithAuth(`${API_BASE}/jobs/kpis`);
  if (!res.ok) throw new Error(`/jobs/kpis failed: ${res.status}`);
  return res.json();
}

export async function fetchCpuEfficiencySeries() {
  const res = await fetchWithAuth(`${API_BASE}/jobs/metrics/cpu-efficiency`);
  if (!res.ok) throw new Error(`/jobs/metrics/cpu-efficiency failed: ${res.status}`);
  return res.json();
}

export async function fetchMemoryUtilizationSeries() {
  const res = await fetchWithAuth(`${API_BASE}/jobs/metrics/memory-utilization`);
  if (!res.ok) throw new Error(`/jobs/metrics/memory-utilization failed: ${res.status}`);
  return res.json();
}

export async function fetchUserNotifications({ limit = 10 } = {}) {
  const qs = new URLSearchParams();
  if (limit) {
    qs.set("limit", String(Math.max(1, Math.min(limit, 50))));
  }
  const query = qs.toString();
  const url = `${API_BASE}/jobs/notifications${query ? `?${query}` : ''}`;
  const res = await fetchWithAuth(url);
  if (!res.ok) throw new Error(`/jobs/notifications failed: ${res.status}`);
  return res.json();
}

export async function markNotificationsRead() {
  const res = await fetchWithAuth(`${API_BASE}/jobs/notifications/mark-read`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    // no body needed; the backend infers the user from the token
  });

  if (!res.ok) {
    throw new Error(`/jobs/notifications/mark-read failed: ${res.status}`);
  }

  return res.json(); // e.g. { status: "ok" }
}
