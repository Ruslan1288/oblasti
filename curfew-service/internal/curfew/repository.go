package curfew

import (
	"context"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Repository struct {
	pool *pgxpool.Pool
}

func NewRepository(pool *pgxpool.Pool) *Repository {
	return &Repository{pool: pool}
}

func (r *Repository) Create(ctx context.Context, req CreateRequest, adminID string) (*Curfew, error) {
	const q = `
		INSERT INTO curfews (title, scope, district_name, starts_at, ends_at, created_by)
		VALUES ($1, $2, $3, $4, $5, $6)
		RETURNING id, title, scope, district_name, starts_at, ends_at, is_active, created_by, created_at, updated_at`

	var c Curfew
	err := r.pool.QueryRow(ctx, q,
		req.Title, req.Scope, req.DistrictName, req.StartsAt, req.EndsAt, adminID,
	).Scan(&c.ID, &c.Title, &c.Scope, &c.DistrictName, &c.StartsAt, &c.EndsAt,
		&c.IsActive, &c.CreatedBy, &c.CreatedAt, &c.UpdatedAt)
	if err != nil {
		return nil, fmt.Errorf("create curfew: %w", err)
	}
	return &c, nil
}

func (r *Repository) GetByID(ctx context.Context, id int64) (*Curfew, error) {
	const q = `SELECT id, title, scope, district_name, starts_at, ends_at, is_active, created_by, created_at, updated_at
		FROM curfews WHERE id = $1`

	var c Curfew
	err := r.pool.QueryRow(ctx, q, id).Scan(&c.ID, &c.Title, &c.Scope, &c.DistrictName,
		&c.StartsAt, &c.EndsAt, &c.IsActive, &c.CreatedBy, &c.CreatedAt, &c.UpdatedAt)
	if err == pgx.ErrNoRows {
		return nil, nil
	}
	if err != nil {
		return nil, fmt.Errorf("get curfew %d: %w", id, err)
	}
	return &c, nil
}

func (r *Repository) ListActive(ctx context.Context) ([]Curfew, error) {
	const q = `SELECT id, title, scope, district_name, starts_at, ends_at, is_active, created_by, created_at, updated_at
		FROM curfews WHERE is_active = true ORDER BY starts_at DESC`
	return r.scanMany(ctx, q)
}

func (r *Repository) Update(ctx context.Context, id int64, req CreateRequest) (*Curfew, error) {
	const q = `
		UPDATE curfews SET title=$1, scope=$2, district_name=$3, starts_at=$4, ends_at=$5, updated_at=NOW()
		WHERE id=$6
		RETURNING id, title, scope, district_name, starts_at, ends_at, is_active, created_by, created_at, updated_at`

	var c Curfew
	err := r.pool.QueryRow(ctx, q,
		req.Title, req.Scope, req.DistrictName, req.StartsAt, req.EndsAt, id,
	).Scan(&c.ID, &c.Title, &c.Scope, &c.DistrictName, &c.StartsAt, &c.EndsAt,
		&c.IsActive, &c.CreatedBy, &c.CreatedAt, &c.UpdatedAt)
	if err != nil {
		return nil, fmt.Errorf("update curfew: %w", err)
	}
	return &c, nil
}

func (r *Repository) Delete(ctx context.Context, id int64) error {
	_, err := r.pool.Exec(ctx,
		`UPDATE curfews SET is_active=false, updated_at=NOW() WHERE id=$1`, id)
	return err
}

// FindUpcoming — для планувальника нагадувань
func (r *Repository) FindUpcoming(ctx context.Context, withinMinutes int) ([]Curfew, error) {
	threshold := time.Now().UTC().Add(time.Duration(withinMinutes) * time.Minute)
	const q = `SELECT id, title, scope, district_name, starts_at, ends_at, is_active, created_by, created_at, updated_at
		FROM curfews
		WHERE is_active = true AND notification_sent = false AND starts_at <= $1`
	return r.scanMany(ctx, q, threshold)
}

func (r *Repository) MarkNotified(ctx context.Context, id int64) error {
	_, err := r.pool.Exec(ctx,
		`UPDATE curfews SET notification_sent=true WHERE id=$1`, id)
	return err
}

func (r *Repository) scanMany(ctx context.Context, query string, args ...any) ([]Curfew, error) {
	rows, err := r.pool.Query(ctx, query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var result []Curfew
	for rows.Next() {
		var c Curfew
		if err := rows.Scan(&c.ID, &c.Title, &c.Scope, &c.DistrictName, &c.StartsAt, &c.EndsAt,
			&c.IsActive, &c.CreatedBy, &c.CreatedAt, &c.UpdatedAt); err != nil {
			return nil, err
		}
		result = append(result, c)
	}
	return result, rows.Err()
}
