package history

import (
	"context"
	"fmt"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/oblasti/alarm-service/internal/model"
)

const maxHistory = 100

type Store struct {
	db *pgxpool.Pool
}

func NewStore(db *pgxpool.Pool) *Store {
	return &Store{db: db}
}

func (s *Store) Push(ctx context.Context, entry model.HistoryEntry) error {
	_, err := s.db.Exec(ctx,
		`INSERT INTO alarm_history (occurred_at, active_oblasts) VALUES ($1, $2)`,
		entry.Timestamp, entry.ActiveOblasts,
	)
	return err
}

func (s *Store) GetRecent(ctx context.Context, limit int) ([]model.HistoryEntry, error) {
	if limit <= 0 || limit > maxHistory {
		limit = maxHistory
	}
	rows, err := s.db.Query(ctx,
		`SELECT occurred_at, active_oblasts FROM alarm_history ORDER BY occurred_at DESC LIMIT $1`,
		limit,
	)
	if err != nil {
		return nil, fmt.Errorf("query history: %w", err)
	}
	defer rows.Close()

	var entries []model.HistoryEntry
	for rows.Next() {
		var e model.HistoryEntry
		if err := rows.Scan(&e.Timestamp, &e.ActiveOblasts); err != nil {
			return nil, fmt.Errorf("scan history: %w", err)
		}
		entries = append(entries, e)
	}
	return entries, rows.Err()
}
