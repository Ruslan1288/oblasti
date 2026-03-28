package tokens

import (
	"context"
	"fmt"
	"time"

	"github.com/redis/go-redis/v9"
)

// Redis ключі:
// tokens:oblast:{oblast_uid}   SET  FCM device tokens
// token:platform:{token}       HASH {platform, registered_at}

type Store struct {
	rdb *redis.Client
}

func NewStore(rdb *redis.Client) *Store {
	return &Store{rdb: rdb}
}

func (s *Store) Register(ctx context.Context, token, oblastUID, platform string) error {
	pipe := s.rdb.Pipeline()
	pipe.SAdd(ctx, oblastKey(oblastUID), token)
	pipe.HSet(ctx, metaKey(token), map[string]any{
		"platform":     platform,
		"oblast_uid":   oblastUID,
		"registered_at": time.Now().UTC().Format(time.RFC3339),
	})
	_, err := pipe.Exec(ctx)
	return err
}

func (s *Store) Unregister(ctx context.Context, token string) error {
	// Дізнаємось oblast_uid щоб видалити з потрібного SET
	oblastUID, err := s.rdb.HGet(ctx, metaKey(token), "oblast_uid").Result()
	if err != nil && err != redis.Nil {
		return fmt.Errorf("get oblast uid: %w", err)
	}

	pipe := s.rdb.Pipeline()
	if oblastUID != "" {
		pipe.SRem(ctx, oblastKey(oblastUID), token)
	}
	pipe.Del(ctx, metaKey(token))
	_, err = pipe.Exec(ctx)
	return err
}

func (s *Store) GetByOblast(ctx context.Context, oblastUID string) ([]string, error) {
	return s.rdb.SMembers(ctx, oblastKey(oblastUID)).Result()
}

func oblastKey(uid string) string { return "tokens:oblast:" + uid }
func metaKey(token string) string { return "token:platform:" + token }
