-- Alarm events: individual alarm/allclear per oblast
CREATE TABLE IF NOT EXISTS alarm_events (
  id          SERIAL PRIMARY KEY,
  oblast_uid  TEXT NOT NULL,
  oblast_name TEXT NOT NULL,
  event_type  TEXT NOT NULL CHECK (event_type IN ('alarm', 'allclear')),
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS alarm_events_occurred_at_idx ON alarm_events (occurred_at DESC);
CREATE INDEX IF NOT EXISTS alarm_events_oblast_uid_idx  ON alarm_events (oblast_uid);
