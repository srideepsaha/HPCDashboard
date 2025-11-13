import pytest, json
from tests.helpers import post_bulk_text

pytestmark = pytest.mark.integration

@pytest.mark.asyncio
async def test_ingest_requires_job_start_then_list_jobs(client, as_user):
    jid = "u1.gadi-pbs"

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

    # 1) psutil first without job_start -> expect 400
    r = await post_bulk_text(client, psutil_doc)
    assert r.status_code == 400

    # 2) send job_start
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

    # 3) send psutil sample (same shape as step 1, but later t)
    psutil_doc["t"] = 1762339018.5308633
    r = await post_bulk_text(client, psutil_doc)
    assert r.status_code == 200

    # 4) GET /jobs should show this job
    r = await client.get("/jobs")
    assert r.status_code == 200
    items = r.json().get("items", [])
    assert any(j.get("job_id") == jid for j in items)

@pytest.mark.asyncio
async def test_bulk_ndjson_user_scope(client, as_user):
    # Valid bulk for alice
    good = "\n".join([
        json.dumps({"event":"job_start","user_id":"alice","job_id":"bulk1.gadi-pbs","queue":"normal","job_name":"X","project":"p1","booked_walltime":"00:05:00","booked_mem":"2147483648b","t":1760943300.0}),
        json.dumps({"event":"job_end","user_id":"alice","job_id":"bulk1.gadi-pbs","su_actual":0.050,"exit_status":0,"exit_reason":"Success","t":1762339029.414})
    ])

    r = await client.post("/ingest/buffer/bulk", content=good, headers={"content-type":"text/plain"})
    assert r.status_code == 200

    # Attempt to ingest for someone else -> 403
    bad = "\n".join([
        json.dumps({"event":"job_start","user_id":"bob","job_id":"bad.gadi-pbs","queue":"normal","job_name":"Y","project":"p2","booked_walltime":"00:05:00","booked_mem":"2147483648b","t":1760943300.0}),
    ])
    r = await client.post("/ingest/buffer/bulk", content=bad, headers={"content-type":"text/plain"})
    assert r.status_code == 403
