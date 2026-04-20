package tokens

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"
	"time"

	"github.com/redis/go-redis/v9"
)

// Redis структура:
// tokens:all                SET  — токени без фільтру (слухають усі регіони)
// tokens:oblast:{uid}       SET  — токени для конкретного регіону
// token:meta:{token}        HASH — {platform, registered_at, watched_oblasts (JSON)}

type Store struct {
	rdb *redis.Client
}

func NewStore(rdb *redis.Client) *Store {
	return &Store{rdb: rdb}
}

// Register реєструє токен з масивом областей.
// watchedOblasts == [] → підписка на всі регіони (tokens:all)
// watchedOblasts != [] → підписка тільки на перелічені (tokens:oblast:{uid})
func (s *Store) Register(ctx context.Context, token, platform string, watchedOblasts []string) error {
	// Видаляємо старі підписки перш ніж додати нові
	if err := s.removeFromAllSets(ctx, token); err != nil {
		return fmt.Errorf("cleanup old subscriptions: %w", err)
	}

	watchedJSON, err := json.Marshal(watchedOblasts)
	if err != nil {
		return fmt.Errorf("marshal watched_oblasts: %w", err)
	}

	pipe := s.rdb.Pipeline()

	// Зберігаємо метадані
	pipe.HSet(ctx, metaKey(token), map[string]any{
		"platform":        platform,
		"registered_at":  time.Now().UTC().Format(time.RFC3339),
		"watched_oblasts": string(watchedJSON),
	})

	// Додаємо до відповідних SET-ів
	if len(watchedOblasts) == 0 {
		pipe.SAdd(ctx, "tokens:all", token)
	} else {
		for _, uid := range watchedOblasts {
			pipe.SAdd(ctx, oblastKey(uid), token)
		}
	}

	_, err = pipe.Exec(ctx)
	return err
}

// Unregister видаляє токен з усіх підписок.
func (s *Store) Unregister(ctx context.Context, token string) error {
	if err := s.removeFromAllSets(ctx, token); err != nil {
		return err
	}
	return s.rdb.Del(ctx, metaKey(token)).Err()
}

// GetTokensForOblast повертає всі токени, які мають отримати push для даного регіону:
// tokens:all + tokens:oblast:{uid} + tokens:oblast:{lowerTitle}
// Третій ключ потрібен для сумісності з мобільним клієнтом, який реєструє токени
// по нормалізованій назві (наприклад, "луганська") замість числового uid ("16").
func (s *Store) GetTokensForOblast(ctx context.Context, oblastUID, oblastTitle string) ([]string, error) {
	keys := []string{"tokens:all", oblastKey(oblastUID)}
	if oblastTitle != "" {
		keys = append(keys, oblastKey(strings.ToLower(oblastTitle)))
	}
	result, err := s.rdb.SUnion(ctx, keys...).Result()
	if err != nil {
		return nil, fmt.Errorf("sunion tokens for %s: %w", oblastUID, err)
	}
	return result, nil
}

// removeFromAllSets читає метадані токена і видаляє його з усіх SET-ів.
func (s *Store) removeFromAllSets(ctx context.Context, token string) error {
	watched, err := s.rdb.HGet(ctx, metaKey(token), "watched_oblasts").Result()
	if err == redis.Nil {
		return nil // токена немає — нічого робити
	}
	if err != nil {
		return fmt.Errorf("get meta: %w", err)
	}

	var oblasts []string
	if err := json.Unmarshal([]byte(watched), &oblasts); err != nil || len(oblasts) == 0 {
		// Був у tokens:all
		return s.rdb.SRem(ctx, "tokens:all", token).Err()
	}

	pipe := s.rdb.Pipeline()
	for _, uid := range oblasts {
		pipe.SRem(ctx, oblastKey(uid), token)
	}
	_, err = pipe.Exec(ctx)
	return err
}

func oblastKey(uid string) string { return "tokens:oblast:" + uid }
func metaKey(token string) string { return "token:meta:" + token }
