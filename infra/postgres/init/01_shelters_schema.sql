CREATE TABLE IF NOT EXISTS shelters (
    id          BIGSERIAL PRIMARY KEY,
    name        TEXT NOT NULL,
    address     TEXT NOT NULL,
    type        TEXT NOT NULL CHECK (type IN ('metro', 'basement', 'civil_defense', 'underpass')),
    capacity    INTEGER,
    accessible  BOOLEAN NOT NULL DEFAULT false,
    phone       TEXT,
    notes       TEXT,
    verified    BOOLEAN NOT NULL DEFAULT false,
    location    GEOMETRY(Point, 4326) NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_shelters_location ON shelters USING GIST (location);
CREATE INDEX IF NOT EXISTS idx_shelters_type ON shelters (type);
CREATE INDEX IF NOT EXISTS idx_shelters_verified ON shelters (verified);

CREATE TABLE IF NOT EXISTS shelter_complaints (
    id          BIGSERIAL PRIMARY KEY,
    shelter_id  BIGINT NOT NULL REFERENCES shelters(id) ON DELETE CASCADE,
    type        TEXT NOT NULL CHECK (type IN ('closed', 'inaccessible', 'wrong_location', 'damaged', 'other')),
    comment     TEXT,
    reporter_ip INET,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_complaints_shelter ON shelter_complaints (shelter_id);
