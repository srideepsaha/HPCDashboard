import pytest, json
from tests.helpers import post_bulk_text

pytestmark = pytest.mark.integration

@pytest.mark.asyncio
async def test_delete_own_job_as_user(client, as_user):
    jid = "del1.gadi-pbs"
    # Create as alice
    await post_bulk_text(
        client, 
        {
        "event":"job_start","user_id":"alice","job_id":jid,
        "queue":"normal","job_name":"del","project":"p",
        "booked_walltime":"00:05:00","booked_mem":"2147483648b","t":1760943400.0
    })
    # Delete own
    r = await client.delete(f"/jobs/{jid}")
    assert r.status_code == 200
    # Second delete (job not exists any more) -> 404
    r = await client.delete(f"/jobs/{jid}")
    assert r.status_code == 404