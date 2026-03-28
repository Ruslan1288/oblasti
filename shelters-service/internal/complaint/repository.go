package complaint

import (
	"context"
	"fmt"
	"net"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

type Complaint struct {
	ID        int64     `json:"id"`
	ShelterID int64     `json:"shelter_id"`
	Type      string    `json:"type"`
	Comment   string    `json:"comment,omitempty"`
	CreatedAt time.Time `json:"created_at"`
}

type CreateRequest struct {
	ShelterID  int64
	Type       string
	Comment    string
	ReporterIP net.IP
}

type Repository struct {
	pool *pgxpool.Pool
}

func NewRepository(pool *pgxpool.Pool) *Repository {
	return &Repository{pool: pool}
}

func (r *Repository) Create(ctx context.Context, req CreateRequest) (*Complaint, error) {
	validTypes := map[string]bool{
		"closed": true, "inaccessible": true, "wrong_location": true,
		"damaged": true, "other": true,
	}
	if !validTypes[req.Type] {
		return nil, fmt.Errorf("invalid complaint type: %s", req.Type)
	}

	const q = `
		INSERT INTO shelter_complaints (shelter_id, type, comment, reporter_ip)
		VALUES ($1, $2, $3, $4)
		RETURNING id, shelter_id, type, comment, created_at`

	var c Complaint
	err := r.pool.QueryRow(ctx, q, req.ShelterID, req.Type, req.Comment, req.ReporterIP).Scan(
		&c.ID, &c.ShelterID, &c.Type, &c.Comment, &c.CreatedAt,
	)
	if err != nil {
		return nil, fmt.Errorf("create complaint: %w", err)
	}
	return &c, nil
}

func (r *Repository) ListByShelter(ctx context.Context, shelterID int64, limit int) ([]Complaint, error) {
	if limit <= 0 || limit > 100 {
		limit = 20
	}

	const q = `
		SELECT id, shelter_id, type, comment, created_at
		FROM shelter_complaints
		WHERE shelter_id = $1
		ORDER BY created_at DESC
		LIMIT $2`

	rows, err := r.pool.Query(ctx, q, shelterID, limit)
	if err != nil {
		return nil, fmt.Errorf("list complaints: %w", err)
	}
	defer rows.Close()

	var complaints []Complaint
	for rows.Next() {
		var c Complaint
		if err := rows.Scan(&c.ID, &c.ShelterID, &c.Type, &c.Comment, &c.CreatedAt); err != nil {
			return nil, err
		}
		complaints = append(complaints, c)
	}
	return complaints, rows.Err()
}
