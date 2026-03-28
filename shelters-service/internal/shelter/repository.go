package shelter

import (
	"context"
	"fmt"

	"github.com/jackc/pgx/v5/pgxpool"
)

type Repository struct {
	pool *pgxpool.Pool
}

func NewRepository(pool *pgxpool.Pool) *Repository {
	return &Repository{pool: pool}
}

func (r *Repository) GetByID(ctx context.Context, id int64) (*Shelter, error) {
	const q = `
		SELECT id, name, address, type, capacity, accessible, phone, notes, verified,
		       ST_X(location::geometry) AS lon, ST_Y(location::geometry) AS lat,
		       created_at, updated_at
		FROM shelters WHERE id = $1`

	var s Shelter
	err := r.pool.QueryRow(ctx, q, id).Scan(
		&s.ID, &s.Name, &s.Address, &s.Type, &s.Capacity, &s.Accessible,
		&s.Phone, &s.Notes, &s.Verified, &s.Longitude, &s.Latitude,
		&s.CreatedAt, &s.UpdatedAt,
	)
	if err != nil {
		return nil, fmt.Errorf("get shelter %d: %w", id, err)
	}
	return &s, nil
}

func (r *Repository) GetNearby(ctx context.Context, q NearbyQuery) ([]NearbyResult, error) {
	if q.RadiusMeters <= 0 || q.RadiusMeters > 5000 {
		q.RadiusMeters = 1000
	}
	if q.Limit <= 0 || q.Limit > 100 {
		q.Limit = 20
	}

	const sql = `
		SELECT id, name, address, type, capacity, accessible, phone, notes, verified,
		       ST_X(location::geometry) AS lon, ST_Y(location::geometry) AS lat,
		       created_at, updated_at,
		       ST_Distance(location, ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography) AS distance_m
		FROM shelters
		WHERE ST_DWithin(location, ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography, $3)
		  AND verified = true
		ORDER BY distance_m
		LIMIT $4`

	rows, err := r.pool.Query(ctx, sql, q.Longitude, q.Latitude, q.RadiusMeters, q.Limit)
	if err != nil {
		return nil, fmt.Errorf("get nearby: %w", err)
	}
	defer rows.Close()

	var results []NearbyResult
	for rows.Next() {
		var nr NearbyResult
		if err := rows.Scan(
			&nr.ID, &nr.Name, &nr.Address, &nr.Type, &nr.Capacity, &nr.Accessible,
			&nr.Phone, &nr.Notes, &nr.Verified, &nr.Longitude, &nr.Latitude,
			&nr.CreatedAt, &nr.UpdatedAt, &nr.DistanceMeters,
		); err != nil {
			return nil, err
		}
		results = append(results, nr)
	}
	return results, rows.Err()
}

// GetAllAsGeoJSON повертає FeatureCollection для всієї Київської області (офлайн-бандл)
func (r *Repository) GetAllAsGeoJSON(ctx context.Context) ([]byte, error) {
	const sql = `
		SELECT json_build_object(
			'type', 'FeatureCollection',
			'features', COALESCE(json_agg(
				json_build_object(
					'type', 'Feature',
					'geometry', ST_AsGeoJSON(location)::json,
					'properties', json_build_object(
						'id', id,
						'name', name,
						'address', address,
						'type', type,
						'capacity', capacity,
						'accessible', accessible,
						'verified', verified
					)
				)
			), '[]'::json)
		)::text
		FROM shelters
		WHERE verified = true`

	var geojson string
	if err := r.pool.QueryRow(ctx, sql).Scan(&geojson); err != nil {
		return nil, fmt.Errorf("get all geojson: %w", err)
	}
	return []byte(geojson), nil
}

func (r *Repository) List(ctx context.Context, q ListQuery) ([]Shelter, error) {
	if q.Limit <= 0 || q.Limit > 200 {
		q.Limit = 50
	}

	const sql = `
		SELECT id, name, address, type, capacity, accessible, phone, notes, verified,
		       ST_X(location::geometry) AS lon, ST_Y(location::geometry) AS lat,
		       created_at, updated_at
		FROM shelters
		WHERE verified = true
		  AND ($1 = '' OR type = $1)
		  AND ($2::boolean IS NULL OR accessible = $2)
		ORDER BY id
		LIMIT $3 OFFSET $4`

	rows, err := r.pool.Query(ctx, sql, q.Type, q.Accessible, q.Limit, q.Offset)
	if err != nil {
		return nil, fmt.Errorf("list shelters: %w", err)
	}
	defer rows.Close()

	var shelters []Shelter
	for rows.Next() {
		var s Shelter
		if err := rows.Scan(
			&s.ID, &s.Name, &s.Address, &s.Type, &s.Capacity, &s.Accessible,
			&s.Phone, &s.Notes, &s.Verified, &s.Longitude, &s.Latitude,
			&s.CreatedAt, &s.UpdatedAt,
		); err != nil {
			return nil, err
		}
		shelters = append(shelters, s)
	}
	return shelters, rows.Err()
}
