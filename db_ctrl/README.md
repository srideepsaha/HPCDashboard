# Backend API

## Base URL
Development: `http://localhost:5001/`

## Data Flow
Clients ingest NDJSON/JSON into the **`job_insert_buffer`** table. A DB trigger and views materialize normalized data for reading (e.g., `vw_job_overview`, `vw_job_detail`). Do not query the buffer directly.

## Authentication
- **Scheme**: HTTP Bearer (JWT), e.g., via Clerk.
- **Header**: `Authorization: Bearer <JWT>`
- **WhoAmI**: `/whoami` returns decoded claims and an `is_admin` flag derived from the token.

### Access Control
- **User**: sees only their own jobs (row-level scoping is enforced server-side).
- **Admin**: sees all jobs and may call privileged endpoints (e.g., delete).  

Tip: You can fetch a token in the frontend and paste it into Swagger’s Authorize dialog.

---

## Endpoints

### Health & Identity
- **GET `/health`** — returns `{ "ok": true }`.
- **GET `/whoami`** — returns `message`, `user_id`, `claims`, and `is_admin`. Auth required.

### Server-Sent Events (live updates)
- **GET `/jobs/{job_id}/stream`** — per-job live rows. Non-admins must own the job.
- **GET `/jobs/stream`** — overview “cards” for new/updated jobs scoped to the signed-in user (admins receive all). Overview events may include annotations such as `event`, `exit_status`, `exit_reason`, and `su_actual` when present.

### Ingestion
The **`/upload`** and **`/bulk`** endpoints share the same behavior: both accept NDJSON or a JSON array and write into `job_insert_buffer`.

Rules enforced by the backend:
- **Per-user upload scope**: non-admins may only ingest their own job rows (validated against JWT).
- **First-record rule**: a new job must start with a `job_start` record, otherwise the batch is rejected with `400`.
- After successful ingest, relevant changes are fanned out to SSE subscribers.

Endpoints:
- **POST `/ingest/buffer/upload`** — multipart file upload (reads text as UTF-8). Auth required.
- **POST `/ingest/buffer/bulk`** — request body **must** be `text/plain` with NDJSON or a JSON array. Auth required.  
  Successful response: `{ "inserted": <count> }`. Example error codes include `400` (missing `job_start`) and `403` (scope violations).

> **Note on SU units**: if the job-side script posts a final SU value (e.g., `su_actual`) after job completion, it is stored and surfaced in overview events so the UI can display it; it appears only when authoritative data is available at job end.

### Jobs (overview & details)

- **GET `/jobs`** — paginated overview for the signed-in user (admins see all).  
  **Filters**: `project`, `queue`, `status`.  
  **Sorting**: `sort_by=job_id|project|avg_cpu|booked_mem_gb|booked_walltime|job_status`, `sort_dir=asc|desc`.  
  **Pagination**: `page`, `page_size` (max 200).  
  Returns normalized overviews with per-job metrics suitable for dashboard cards and tables.

- **GET `/jobs/{job_id}`** — job summary with basic aggregates.  
  If no detail rows exist yet (e.g., early in a run), the API falls back to an overview record with the same access rules.

- **GET `/jobs/{job_id}/timeseries`** — timeseries for charts (CPU/memory/process counts).  
  `system_cpu_efficiency` is returned as the **sum** of per-CPU percentages (0..100×ncpus); the UI divides by CPU count to compute an average. `allowed_cpus` is normalized for consistency.

- **DELETE `/jobs/{job_id}`** — deletes a job and associated logs using a DB function.  
  Non-admins may delete only their own jobs; admins can delete any job. Returns `404` when the job is not found or not owned.

### Dashboard Metrics & Notifications
- **GET `/jobs/kpis`** — aggregated KPIs for the current user (admins see all).  
- **GET `/jobs/metrics/cpu-efficiency`** — 7-day daily averages (Australia/Sydney timezone).  
- **GET `/jobs/metrics/memory-utilization`** — 7-day daily averages (Australia/Sydney timezone).  
- **GET `/jobs/notifications`** — recent notifications for the signed-in user.  
- **POST `/jobs/notifications/mark-read`** — mark all notifications as read.

---

## Examples

### WhoAmI
```http
GET /whoami
Authorization: Bearer <token>
```

### Ingest (bulk, text body)
```http
POST /ingest/buffer/bulk
Content-Type: text/plain
Authorization: Bearer <token>

{"job_id":"ss5270.gadi-pbs","event":"job_start","user_id":"ss5270", ...}
{"job_id":"ss5270.gadi-pbs","rss_bytes_sum":154595328, ...}
```
Successful response:
```json
{ "inserted": 39 }
``` 
Possible errors: `400` if the first record per job isn’t `job_start`; `403` if a non-admin attempts to upload rows for another user.

### SSE overview
```http
GET /jobs/stream
Authorization: Bearer <token>
Accept: text/event-stream
```

---

## Background Sweeper
On startup, the app runs `mark_overdue_jobs_incomplete()` once and then continues on a periodic interval without blocking the event loop. Errors are logged; the loop keeps running. Configure the interval via `SWEEPER_INTERVAL_SECONDS`.

---

## Notes & Conventions
- All endpoints that return user-scoped data require valid auth; scoping is enforced in the service layer and SQL.
- Timezone-sensitive metrics are computed in **Australia/Sydney** to keep numbers consistent across services.
- For charts, treat `system_cpu_efficiency` as a sum across CPUs; divide by CPU count to get an average percentage.
