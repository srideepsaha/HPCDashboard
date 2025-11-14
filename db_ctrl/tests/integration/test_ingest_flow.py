import pytest
import json
from tests.helpers import post_bulk_text
import uuid

pytestmark = pytest.mark.integration


@pytest.mark.asyncio
async def test_ingest_requires_job_start_then_list_jobs(client, as_user):
    """
    Enforce that a brand-new job_id cannot start with a psutil-only record.
    Then allow job_start, then psutil, and finally ensure /jobs shows the job.
    """
    jid = f"pytest-new-job-{uuid.uuid4()}.gadi-pbs"

    # Common psutil payload shape
    psutil_doc = {
        "user_id": "alice",
        "job_id": jid,
        "t": 1760943266.435,
        "allowed_cpus": [42, 45],
        "cpu_pct_sum": 205.4,
        "rss_bytes_sum": 813756416,
        "n_procs": 7,
        "system_percpu_pct": [61.5, 71.4],
        "tree_percpu_pct": [47.4, 71.7],
        "system_cpu_efficiency": 132.967,
    }

    r0 = await client.get("/jobs")
    print("JOBS:", r0.json())

    # 1) psutil first without job_start for a brand new job -> expect 400
    r = await post_bulk_text(client, psutil_doc)
    assert r.status_code == 400
    body = r.json()
    assert "no prior job_start" in body["detail"]["error"]

    # 2) send job_start (first record for this job in this payload -> ok)
    r = await post_bulk_text(
        client,
        {
            "event": "job_start",
            "user_id": "alice",
            "job_id": jid,
            "queue": "normal-exec",
            "job_name": "mpi_pi",
            "project": "nf33_alice",
            "booked_walltime": "00:10:00",
            "booked_mem": "4294967296b",
            "t": 1760943261.435,
        },
    )
    assert r.status_code == 200

    # 3) send psutil sample again (now job should exist in DB via previous ingest)
    psutil_doc["t"] = 1762339018.5308633
    r = await post_bulk_text(client, psutil_doc)
    assert r.status_code == 200

    # 4) GET /jobs should show this job for alice
    r = await client.get("/jobs")
    assert r.status_code == 200
    items = r.json().get("items", [])
    assert any(j.get("job_id") == jid for j in items)


@pytest.mark.asyncio
async def test_bulk_ndjson_user_scope(client, as_user):
    """
    Bulk NDJSON:
      - valid lines for alice -> 200
      - attempt to ingest a job for 'bob' while logged in as 'alice' -> 403
    """
    # Valid bulk for alice
    good = "\n".join(
        [
            json.dumps(
                {
                    "event": "job_start",
                    "user_id": "alice",
                    "job_id": "bulk1.gadi-pbs",
                    "queue": "normal",
                    "job_name": "X",
                    "project": "p1",
                    "booked_walltime": "00:05:00",
                    "booked_mem": "2147483648b",
                    "t": 1760943300.0,
                }
            ),
            json.dumps(
                {
                    "event": "job_end",
                    "user_id": "alice",
                    "job_id": "bulk1.gadi-pbs",
                    "su_actual": 0.050,
                    "exit_status": 0,
                    "exit_reason": "Success",
                    "t": 1762339029.414,
                }
            ),
        ]
    )

    r = await client.post(
        "/ingest/buffer/bulk",
        content=good,
        headers={"content-type": "text/plain"},
    )
    assert r.status_code == 200
    data = r.json()
    assert data["inserted"] == 2

    # Attempt to ingest for someone else -> 403
    bad = "\n".join(
        [
            json.dumps(
                {
                    "event": "job_start",
                    "user_id": "bob",
                    "job_id": "bad.gadi-pbs",
                    "queue": "normal",
                    "job_name": "Y",
                    "project": "p2",
                    "booked_walltime": "00:05:00",
                    "booked_mem": "2147483648b",
                    "t": 1760943300.0,
                }
            ),
        ]
    )
    r = await client.post(
        "/ingest/buffer/bulk",
        content=bad,
        headers={"content-type": "text/plain"},
    )
    assert r.status_code == 403
    body = r.json()
    assert body["detail"]["error"].startswith(
        "Non-admin users may only ingest their own job records."
    )


@pytest.mark.asyncio
async def test_ndjson_job_lifecycle_flow(client, as_user):
    """
    Simulate a realistic NDJSON payload:
      job_start -> psutil sample -> job_end
    and check that it ingests and /jobs can see the job.
    """
    jid = "ndjson-flow.gadi-pbs"
    user = "alice"

    lines = [
        # job_start (based on your real log structure)
        {
            "event": "job_start",
            "user_id": user,
            "job_id": jid,
            "queue": "normal-exec",
            "job_name": "job",
            "project": "nf33",
            "booked_walltime": "00:04:00",
            "booked_mem": "943718400b",
            "t": 1762486681.510,
        },
        # a representative psutil sample (subset of your huge sample)
        {
            "user_id": user,
            "job_id": jid,
            "t": 1762486682.2806866,
            "allowed_cpus": [4, 15],
            "cpu_pct_sum": 74.35,
            "rss_bytes_sum": 46055424,
            "n_procs": 11,
            "system_percpu_pct": [54.2, 16.7],
            "tree_percpu_pct": [55.1, 19.2],
            "system_cpu_efficiency": 70.833,
        },
        # job_end
        {
            "event": "job_end",
            "user_id": user,
            "job_id": jid,
            "su_actual": 0.050,
            "exit_status": 0,
            "exit_reason": "Success",
            "t": 1762486730.367,
        },
    ]

    ndjson = "\n".join(json.dumps(line) for line in lines)

    r = await client.post(
        "/ingest/buffer/bulk",
        content=ndjson,
        headers={"content-type": "text/plain"},
    )
    assert r.status_code == 200
    data = r.json()
    assert data["inserted"] == len(lines)

    # Job should now be visible in /jobs for alice
    r = await client.get("/jobs")
    assert r.status_code == 200
    items = r.json().get("items", [])
    assert any(j.get("job_id") == jid for j in items)
