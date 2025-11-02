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

#### GET `/jobs/{job_id}/stream` (auth required)
Per-job live feed

#### GET `/jobs/stream` (auth required)
Overview stream


#### Ingestion

The /upload, /bulk endpoints have the same response body and code.

*Note: 
For each job, if the payload contains a job_start: insert it.
Else (a normal psutil record): 
  Check whether the job_id already exists in the DB (via vw_job_overview).
    If it exists: insert the record.
    If it doesn’t exist: reject with 400 and return a message asking to ingest a job_start record first.*

#### POST `/ingest/buffer/upload` (auth required)
Upload a file containing NDJSON or a JSON array.

#### POST `/ingest/buffer/bulk` (auth required)
Send NDJSON or JSON array in request body. The array may contain one or multiple records

**Response (200 OK)**:
```json
{
  "inserted": 39
}
```

**Response (400 Bad Request)**:
```json
{
  "detail": {
    "error": "Job mmctest.gadi-pbs, ss5271.gadi-pbs has no prior job_start; insert a job_start record first."
  }
}
```

**Response (403 Forbidden)**:
```json
{
  "detail": {
    "error": "Non-admin users may only ingest their own job records.",
    "violations": [
      {
        "index": 0,
        "job_id": "ss5270.gadi-pbs",
        "row_user_id": "ss5270",
        "logged_in_user_id": "mmctest"
      },
      {
        "index": 1,
        "job_id": "ss5270.gadi-pbs",
        "row_user_id": "ss5270",
        "logged_in_user_id": "mmctest"
      },
      {
        "index": 4,
        "job_id": "ss5270.gadi-pbs",
        "row_user_id": "ss5270",
        "logged_in_user_id": "mmctest"
      }
    ]
  }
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

**Response (404 Not Found)**:
```json
{
  "detail": "Job not found or not authorised"
}
```

#### DELETE `/jobs/{job_id}`
Deletes a job and its logs.

**Response (200 OK)**:
```json
{
  "status": "ok",
  "job_id": "ss5270.gadi-pbs"
}
```

**Response (404 Not Found)**:
```json
{
  "detail": "Job abc.gadi-pbs not found"
}
```

*Note: Non-admin can delete only their own job. Admin can delete all jobs.*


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

**Response (404 Not Found)**:
```json
{
  "detail": "Job not found or not authorised"
}
```

# ###### User Dashboard  (auth required)

#### GET /profile — user profile (dashboard + recent metrics)

**Response (200 OK)**:
```json
{
  "dashboard": {
    "user_id": "mmctest",
    "title": "Mr.",
    "full_name": "Mmc  Test",
    "email": "mmctest@gmail.com",
    "organisation": "UNSW",
    "department": "CSE",
    "position": "Student",
    "orcid": "NA",
    "member_since": "2025-10-30",
    "last_login": null,
    "bio": "mmctest is a member of the Bread team.",
    "preferred_queue": "NA",
    "research_interests": [
      null
    ],
    "recent_activity": null,
    "recent_notification": null
  },
  "summary": {
    "user_id": "mmctest",
    "total_jobs": 0,
    "active_jobs": 0,
    "avg_cpu_efficiency": null,
    "avg_mem_utilized": null
  },
  "metrics_last7d": {
    "cpu_efficiency": [],
    "mem_utilization": []
  },
  "interests": []
}
```

#### PUT /profile / PATCH /profile — create or update user profile

**Request body**:
```json
{
  "title": "string",
  "firstname": "string",
  "middlename": "string",
  "lastname": "string",
  "email": "string",
  "organisation": "string",
  "department": "string",
  "position": "string",
  "orcid": "string",
  "bio": "string",
  "preferred_queue": "string"
}
```

**Response (200 OK)**:
```json
{
  "status": "ok",
  "user_id": "mmctest",
  "profile": {
    "dashboard": {
      "user_id": "mmctest",
      "title": "Mr.",
      "full_name": "Mmc  Test",
      "email": "mmctest@gmail.com",
      "organisation": "UNSW",
      "department": "CSE",
      "position": "Student",
      "orcid": "NA",
      "member_since": "2025-10-30",
      "last_login": null,
      "bio": "mmctest is a member of the Bread team.",
      "preferred_queue": "NA",
      "research_interests": [
        null
      ],
      "recent_activity": null,
      "recent_notification": null
    },
    "summary": {
      "user_id": "mmctest",
      "total_jobs": 0,
      "active_jobs": 0,
      "avg_cpu_efficiency": null,
      "avg_mem_utilized": null
    },
    "metrics_last7d": {
      "cpu_efficiency": [],
      "mem_utilization": []
    },
    "interests": []
  }
}
```

#### POST /profile/interests — add interests

**Request body**:
```json
{
  "interests": [
    "string"
  ]
}
```

**Response (200 OK)**:
```json
{
  "status": "ok",
  "user_id": "mmctest",
  "interests": [
    "interest 1",
    "interest 2"
  ]
}
```

#### DELETE /profile/interests/{interest} — remove one interest

**Parameters**:
interest (string)

**Response (200 OK)**:
```json
{
  "status": "ok",
  "user_id": "mmctest",
  "removed": "interest 1"
}
```

#### GET /profile/notifications — get user notifications

**Parameters**:
only_unread (boolean)
limit (integer)

**Response (200 OK)**:
```json
{
  "items": [
    {
      "notification_id": 8,
      "uid": 5,
      "message": "mmcTest notification message 1",
      "related_id": null,
      "created_at": "2025-11-02T05:40:55.247359",
      "read": false
    }
  ],
  "count": 1
}
```

#### POST /profile/notifications — create a notification

**Request body**:
```json
{
  "message": "string",
  "job_id": "string"
}
```

**Response (200 OK)**:
```json
{
  "status": "ok"
}
```

#### POST /profile/notifications/mark-read — mark notifications read by ids

**Request body**:
```json
{
  "ids": [
    0
  ],
  "all": false
}
```

**Response (200 OK)**:
```json
{
  "status": "ok",
  "updated": 1
}
```

#### DELETE /profile/notifications/{notification_id} — delete one of user notifications

**Parameters**:
notification_id (integer)

**Response (200 OK)**:
```json
{
  "status": "ok",
  "deleted_id": 8
}
```

#### GET /profile/activity — recent activity feed

**Parameters**:
limit (integer)

**Response (200 OK)**:
```json
{
  "items": [
    {
      "activity_id": 3,
      "uid": 5,
      "activity_type": "mmcTest activity 1",
      "related_id": null,
      "activity_time": "2025-11-02T05:53:16.236250"
    }
  ],
  "count": 1
}
```

#### POST /profile/activity — record one activity

**Request body**:
```json
{
  "activity_type": "string"
}
```

**Response (200 OK)**:
```json
{
  "status": "ok",
  "user_id": "mmctest",
  "activity_type": "mmcTest activity 1"
}
```

