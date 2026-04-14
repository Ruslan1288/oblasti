package events

import (
	"context"
	"fmt"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/oblasti/alarm-service/internal/model"
)

const maxEvents = 200

type Store struct {
	db *pgxpool.Pool
}

func NewStore(db *pgxpool.Pool) *Store {
	return &Store{db: db}
}

func (s *Store) Push(ctx context.Context, e model.AlarmEvent) error {
	_, err := s.db.Exec(ctx,
		`INSERT INTO alarm_events (oblast_uid, oblast_name, event_type, occurred_at) VALUES ($1, $2, $3, $4)`,
		e.OblastUID, e.OblastName, e.EventType, e.OccurredAt,
	)
	return err
}

func (s *Store) GetRecent(ctx context.Context, limit int) ([]model.AlarmEvent, error) {
	if limit <= 0 || limit > maxEvents {
		limit = maxEvents
	}
	rows, err := s.db.Query(ctx,
		`SELECT id, oblast_uid, oblast_name, event_type, occurred_at FROM alarm_events ORDER BY occurred_at DESC LIMIT $1`,
		limit,
	)
	if err != nil {
		return nil, fmt.Errorf("query events: %w", err)
	}
	defer rows.Close()

	var entries []model.AlarmEvent
	for rows.Next() {
		var e model.AlarmEvent
		if err := rows.Scan(&e.ID, &e.OblastUID, &e.OblastName, &e.EventType, &e.OccurredAt); err != nil {
			return nil, fmt.Errorf("scan event: %w", err)
		}
		entries = append(entries, e)
	}
	return entries, rows.Err()
}
