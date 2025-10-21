CREATE TABLE IF NOT EXISTS test (
    id SERIAL PRIMARY KEY,
    data JSON
);
CREATE TABLE IF NOT EXISTS test1 (
    id SERIAL PRIMARY KEY,
    data JSON
);
CREATE TABLE IF NOT EXISTS test2 (
    id SERIAL PRIMARY KEY,
    data JSON
);
CREATE TABLE IF NOT EXISTS test3 (
    id SERIAL PRIMARY KEY,
    data JSON
);
CREATE TABLE IF NOT EXISTS test4 (
    id SERIAL PRIMARY KEY,
    data JSON
);
CREATE TABLE IF NOT EXISTS test5 (
    id SERIAL PRIMARY KEY,
    data JSON
);

CREATE TABLE IF NOT EXISTS time_report (
    id SERIAL PRIMARY KEY,
    data JSON
);
CREATE TABLE IF NOT EXISTS job_resource (
    id SERIAL PRIMARY KEY,
    data JSON
);
CREATE TABLE IF NOT EXISTS pbs_final_snapshot (
    id SERIAL PRIMARY KEY,
    data JSON
);
CREATE TABLE IF NOT EXISTS psutil_usage (
    id SERIAL PRIMARY KEY,
    data JSON
);

---

CREATE TYPE state AS ENUM ('active', 'deleted');
CREATE TYPE job_state AS ENUM ('active', 'completed', 'incomplete', 'deleted');

-- This table is where all the NDJSON
CREATE TABLE IF NOT EXISTS job_insert_buffer (
    id SERIAL PRIMARY KEY,
    data JSON
);

-- This table is a placeholder if we want to implement the user profile feature in our software
CREATE TABLE IF NOT EXISTS hpc_user (
    uid SERIAL PRIMARY KEY,
    status state DEFAULT 'active',			-- active, deleted
    created_on TIMESTAMP DEFAULT NOW(),
    last_modify_on TIMESTAMP DEFAULT NOW(),
    user_id VARCHAR(15) UNIQUE NOT NULL,	-- build index on this
    firstname TEXT,				
    lastname TEXT,
    email TEXT
);

-- This table store all user job meta data
CREATE TABLE IF NOT EXISTS hpc_job (
    jid SERIAL PRIMARY KEY,
    status job_state DEFAULT 'active',			-- active, completed, incomplete, deleted
    created_on TIMESTAMP DEFAULT NOW(),
    last_modify_on TIMESTAMP DEFAULT NOW(),
    uid INTEGER NOT NULL REFERENCES hpc_user(uid),
    booked_walltime_sec INTEGER NOT NULL,
    booked_mem_byte BIGINT NOT NULL,
    start_t TIMESTAMP  NOT NULL,
    end_t TIMESTAMP ,
    su_actual DOUBLE PRECISION,				-- Actual service units used by job
    booked_mem_gbyte_display DOUBLE PRECISION,		-- for display purpose. IF it is null, it will be calculated.
    booked_walltime_display TEXT NOT NULL,			-- for display purpose. IF it is null, it will be calculated.
    job_id TEXT UNIQUE NOT NULL,
    queue TEXT NOT NULL,
    job_name TEXT NOT NULL,
    project TEXT NOT NULL
);

-- This table store all individual job log
CREATE TABLE IF NOT EXISTS hpc_psutil_log (
    lid SERIAL PRIMARY KEY,
    status state DEFAULT 'active',			-- active, deleted    
    created_on TIMESTAMP DEFAULT NOW(),
    last_modify_on TIMESTAMP DEFAULT NOW(),
    jid INTEGER NOT NULL REFERENCES hpc_job(jid),
    t TIMESTAMP NOT NULL,
    n_procs INTEGER NOT NULL,
    cpu_pct_sum DOUBLE PRECISION NOT NULL,		-- sum of CPU usage percentage across all processes
    system_cpu_efficiency_display DOUBLE PRECISION,	-- for display purpose.
    rss_bytes_sum BIGINT NOT NULL,
    rss_bytes_sum_gbyte_display DOUBLE PRECISION	-- for display purpose.
);

CREATE TABLE IF NOT EXISTS hpc_log_cpu (
    lcid SERIAL PRIMARY KEY,
    status state DEFAULT 'active',			-- active, deleted    
    created_on TIMESTAMP DEFAULT NOW(),
    last_modify_on TIMESTAMP DEFAULT NOW(),
    lid INTEGER NOT NULL REFERENCES hpc_psutil_log(lid),
    allowed_cpu INTEGER NOT NULL,               -- CPU index
    system_pct DOUBLE PRECISION NOT NULL,
    tree_pct DOUBLE PRECISION NOT NULL
);

CREATE INDEX idx_hpc_job_uid ON hpc_job(uid);
CREATE INDEX idx_hpc_psutil_log_jid ON hpc_psutil_log(jid);
CREATE INDEX idx_hpc_log_cpu_lid ON hpc_log_cpu(lid);

CREATE OR REPLACE FUNCTION update_last_modified()
RETURNS TRIGGER AS $$
BEGIN
  NEW.last_modify_on = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_update_user
BEFORE UPDATE ON hpc_user
FOR EACH ROW EXECUTE FUNCTION update_last_modified();

CREATE TRIGGER trg_update_job
BEFORE UPDATE ON hpc_job
FOR EACH ROW EXECUTE FUNCTION update_last_modified();

CREATE TRIGGER trg_update_psutil_log
BEFORE UPDATE ON hpc_psutil_log
FOR EACH ROW EXECUTE FUNCTION update_last_modified();

CREATE TRIGGER trg_update_log_cpu
BEFORE UPDATE ON hpc_log_cpu
FOR EACH ROW EXECUTE FUNCTION update_last_modified();


CREATE OR REPLACE FUNCTION redistribute_job_insert_buffer()
RETURNS TRIGGER AS $$
DECLARE
    j JSONB;
    evt TEXT;
    v_uid INTEGER;
    v_jid INTEGER;
    v_lid INTEGER;
    walltime_sec INTEGER;
    booked_mem_clean BIGINT;
BEGIN
    -- Loop over the incoming JSON(s), array or single object
    FOR j IN
        SELECT elem
        FROM jsonb_array_elements(
                CASE
                    WHEN jsonb_typeof(NEW.data::jsonb) = 'array'
                    THEN NEW.data::jsonb
                    ELSE jsonb_build_array(NEW.data::jsonb)
                END
             ) AS t(elem)
    LOOP
        evt := j->>'event';

        -- Ensure user exists
        SELECT hpu.uid INTO v_uid
        FROM hpc_user AS hpu
        WHERE hpu.user_id = j->>'user_id';

        IF v_uid IS NULL THEN
            INSERT INTO hpc_user (user_id, created_on, last_modify_on)
            VALUES (j->>'user_id', NOW(), NOW())
            RETURNING uid INTO v_uid;
        END IF;

        -- job_start: insert job record
        IF evt = 'job_start' THEN

            SELECT jid INTO v_jid FROM hpc_job WHERE job_id = j->>'job_id';
            IF v_jid IS NOT NULL THEN
                RAISE NOTICE 'Job % already exists, skipping job_start.', j->>'job_id';
                CONTINUE;
            END IF;

            walltime_sec := (split_part(j->>'booked_walltime', ':', 1)::int * 3600) +
                            (split_part(j->>'booked_walltime', ':', 2)::int * 60) +
                            (split_part(j->>'booked_walltime', ':', 3)::int);

            -- Trim the trailing 'b' and convert to BIGINT
            booked_mem_clean := left(j->>'booked_mem', -1)::BIGINT;

            INSERT INTO hpc_job (
                job_id, uid, queue, job_name, project,
                booked_walltime_sec, booked_mem_byte, start_t,
                booked_walltime_display, booked_mem_gbyte_display
            )
            VALUES (
                j->>'job_id',
                v_uid,
                j->>'queue',
                j->>'job_name',
                j->>'project',
                walltime_sec,
                booked_mem_clean,
                to_timestamp((j->>'t')::DOUBLE PRECISION),
                to_char(make_interval(secs => walltime_sec), 'HH24:MI:SS'),
                booked_mem_clean::DOUBLE PRECISION / 1024 / 1024 / 1024
            )
            RETURNING jid INTO v_jid;

        -- job_end: update job record
        ELSIF evt = 'job_end' THEN
            UPDATE hpc_job
            SET su_actual = (j->>'su_actual')::DOUBLE PRECISION,
                end_t = to_timestamp((j->>'t')::DOUBLE PRECISION),
                status = 'completed',
                last_modify_on = NOW()
            WHERE job_id = j->>'job_id';

        -- job_log: insert psutil and CPU logs
        ELSE
            -- get job id
            SELECT jid, status INTO v_jid, evt FROM hpc_job WHERE job_id = j->>'job_id';

            IF v_jid IS NULL THEN
                RAISE NOTICE 'Skipping log: job_id % does not exist yet.', j->>'job_id';
                CONTINUE;
            END IF;

            IF evt = 'completed' THEN
                RAISE NOTICE 'Skipping log: job_id % is already completed.', j->>'job_id';
                CONTINUE;
            END IF;

            -- insert psutil log
            INSERT INTO hpc_psutil_log (
                jid, n_procs, cpu_pct_sum, rss_bytes_sum,
                system_cpu_efficiency_display, rss_bytes_sum_gbyte_display, t,
                created_on, last_modify_on
            )
            VALUES (
                v_jid,
                (j->>'n_procs')::INTEGER,
                (j->>'cpu_pct_sum')::DOUBLE PRECISION,
                (j->>'rss_bytes_sum')::BIGINT,
                (j->>'system_cpu_efficiency')::DOUBLE PRECISION /
                    (jsonb_array_length(j->'system_percpu_pct') * 100),
                (j->>'rss_bytes_sum')::DOUBLE PRECISION / 1024 / 1024 / 1024,
                to_timestamp((j->>'t')::DOUBLE PRECISION),
                NOW(),
                NOW()
            )
            RETURNING lid INTO v_lid;

            -- insert CPU logs
            WITH allowed AS (
                SELECT elem::INT AS cpu, ord
                FROM jsonb_array_elements(j->'allowed_cpus') WITH ORDINALITY AS t(elem, ord)
            ),
            system_pct AS (
                SELECT elem::DOUBLE PRECISION AS pct, ord
                FROM jsonb_array_elements(j->'system_percpu_pct') WITH ORDINALITY AS t(elem, ord)
            ),
            tree_pct AS (
                SELECT elem::DOUBLE PRECISION AS pct, ord
                FROM jsonb_array_elements(j->'tree_percpu_pct') WITH ORDINALITY AS t(elem, ord)
            )
            INSERT INTO hpc_log_cpu (
                lid, allowed_cpu, system_pct, tree_pct
            )
            SELECT
                v_lid,
                a.cpu,
                s.pct,
                t.pct
            FROM allowed a
            JOIN system_pct s ON s.ord = a.ord
            JOIN tree_pct t ON t.ord = a.ord;
        END IF;
    END LOOP;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER redistribute_job_insert_buffer_trigger
BEFORE INSERT ON job_insert_buffer
FOR EACH ROW
EXECUTE FUNCTION redistribute_job_insert_buffer();

CREATE OR REPLACE FUNCTION delete_job_data(p_job_id TEXT)
RETURNS VOID AS $$
DECLARE
    v_jid INTEGER;
BEGIN
    -- Get the internal job ID
    SELECT jid INTO v_jid
    FROM hpc_job
    WHERE job_id = p_job_id;

    IF v_jid IS NULL THEN
        RAISE NOTICE 'Job ID % not found', p_job_id;
        RETURN;
    END IF;

    -- Delete CPU logs first (dependent on psutil_log)
    DELETE FROM hpc_log_cpu
    WHERE lid IN (
        SELECT lid FROM hpc_psutil_log WHERE jid = v_jid
    );

    -- Delete psutil logs
    DELETE FROM hpc_psutil_log
    WHERE jid = v_jid;

    -- Finally, delete the job itself
    DELETE FROM hpc_job
    WHERE jid = v_jid;

    -- dirty remove all from job_insert_buffer, for now
    DELETE FROM job_insert_buffer;

    RAISE NOTICE 'Deleted all data for job_id %', p_job_id;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE VIEW vw_job_detail AS
SELECT
    u.user_id,
    j.job_id,
    j.queue,
    j.job_name,
    j.project,
    pl.t,
    array_agg(lc.allowed_cpu ORDER BY lc.allowed_cpu) AS allowed_cpus,
    pl.cpu_pct_sum,
    pl.rss_bytes_sum,
    pl.n_procs,
    array_agg(lc.system_pct ORDER BY lc.allowed_cpu) AS system_percpu_pct,
    array_agg(lc.tree_pct ORDER BY lc.allowed_cpu) AS tree_percpu_pct,
    pl.system_cpu_efficiency_display AS system_cpu_efficiency,
    j.booked_walltime_display AS booked_walltime,
    j.booked_walltime_sec,
    j.booked_mem_gbyte_display * 1024 * 1024 * 1024 AS booked_mem_bytes
FROM hpc_job j
JOIN hpc_user u ON u.uid = j.uid
JOIN hpc_psutil_log pl ON pl.jid = j.jid
JOIN hpc_log_cpu lc ON lc.lid = pl.lid
GROUP BY u.user_id, j.job_id, j.queue, j.job_name, j.project,
         pl.t, pl.cpu_pct_sum, pl.rss_bytes_sum, pl.n_procs, pl.system_cpu_efficiency_display,
         j.booked_walltime_display, j.booked_walltime_sec, j.booked_mem_gbyte_display
ORDER BY pl.t;

CREATE OR REPLACE VIEW vw_job_detail_json AS
SELECT jsonb_build_object(
        'user_id', u.user_id,
        'job_id', j.job_id,
        'queue', j.queue,
        'job_name', j.job_name,
        'project', j.project,
        't', to_char(pl.t, 'YYYY-MM-DD"T"HH24:MI:SS.US'), -- ISO timestamp string
        'allowed_cpus', array_agg(lc.allowed_cpu ORDER BY lc.allowed_cpu),
        'cpu_pct_sum', pl.cpu_pct_sum,
        'rss_bytes_sum', pl.rss_bytes_sum,
        'n_procs', pl.n_procs,
        'system_percpu_pct', array_agg(lc.system_pct ORDER BY lc.allowed_cpu),
        'tree_percpu_pct', array_agg(lc.tree_pct ORDER BY lc.allowed_cpu),
        'system_cpu_efficiency', pl.system_cpu_efficiency_display,
        'booked_walltime', j.booked_walltime_display,
        'booked_walltime_sec', j.booked_walltime_sec,
        'booked_mem_bytes', j.booked_mem_gbyte_display * 1024 * 1024 * 1024
    )
FROM hpc_job j
JOIN hpc_user u ON u.uid = j.uid
JOIN hpc_psutil_log pl ON pl.jid = j.jid
JOIN hpc_log_cpu lc ON lc.lid = pl.lid
GROUP BY u.user_id, j.job_id, j.queue, j.job_name, j.project,
         pl.t, pl.cpu_pct_sum, pl.rss_bytes_sum, pl.n_procs,
         pl.system_cpu_efficiency_display,
         j.booked_walltime_display, j.booked_walltime_sec, j.booked_mem_gbyte_display
ORDER BY pl.t;

CREATE OR REPLACE VIEW vw_user_summary AS
WITH log_agg AS (
    SELECT
        jid,
        AVG(system_cpu_efficiency_display) AS avg_cpu_efficiency
    FROM hpc_psutil_log
    GROUP BY jid
)
SELECT
    u.user_id,
    COUNT(DISTINCT j.jid) AS total_jobs,
    COUNT(DISTINCT CASE WHEN j.status = 'active' THEN j.jid END) AS total_active_jobs,
    AVG(la.avg_cpu_efficiency) AS avg_cpu_efficiency,
    AVG(j.booked_mem_gbyte_display) AS avg_mem_gbyte
FROM hpc_user u
LEFT JOIN hpc_job j ON j.uid = u.uid
LEFT JOIN log_agg la ON la.jid = j.jid
GROUP BY u.user_id;

CREATE EXTENSION IF NOT EXISTS tablefunc;

CREATE OR REPLACE VIEW vw_cpu_efficiency_last7d AS
SELECT *
FROM crosstab(
    $$
    SELECT
        u.user_id AS row_id,
        TRIM(TO_CHAR(pl.t::date, 'Dy')) AS day_name,
        AVG(pl.system_cpu_efficiency_display) AS avg_cpu
    FROM hpc_user u
    JOIN hpc_job j ON j.uid = u.uid
    JOIN hpc_psutil_log pl ON pl.jid = j.jid
    WHERE pl.t >= CURRENT_DATE - INTERVAL '6 days'
    GROUP BY u.user_id, pl.t::date
    ORDER BY u.user_id, pl.t::date
    $$,
    $$ VALUES ('Wed'),('Thu'),('Fri'),('Sat'),('Sun'),('Mon'),('Tue') $$
) AS ct(
    row_id text,
    wed double precision,
    thu double precision,
    fri double precision,
    sat double precision,
    sun double precision,
    mon double precision,
    tue double precision
);

CREATE OR REPLACE VIEW vw_mem_ratio_last7d AS
SELECT
    u.user_id,
    date_trunc('hour', pl.t) + INTERVAL '1 hour' * (EXTRACT(hour FROM pl.t)::int % 2) AS time_bin_2h,
    SUM(pl.rss_bytes_sum_gbyte_display) / SUM(j.booked_mem_gbyte_display) AS mem_ratio
FROM hpc_user u
JOIN hpc_job j ON j.uid = u.uid
JOIN hpc_psutil_log pl ON pl.jid = j.jid
WHERE pl.t >= NOW() - INTERVAL '7 days'
GROUP BY u.user_id, time_bin_2h
ORDER BY u.user_id, time_bin_2h;

CREATE OR REPLACE VIEW vw_job_overview AS
SELECT
    u.user_id,
    j.job_id,
    j.project,
    AVG(pl.system_cpu_efficiency_display) AS avg_cpu_efficiency,
    j.booked_mem_gbyte_display AS booked_mem_gbyte,
    j.booked_walltime_display,
    j.status AS job_status
FROM hpc_job j
JOIN hpc_user u ON j.uid = u.uid
LEFT JOIN hpc_psutil_log pl ON pl.jid = j.jid
GROUP BY u.user_id, j.job_id, j.project, j.booked_mem_gbyte_display, j.booked_walltime_display, j.status
ORDER BY u.user_id, j.job_id;

CREATE OR REPLACE VIEW vw_normalization_perjob AS
SELECT
    j.job_id,
    u.user_id,
    pl.t AS log_time,
    
    -- Per-job normalized metrics
    (pl.cpu_pct_sum / (pl.n_procs * 100.0)) AS cpu_efficiency_ratio,
    (pl.rss_bytes_sum::DOUBLE PRECISION / j.booked_mem_byte) AS mem_utilization_ratio,
    CASE 
        WHEN j.end_t IS NOT NULL THEN EXTRACT(EPOCH FROM (j.end_t - j.start_t)) / j.booked_walltime_sec
        ELSE NULL
    END AS walltime_utilization,
    
    -- CPU load balance (std deviation across allowed cores)
    (
        SELECT STDDEV(lc.system_pct)
        FROM hpc_log_cpu lc
        WHERE lc.lid = pl.lid
    ) AS cpu_load_balance,
    
    pl.n_procs,
    j.booked_mem_byte,
    j.booked_walltime_sec
FROM hpc_job j
JOIN hpc_user u ON u.uid = j.uid
JOIN hpc_psutil_log pl ON pl.jid = j.jid;