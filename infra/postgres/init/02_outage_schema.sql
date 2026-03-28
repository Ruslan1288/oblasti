CREATE TABLE IF NOT EXISTS outage_groups (
    id            BIGSERIAL PRIMARY KEY,
    group_number  INTEGER NOT NULL,
    subgroup      TEXT,
    street_name   TEXT NOT NULL,
    house_from    INTEGER NOT NULL,
    house_to      INTEGER,
    is_even       BOOLEAN,
    district      TEXT NOT NULL,
    UNIQUE (group_number, subgroup, street_name, house_from)
);

CREATE INDEX IF NOT EXISTS idx_outage_groups_street
    ON outage_groups USING gin (street_name gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_outage_groups_number
    ON outage_groups (group_number, subgroup);

CREATE TABLE IF NOT EXISTS outage_windows (
    id            BIGSERIAL PRIMARY KEY,
    group_number  INTEGER NOT NULL,
    subgroup      TEXT,
    date          DATE NOT NULL,
    start_time    TIME NOT NULL,
    end_time      TIME NOT NULL,
    type          TEXT NOT NULL CHECK (type IN ('definite', 'possible')),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (group_number, subgroup, date, start_time)
);

CREATE INDEX IF NOT EXISTS idx_outage_windows_date_group
    ON outage_windows (date, group_number);

CREATE TABLE IF NOT EXISTS outage_device_tokens (
    token                   TEXT PRIMARY KEY,
    platform                TEXT NOT NULL CHECK (platform IN ('ios', 'android')),
    group_number            INTEGER NOT NULL,
    subgroup                TEXT,
    reminder_minutes_before INTEGER NOT NULL DEFAULT 30,
    registered_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS outage_scrape_log (
    id          BIGSERIAL PRIMARY KEY,
    scraped_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    success     BOOLEAN NOT NULL,
    rows_upserted INTEGER,
    error_msg   TEXT,
    raw_html    TEXT  -- зберігаємо останній успішний HTML для дебагу
);
