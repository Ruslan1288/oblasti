-- Alarm history: snapshots of active oblasts at state-change moments
CREATE TABLE IF NOT EXISTS alarm_history (
  id            SERIAL PRIMARY KEY,
  occurred_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  active_oblasts TEXT[]     NOT NULL DEFAULT '{}'
);

CREATE INDEX IF NOT EXISTS alarm_history_occurred_at_idx ON alarm_history (occurred_at DESC);
