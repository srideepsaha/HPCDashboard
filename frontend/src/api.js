// src/api.js
// Simple API helper. With your nginx proxy, base = "/api".
export const API_BASE = process.env.REACT_APP_API_BASE_URL || "/api";

/** Upload an NDJSON or JSON file (text/plain is best for NDJSON). */
export async function postJobsBulkFile(file) {
  const text = await file.text();
  const res = await fetch(`${API_BASE}/ingest/buffer/bulk`, {
    method: "POST",
    headers: { "Content-Type": "text/plain" },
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
  return r.json(); // { job_id, series: { t, cpu_pct_sum, rss_bytes_sum, ... } }
}
