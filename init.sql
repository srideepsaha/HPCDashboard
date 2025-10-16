CREATE TABLE IF NOT EXISTS psutil_usage (
    id SERIAL PRIMARY KEY,
    data JSON
);

CREATE TABLE IF NOT EXISTS job_summary (
    id SERIAL PRIMARY KEY, 
    data JSON
);

