CREATE TABLE IF NOT EXISTS curfews (
    id                BIGSERIAL PRIMARY KEY,
    title             TEXT NOT NULL,
    scope             TEXT NOT NULL CHECK (scope IN ('kyiv_oblast', 'kyiv_city', 'district')),
    district_name     TEXT,
    starts_at         TIMESTAMPTZ NOT NULL,
    ends_at           TIMESTAMPTZ,
    is_active         BOOLEAN NOT NULL DEFAULT true,
    notification_sent BOOLEAN NOT NULL DEFAULT false,
    created_by        TEXT NOT NULL,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Індекс для планувальника нагадувань
CREATE INDEX IF NOT EXISTS idx_curfews_upcoming
    ON curfews (starts_at)
    WHERE is_active = true AND notification_sent = false;

CREATE INDEX IF NOT EXISTS idx_curfews_active
    ON curfews (is_active, starts_at);
