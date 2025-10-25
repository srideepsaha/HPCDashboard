// src/api.js
// Simple API helper. With your nginx proxy, base = "/api".
const RAW_BASE = process.env.REACT_APP_API_BASE_URL || "/api";
// normalize once: remove trailing slashes
export const API_BASE = String(RAW_BASE).replace(/\/+$/, "");

/** Upload an NDJSON or JSON file (text/plain is best for NDJSON). */
export async function postJobsBulkFile(file) {
  const text = await file.text();
  const res = await fetch(`${API_BASE}/ingest/buffer/bulk`, {
    method: "POST",
    headers: { "Content-Type": "text/plain" }, // backend accepts text/plain / x-ndjson / json
    body: text,
  });
  if (!res.ok) throw new Error(`/ingest/buffer/bulk failed: ${res.status}`);
  return res.json(); // { inserted: N, to: "job_insert_buffer" }
}

/** Send an array of objects (JSON array) to the buffer (convenience for samples). */
export async function postJobsBulkArray(rows) {
  const res = await fetch(`${API_BASE}/ingest/buffer/bulk`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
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
  const res = await fetch(`${API_BASE}/ingest/buffer/record`, {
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
  const r = await fetch(`${API_BASE}/jobs/${encodeURIComponent(jobId)}`);
  if (!r.ok) throw new Error(`Job details failed: ${r.status}`);
  return r.json(); // { summary: {...} }
}

/** Fetch timeseries for charts. */
export async function fetchJobTimeseries(jobId) {
  const r = await fetch(`${API_BASE}/jobs/${encodeURIComponent(jobId)}/timeseries`);
  if (!r.ok) throw new Error(`Timeseries failed: ${r.status}`);
  return r.json(); // { job_id, series: { t, rss_bytes_sum, system_cpu_efficiency, system_percpu_pct, ... } }
}

/* ---------------- SSE helpers ---------------- */

/** Open overview SSE stream that emits "cards" when jobs appear/update. */
export function openJobsOverviewStream({ onOpen, onMessage, onError } = {}) {
  const url = `${API_BASE}/jobs/stream`;
  const es = new EventSource(url, { withCredentials: false });
  if (onOpen) es.onopen = onOpen;
  if (onError) es.onerror = onError;
  if (onMessage) {
    es.onmessage = (evt) => {
      try {
        const data = JSON.parse(evt.data);
        onMessage(data);
      } catch {
        // ignore bad frames
      }
    };
  }
  return es; // remember to .close() on unmount
}

/** Open per-job SSE stream that emits raw rows for a given job_id. */
export function openJobStream(jobId, { onOpen, onMessage, onError } = {}) {
  const url = `${API_BASE}/jobs/${encodeURIComponent(jobId)}/stream`;
  const es = new EventSource(url, { withCredentials: false });
  if (onOpen) es.onopen = onOpen;
  if (onError) es.onerror = onError;
  if (onMessage) {
    es.onmessage = (evt) => {
      try {
        const row = JSON.parse(evt.data);
        onMessage(row);
      } catch {
        // ignore bad frames
      }
    };
  }
  return es; // remember to .close() on unmount
}
