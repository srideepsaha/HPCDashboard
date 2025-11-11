-------------------------------------------
-- Sprint 1 tables
-------------------------------------------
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

-------------------------------------------
-- Sprint 2 tables
-------------------------------------------

CREATE TYPE state AS ENUM ('active', 'deleted');
CREATE TYPE job_state AS ENUM ('active', 'completed', 'incomplete', 'deleted');

-------------------------------------------
-- The buffer table - JSON logs can go here.
-- A trigger would spread it to 4 other tables,
-- namely hpc_user, hpc_log, hpc_psutil_log and hpc_log_cpu
-------------------------------------------
CREATE TABLE IF NOT EXISTS job_insert_buffer (
    id SERIAL PRIMARY KEY,
    data JSON
);

-------------------------------------------
-- User Info
-------------------------------------------
CREATE EXTENSION IF NOT EXISTS citext;
CREATE TABLE hpc_user (
    uid SERIAL PRIMARY KEY,
    status state DEFAULT 'active',			-- active, deleted
    created_on TIMESTAMP DEFAULT NOW(),
    last_modify_on TIMESTAMP DEFAULT NOW(),
    user_id citext UNIQUE NOT NULL,	-- build index on this
    firstname TEXT,				
    middlename TEXT,
    lastname TEXT,
    title TEXT,                          -- e.g. 'Dr', 'Prof', 'Mr', 'Ms'
    email TEXT,
    organisation TEXT,                   -- e.g. 'UNSW'
    department TEXT,                     -- e.g. 'Climate Change Research Centre'
    position TEXT,                       -- e.g. 'Research Software Engineer'
    orcid TEXT,                          -- e.g. 'orcid.org/0000-0003-1129-4676'
    member_since DATE,                   -- e.g. '2023-01-15'
    last_login TIMESTAMP,                -- e.g. '2025-10-01 10:20:00'
    bio TEXT,                            -- e.g. 'Green is part of ...'
    preferred_queue TEXT                 -- e.g. 'climate-queue'
);

CREATE TABLE hpc_user_interest (
    uid INTEGER REFERENCES hpc_user(uid) ON DELETE CASCADE,
    interest TEXT,
    PRIMARY KEY (uid, interest)
);


CREATE TABLE hpc_user_activity (
    activity_id SERIAL PRIMARY KEY,
    uid INTEGER REFERENCES hpc_user(uid) ON DELETE CASCADE,
    activity_type TEXT,         -- e.g. 'submitted job', 'completed job', 'updated profile'
    related_id INTEGER,         -- job ID or other reference
    activity_time TIMESTAMP DEFAULT NOW()
);

CREATE TABLE hpc_user_notification (
    notification_id SERIAL PRIMARY KEY,
    uid INTEGER REFERENCES hpc_user(uid) ON DELETE CASCADE,
    message TEXT NOT NULL,
    related_id INTEGER,         -- optional job ID or event reference
    created_at TIMESTAMP DEFAULT NOW(),
    read BOOLEAN DEFAULT FALSE
);

CREATE OR REPLACE VIEW vw_hpc_user_dashboard AS
SELECT
    u.user_id,
    u.title,
    (u.firstname || ' ' || COALESCE(u.middlename || ' ', '') || u.lastname) AS full_name,
    u.email,
    u.organisation,
    u.department,
    u.position,
    u.orcid,
    u.member_since,
    u.last_login,
    u.bio,
    u.preferred_queue,
    array_agg(DISTINCT i.interest ORDER BY i.interest) AS research_interests,
    (
        SELECT json_agg(
            json_build_object(
                'activity_type', a.activity_type,
                'related_id', a.related_id,
                'activity_time', a.activity_time
            )
            ORDER BY a.activity_time DESC
        )
        FROM (
            SELECT * FROM hpc_user_activity a2
            WHERE a2.uid = u.uid
            ORDER BY a2.activity_time DESC
            LIMIT 5
        ) a
    ) AS recent_activity,
    (
        SELECT json_agg(
            json_build_object(
                'message', n2.message,
                'related_id', n2.related_id,
                'created_at', n2.created_at,
                'read', n2.read
            )
            ORDER BY n2.created_at DESC
        )
        FROM (
            SELECT *
            FROM hpc_user_notification n
            WHERE n.uid = u.uid
            ORDER BY n.created_at DESC
            LIMIT 5
        ) n2
    ) AS recent_notification
FROM hpc_user u
LEFT JOIN hpc_user_interest i ON i.uid  = u.uid 
GROUP BY u.uid;

-------------------------------------------
-- Job Info
-------------------------------------------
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
    exit_status INT,
    booked_mem_gbyte_display DOUBLE PRECISION,		-- for display purpose. IF it is null, it will be calculated.
    booked_walltime_display TEXT NOT NULL,			-- for display purpose. IF it is null, it will be calculated.
    job_id TEXT UNIQUE NOT NULL,
    queue TEXT NOT NULL,
    job_name TEXT NOT NULL,
    project TEXT NOT NULL,
    exit_reason TEXT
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

-------------------------------------------
-- The trigger to convert JSON data to the tables
-------------------------------------------
CREATE OR REPLACE FUNCTION redistribute_job_insert_buffer()
RETURNS TRIGGER AS $$
DECLARE
    j JSONB;
    evt TEXT;
    v_uid INTEGER;
    v_jid INTEGER;
    v_lid INTEGER;
    v_status job_state;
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
        WHERE hpu.user_id = LOWER(j->>'user_id');

        IF v_uid IS NULL THEN
            INSERT INTO hpc_user (user_id, created_on, last_modify_on)
            VALUES (LOWER(j->>'user_id'), NOW(), NOW())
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
            booked_mem_clean := COALESCE(
                NULLIF(left(COALESCE(j->>'booked_mem', '0'), -1), ''),
                '0'
            )::BIGINT;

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
            v_status := CASE 
                            WHEN (j->>'exit_status')::INTEGER <> 0 THEN 'incomplete'
                            ELSE 'completed'
                        END;
            UPDATE hpc_job
            SET su_actual = (j->>'su_actual')::DOUBLE PRECISION,
                end_t = to_timestamp((j->>'t')::DOUBLE PRECISION),
                exit_status = (j->>'exit_status')::INTEGER,
                exit_reason = j->>'exit_reason',
                status = v_status,
                last_modify_on = NOW()
            WHERE job_id = j->>'job_id';

        -- job_log: insert psutil and CPU logs
        ELSE
            -- get job id
            SELECT jid, status INTO v_jid, v_status FROM hpc_job WHERE job_id = j->>'job_id';

            IF v_jid IS NULL THEN
                RAISE NOTICE 'Skipping log: job_id % does not exist yet.', j->>'job_id';
                CONTINUE;
            END IF;

            IF v_status = 'completed' THEN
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

-------------------------------------------
-- The hook for the above trigger
-------------------------------------------
CREATE TRIGGER redistribute_job_insert_buffer_trigger
BEFORE INSERT ON job_insert_buffer
FOR EACH ROW
EXECUTE FUNCTION redistribute_job_insert_buffer();

-------------------------------------------
-- Delete the job info by job_id
-------------------------------------------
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

-------------------------------------------
-- Delete all jobs and their logs
-------------------------------------------
CREATE OR REPLACE FUNCTION delete_all_jobs()
RETURNS VOID AS $$
BEGIN
    -- Delete CPU logs (dependent on psutil_log)
    DELETE FROM hpc_log_cpu
    WHERE lid IN (
        SELECT lid FROM hpc_psutil_log
    );

    -- Delete psutil logs
    DELETE FROM hpc_psutil_log;

    -- Delete jobs
    DELETE FROM hpc_job;

    -- Clear job_insert_buffer
    DELETE FROM job_insert_buffer;

    RAISE NOTICE 'Deleted all jobs and associated logs';
END;
$$ LANGUAGE plpgsql;

-------------------------------------------
--
-- The Views
--
-------------------------------------------

-------------------------------------------
-- View - Job Detail
-------------------------------------------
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

-------------------------------------------
-- View - Job Detail in json format
-------------------------------------------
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

-------------------------------------------
-- View - User Summary (short)
-------------------------------------------
CREATE OR REPLACE VIEW vw_user_summary AS
WITH scoped_jobs AS (
    SELECT u.user_id, j.jid, j.job_id, j.status
    FROM hpc_job j
    JOIN hpc_user u ON u.uid = j.uid
),
per_job_metrics AS (
    SELECT
        jd.job_id,
        AVG(
            CASE
                WHEN cardinality(jd.allowed_cpus) > 0 THEN LEAST(GREATEST(jd.cpu_pct_sum / cardinality(jd.allowed_cpus), 0), 100)
            END
        ) AS avg_cpu_pct,
        AVG(
            CASE
                WHEN jd.booked_mem_bytes > 0 THEN LEAST(GREATEST((jd.rss_bytes_sum::double precision / jd.booked_mem_bytes) * 100.0, 0), 100)
            END
        ) AS avg_mem_pct
    FROM vw_job_detail jd
    JOIN scoped_jobs sj ON sj.job_id = jd.job_id
    GROUP BY jd.job_id
)
SELECT
    sj.user_id,
    COUNT(*)::BIGINT AS total_jobs,
    COUNT(*) FILTER (WHERE sj.status = 'active')::BIGINT AS active_jobs,
    AVG(pjm.avg_cpu_pct) AS avg_cpu_efficiency,
    AVG(pjm.avg_mem_pct) AS avg_mem_utilized
FROM scoped_jobs sj
LEFT JOIN per_job_metrics pjm ON pjm.job_id = sj.job_id
GROUP BY sj.user_id;

-------------------------------------------
-- View - CPU Efficiency for the last 7 days
-------------------------------------------
-- Make sure tablefunc is installed
CREATE EXTENSION IF NOT EXISTS tablefunc;

CREATE OR REPLACE VIEW vw_cpu_efficiency_last7d AS
WITH scoped_jobs AS (
    SELECT u.user_id, j.job_id
    FROM hpc_job j
    JOIN hpc_user u ON u.uid = j.uid
),
samples AS (
    SELECT
        sj.user_id,
        date_trunc('day', jd.t) AS day_bucket,
        CASE
            WHEN cardinality(jd.allowed_cpus) > 0
            THEN LEAST(GREATEST(jd.cpu_pct_sum / cardinality(jd.allowed_cpus), 0), 100)
        END AS cpu_pct
    FROM vw_job_detail jd
    JOIN scoped_jobs sj ON sj.job_id = jd.job_id
    WHERE jd.t >= (CURRENT_DATE - INTERVAL '6 days')
)
SELECT user_id, day_bucket::date AS day, AVG(cpu_pct) AS avg_cpu_pct
FROM samples
GROUP BY user_id, day_bucket
ORDER BY user_id, day_bucket;

-------------------------------------------
-- View - Memory Ultization for the last 7 days
-------------------------------------------
CREATE OR REPLACE VIEW vw_mem_ratio_last7d AS
WITH scoped_jobs AS (
    SELECT u.user_id, j.job_id
    FROM hpc_job j
    JOIN hpc_user u ON u.uid = j.uid
),
samples AS (
    SELECT
        sj.user_id,
        date_trunc('day', jd.t) AS day_bucket,
        CASE
            WHEN jd.booked_mem_bytes > 0
            THEN LEAST(GREATEST((jd.rss_bytes_sum::double precision / jd.booked_mem_bytes) * 100) , 100)
        END AS mem_pct
    FROM vw_job_detail jd
    JOIN scoped_jobs sj ON sj.job_id = jd.job_id
    WHERE jd.t >= (CURRENT_DATE - INTERVAL '6 days')
)
SELECT user_id, day_bucket::date AS day, AVG(mem_pct) AS avg_mem_pct
FROM samples
GROUP BY user_id, day_bucket
ORDER BY user_id, day_bucket;

-------------------------------------------
-- View - Job Table (filterable)
-------------------------------------------
CREATE VIEW vw_job_overview AS
WITH per_job AS (
  SELECT
    u.user_id,
    j.job_id,
    j.queue,
    j.job_name,
    j.project,
    j.booked_mem_byte,
    j.booked_mem_gbyte_display AS booked_mem_gbyte,
    j.booked_walltime_sec,
    j.booked_walltime_display,
    j.status AS job_status,
    j.su_actual,
    j.exit_status,
    j.exit_reason,
    j.end_t,

    -- CPU ratio per sample (0..1), averaged per job
    AVG(pl.system_cpu_efficiency_display) AS avg_cpu_ratio,

    -- Memory ratio per sample (0..1), averaged per job
    AVG(
      CASE
        WHEN j.booked_mem_byte > 0
        THEN LEAST(GREATEST(pl.rss_bytes_sum::double precision / j.booked_mem_byte, 0), 1)
      END
    ) AS avg_mem_ratio
  FROM hpc_job j
  JOIN hpc_user u ON u.uid = j.uid
  LEFT JOIN hpc_psutil_log pl ON pl.jid = j.jid
  GROUP BY
    u.user_id, j.job_id, j.queue, j.job_name, j.project,
    j.booked_mem_byte, j.booked_mem_gbyte_display,
    j.booked_walltime_sec, j.booked_walltime_display,
    j.status, j.su_actual, j.exit_status, j.exit_reason, j.end_t
)
SELECT
  user_id,
  job_id,
  queue,
  job_name,
  project,
  -- cast to numeric to allow scale arg, then back to double precision (optional)
  (ROUND((avg_cpu_ratio * 100.0)::numeric, 1))::double precision   AS avg_cpu_efficiency,
  (ROUND((avg_mem_ratio * 100.0)::numeric, 1))::double precision   AS avg_mem_utilized,
  booked_mem_byte,
  booked_mem_gbyte,
  booked_walltime_sec,
  booked_walltime_display,
  job_status,
  job_status AS status,
  su_actual,
  exit_status,
  exit_reason,
  end_t
FROM per_job
ORDER BY user_id, job_id;

-------------------------------------------
-- Data Normalization (Developing)
-------------------------------------------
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

-------------------------------------------
-- Database Cleaner
-------------------------------------------
CREATE OR REPLACE FUNCTION mark_overdue_jobs_incomplete(
    p_extra_grace INTERVAL DEFAULT '10 minutes'  -- extra buffer after walltime
)
RETURNS void AS
$$
WITH overdue AS (
    SELECT
        j.jid,
        j.job_id,
        j.start_t,
        j.booked_walltime_sec,
        -- when the job *should* have finished
        j.start_t + make_interval(secs => j.booked_walltime_sec) AS expected_end
    FROM hpc_job j
    WHERE j.status = 'active'
      AND j.start_t IS NOT NULL
      -- now is later than (start + walltime + grace)
      AND NOW() > (
          j.start_t
          + make_interval(secs => j.booked_walltime_sec)
          + p_extra_grace
      )
)
UPDATE hpc_job j
SET
    status       = 'incomplete',
    end_t        = COALESCE(j.end_t, o.expected_end),
    exit_status  = COALESCE(j.exit_status, 99),
    exit_reason  = COALESCE(
        j.exit_reason,
        'Auto-marked incomplete: exceeded booked walltime without job_end'
    ),
    last_modify_on = NOW()
FROM overdue o
WHERE j.jid = o.jid;
$$ LANGUAGE sql;
