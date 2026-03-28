package geojson

import (
	"context"
	"crypto/md5"
	"fmt"
	"sync"
	"time"
)

type CachedBundle struct {
	Data      []byte
	ETag      string
	CachedAt  time.Time
	TTL       time.Duration
}

// Fetcher — функція що повертає свіжий GeoJSON з БД
type Fetcher func(ctx context.Context) ([]byte, error)

// Cache — in-memory кеш GeoJSON бандлу
type Cache struct {
	mu      sync.RWMutex
	bundle  *CachedBundle
	ttl     time.Duration
	fetcher Fetcher
}

func NewCache(ttl time.Duration, fetcher Fetcher) *Cache {
	return &Cache{ttl: ttl, fetcher: fetcher}
}

func (c *Cache) Get(ctx context.Context) (*CachedBundle, error) {
	c.mu.RLock()
	if c.bundle != nil && time.Since(c.bundle.CachedAt) < c.ttl {
		b := c.bundle
		c.mu.RUnlock()
		return b, nil
	}
	c.mu.RUnlock()

	// Оновлюємо кеш
	c.mu.Lock()
	defer c.mu.Unlock()

	// Double-check після отримання write lock
	if c.bundle != nil && time.Since(c.bundle.CachedAt) < c.ttl {
		return c.bundle, nil
	}

	data, err := c.fetcher(ctx)
	if err != nil {
		if c.bundle != nil {
			// Повертаємо старий кеш якщо БД недоступна
			return c.bundle, nil
		}
		return nil, fmt.Errorf("fetch geojson: %w", err)
	}

	etag := fmt.Sprintf(`"%x"`, md5.Sum(data))
	c.bundle = &CachedBundle{
		Data:     data,
		ETag:     etag,
		CachedAt: time.Now(),
		TTL:      c.ttl,
	}
	return c.bundle, nil
}
