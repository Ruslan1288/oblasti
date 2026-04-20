package webpush

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"

	"github.com/redis/go-redis/v9"
)

// Redis structure:
// webpush:all              SET — subscriptions for all oblasts
// webpush:oblast:{name}    SET — subscriptions for specific oblast (lowercase name)
// Each member is JSON-encoded PushSubscription

type Subscription struct {
	Endpoint string `json:"endpoint"`
	Keys     struct {
		P256dh string `json:"p256dh"`
		Auth   string `json:"auth"`
	} `json:"keys"`
}

type Store struct {
	rdb *redis.Client
}

func NewStore(rdb *redis.Client) *Store {
	return &Store{rdb: rdb}
}

// Register saves a web push subscription. oblastName="" means subscribe to all.
func (s *Store) Register(ctx context.Context, sub Subscription, oblastName string) error {
	data, err := json.Marshal(sub)
	if err != nil {
		return fmt.Errorf("marshal subscription: %w", err)
	}
	member := string(data)

	// Remove from all sets first (re-register)
	if err := s.removeEndpoint(ctx, sub.Endpoint); err != nil {
		return err
	}

	if oblastName == "" {
		return s.rdb.SAdd(ctx, "webpush:all", member).Err()
	}
	return s.rdb.SAdd(ctx, oblastKey(oblastName), member).Err()
}

// Unregister removes all subscriptions for a given endpoint.
func (s *Store) Unregister(ctx context.Context, endpoint string) error {
	return s.removeEndpoint(ctx, endpoint)
}

// GetSubscriptionsForOblast returns all subscriptions that should receive push
// for the given oblast: webpush:all ∪ webpush:oblast:{name}
func (s *Store) GetSubscriptionsForOblast(ctx context.Context, oblastTitle string) ([]Subscription, error) {
	keys := []string{"webpush:all"}
	if oblastTitle != "" {
		keys = append(keys, oblastKey(oblastTitle))
	}
	members, err := s.rdb.SUnion(ctx, keys...).Result()
	if err != nil {
		return nil, fmt.Errorf("sunion webpush for %s: %w", oblastTitle, err)
	}

	subs := make([]Subscription, 0, len(members))
	for _, m := range members {
		var sub Subscription
		if err := json.Unmarshal([]byte(m), &sub); err == nil {
			subs = append(subs, sub)
		}
	}
	return subs, nil
}

func (s *Store) removeEndpoint(ctx context.Context, endpoint string) error {
	// Scan all webpush:* keys to remove old subscription with this endpoint
	var cursor uint64
	for {
		keys, next, err := s.rdb.Scan(ctx, cursor, "webpush:*", 100).Result()
		if err != nil {
			return err
		}
		for _, key := range keys {
			members, err := s.rdb.SMembers(ctx, key).Result()
			if err != nil {
				continue
			}
			for _, m := range members {
				var sub Subscription
				if json.Unmarshal([]byte(m), &sub) == nil && sub.Endpoint == endpoint {
					s.rdb.SRem(ctx, key, m)
				}
			}
		}
		cursor = next
		if cursor == 0 {
			break
		}
	}
	return nil
}

func oblastKey(name string) string {
	return "webpush:oblast:" + strings.ToLower(name)
}
