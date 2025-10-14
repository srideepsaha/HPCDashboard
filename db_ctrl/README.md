Routers:

POST /ingest/psutil:
Accepts a JSON array or JSON-Lines file and stores raw samples in the psutil_usage table, builds per-job summaries into the job_summary table (one JSON row per job).

GET /jobs:
Reads from job_summary and supports filters (date/status/project/queue), sorting, and pagination.

GET /jobs/{job_id}:
Returns the precomputed summary.

How to ingest psutil log file:
curl -H "Content-Type: text/plain" \
     --data-binary @psutil_152030198.gadi-pbs_extra.log \
     http://localhost:5001/ingest/psutil
