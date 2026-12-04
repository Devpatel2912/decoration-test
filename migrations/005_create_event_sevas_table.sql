-- Create event_sevas table for Seva / Duty Allocation
CREATE TABLE IF NOT EXISTS event_sevas (
    id SERIAL PRIMARY KEY,
    event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    person_name VARCHAR(150) NOT NULL,
    seva_name VARCHAR(255) NOT NULL,
    is_completed BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_event_sevas_event_id ON event_sevas(event_id);
CREATE INDEX IF NOT EXISTS idx_event_sevas_event_person ON event_sevas(event_id, person_name);
