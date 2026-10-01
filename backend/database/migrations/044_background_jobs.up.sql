-- Last successful run of each scheduled job. With the advisory lock taken
-- per run, this keeps daily jobs daily across restarts and replicas.
CREATE TABLE IF NOT EXISTS job_runs (
    name        TEXT PRIMARY KEY,
    last_run_at TIMESTAMPTZ NOT NULL
);

-- Read and written by the expiry-pricing job, which failed on every run
-- because the column did not exist.
ALTER TABLE products ADD COLUMN IF NOT EXISTS discount_percent NUMERIC(5,2) NOT NULL DEFAULT 0;
