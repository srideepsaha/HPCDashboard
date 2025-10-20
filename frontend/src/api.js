// Simple API helper. With your nginx proxy, base = "/api".
export const API_BASE = process.env.REACT_APP_API_BASE_URL || "/api";

export async function postTestBulk(rows) {
  const res = await fetch(`${API_BASE}/test/bulk`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(rows),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Bulk insert failed: ${res.status} ${text}`);
  }

  return res.json(); // { status: "bulk inserted", count: N }
}

export async function submitJob(jobData) {
  const res = await fetch(`${API_BASE}/jobs/submit`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(jobData),
  });
  
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Job submission failed: ${res.status} ${text}`);
  }
  
  return res.json();
}

export async function postTestBulkFile(file) {
  const text = await file.text();
  const res = await fetch("/api/test/bulk", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: text,
  });
  if (!res.ok) throw new Error(`test/bulk failed: ${res.status}`);
  return res.json();
}
