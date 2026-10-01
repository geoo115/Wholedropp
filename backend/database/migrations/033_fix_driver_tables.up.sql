-- Create driver_locations table if it doesn't exist
CREATE TABLE IF NOT EXISTS driver_locations (
    id SERIAL PRIMARY KEY,
    driver_id INTEGER NOT NULL REFERENCES users(id),
    latitude NUMERIC(9,6) NOT NULL,
    longitude NUMERIC(9,6) NOT NULL,
    timestamp TIMESTAMP DEFAULT NOW()
);

-- Create driver_job_responses table if it doesn't exist
CREATE TABLE IF NOT EXISTS driver_job_responses (
    id SERIAL PRIMARY KEY,
    driver_id INTEGER NOT NULL REFERENCES users(id),
    order_id INTEGER NOT NULL,
    action VARCHAR(20) NOT NULL,
    reason TEXT,
    response_time_seconds INTEGER,
    created_at TIMESTAMP DEFAULT NOW()
);
