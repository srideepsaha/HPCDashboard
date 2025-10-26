# Backend API

## Base URL
Development: `http://localhost:5001/`

## Data Flow
Clients insert JSON/NDJSON into `job_insert_buffer`. A DB trigger normalizes data into internal tables and views (e.g., `vw_job_overview`, `vw_job_detail`). Do not query the buffer directly.

## Authentication
- **Scheme**: HTTP Bearer (JWT) via Clerk
- **Header**: `Authorization: Bearer <Clerk JWT>`

### Access Control
- **User**: sees only their own jobs (matched via username in JWT)
- **Admin**: sees all jobs; can call the delete endpoint

> **Tip**: For quick testing, get a token in the frontend with `await window.Clerk.session.getToken({ template: "Authentication", skipCache: true });` and paste into Swagger's Authorize dialog.

## Endpoints

#### GET `/whoami`
Returns decoded JWT claims.

**Response (200 OK)**:
```json
{
  "message": "Hello, ss5270!",
  "user_id": "user_34UaXsU8HE0LtLWmyr5BsHAwf7N",
  "claims": {
    "azp": "http://localhost:8080",
    "exp": 1761481705,
    "iat": 1761481085,
    "id": "user_34UaXsU8HE0LtLWmyr5BsHAwf7N",
    "iss": "https://quiet-oarfish-12.clerk.accounts.dev",
    "jti": "4f6c86ab2d1b4deeca95",
    "nbf": 1761481080,
    "sub": "user_34UaXsU8HE0LtLWmyr5BsHAwf7N",
    "username": "ss5270"
  }
}
```

#### POST `/ingest/buffer/upload` (auth required)
Upload a file containing NDJSON or a JSON array.

**Request**: `multipart/form-data`
- `file`: the .txt file

**Response (200 OK)**:
```json
{
  "inserted": 39,
  "to": "job_insert_buffer"
}
```

#### POST `/ingest/buffer/bulk` (auth required)
Send NDJSON or JSON array in request body.


#### POST `/ingest/buffer/record` (auth required)
Insert one JSON object.

**Request**:
```json
{"user_id": "ss5270", "job_id": "ss5270.gadi-pbs", "t": 1760943262.2072484, "allowed_cpus": [25, 27, 36, 37], "cpu_pct_sum": 187.523, "rss_bytes_sum": 94842880, "n_procs": 9, "system_percpu_pct": [46.9, 51.0, 48.0, 51.0], "tree_percpu_pct": [45.3, 48.9, 45.9, 47.4], "system_cpu_efficiency": 196.9}
```

**Response (200 OK)**:
```json
{
  "inserted": 1,
  "mode": "single"
}
```

#### GET `/jobs` (auth required)
List jobs for current user (or all, if admin).

**Query Parameters**:
- `project`: string
- `queue`: string
- `status`: `active` | `completed` | `incomplete` | `deleted`
- `sort_by`: `job_id` | `project` | `avg_cpu` | `booked_mem_gb` | `booked_walltime` | `job_status` (default: `job_id`)
- `sort_dir`: `asc` | `desc` (default: `desc`)
- `page`: int (default: 1)
- `page_size`: int (default: 20, max: 200)

**Response (200 OK)**:
```json
{
  "page": 1,
  "page_size": 20,
  "items": [
    {
      "user_id": "ss5271",
      "job_id": "ss5271.gadi-pbs",
      "project": "nf33",
      "avg_cpu_efficiency": 0.9399739864864866,
      "booked_mem_gbyte": 4,
      "booked_walltime_display": "00:10:00",
      "job_status": "completed"
    },
    {
      "user_id": "ss5270",
      "job_id": "ss5270.gadi-pbs",
      "project": "nf33",
      "avg_cpu_efficiency": 0.9399739864864866,
      "booked_mem_gbyte": 4,
      "booked_walltime_display": "00:10:00",
      "job_status": "completed"
    }
  ],
  "count": 2
}
```

#### GET `/jobs/{job_id}` (auth required)
Per-job summary (requests vs usage).

**Response (200 OK)**:
```json
{
  "summary": {
    "job_id": "ss5270.gadi-pbs",
    "user": "ss5270",
    "queue": "normal-exec",
    "job_name": "mpi_pi",
    "project": "nf33",
    "start": 1760943262.207248,
    "end": 1760943280.238376,
    "mem_used_peak_bytes": 557604864,
    "booked_walltime": "00:10:00",
    "booked_walltime_sec": 600,
    "booked_mem_bytes": 4294967296,
    "booked_mem": null,
    "allowed_cpus": [
      25,
      27,
      36,
      37
    ],
    "cpu_avg_pct_system": 93.9972972972973,
    "cpu_peak_pct_system": 100
  }
}
```

#### GET `/jobs/{job_id}/timeseries` (auth required)
Timeseries for charts.

**Response (200 OK)**:
```json
{
  "job_id": "ss5270.gadi-pbs",
  "series": {
    "t": [1760943262.207248, 1760943262.70911, ...],
    "rss_bytes_sum": [94842880, 154595328, ...],
    "n_procs": [9, 9, ...],
    "allowed_cpus": [25,27,36,37],
    "system_cpu_efficiency": [0.49225,0.83597,0.825, ...],
    "system_percpu_pct": [[46.9, 51, 48, 51], [84.3, 84, 83.7, 82.4],...]
  }
}
```

#### GET `/jobs/{job_id}/stream` (auth required)
Per-job live feed

#### GET `/jobs/stream` (auth required)
Overview stream

#### DELETE `/jobs/{job_id}` (admin only)
Deletes a job and its logs.

**Response (200 OK)**:
```json
{
  "status": "ok",
  "job_id": "ss5271.gadi-pbs"
}
```
