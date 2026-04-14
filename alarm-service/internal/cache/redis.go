package cache

import (
	"context"
	"encoding/json"
	"fmt"
	"time"

	"github.com/oblasti/alarm-service/internal/model"
	"github.com/redis/go-redis/v9"
)

const (
	keyPrefix       = "alarm:state:"
	keyAll          = "alarm:state:all"
	keyAllDistricts = "alarm:districts:all"
	stateTTL        = 5 * time.Minute
	allStateTTL     = 60 * time.Second
)

type AlarmCache interface {
	GetStatus(ctx context.Context, oblastUID string) (*model.RegionStatus, error)
	GetAllStatuses(ctx context.Context) ([]model.RegionStatus, error)
	SetAllStatuses(ctx context.Context, statuses map[string]model.RegionStatus) error
	GetAllDistricts(ctx context.Context) ([]model.DistrictStatus, error)
	SetAllDistricts(ctx context.Context, districts []model.DistrictStatus) error
}

type RedisCache struct {
	rdb *redis.Client
}

func NewRedisCache(addr, password string) (*RedisCache, error) {
	rdb := redis.NewClient(&redis.Options{
		Addr:     addr,
		Password: password,
		DB:       0,
	})
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	if err := rdb.Ping(ctx).Err(); err != nil {
		return nil, fmt.Errorf("redis ping: %w", err)
	}
	return &RedisCache{rdb: rdb}, nil
}

func (c *RedisCache) GetStatus(ctx context.Context, oblastUID string) (*model.RegionStatus, error) {
	key := keyPrefix + oblastUID
	raw, err := c.rdb.Get(ctx, key).Bytes()
	if err == redis.Nil {
		return &model.RegionStatus{OblastUID: oblastUID, Active: false, UpdatedAt: time.Now()}, nil
	}
	if err != nil {
		return nil, fmt.Errorf("redis get %s: %w", key, err)
	}

	var status model.RegionStatus
	if err := json.Unmarshal(raw, &status); err != nil {
		return nil, fmt.Errorf("unmarshal: %w", err)
	}
	return &status, nil
}

func (c *RedisCache) GetAllStatuses(ctx context.Context) ([]model.RegionStatus, error) {
	raw, err := c.rdb.Get(ctx, keyAll).Bytes()
	if err == redis.Nil {
		return []model.RegionStatus{}, nil
	}
	if err != nil {
		return nil, fmt.Errorf("redis get all: %w", err)
	}

	var statuses []model.RegionStatus
	if err := json.Unmarshal(raw, &statuses); err != nil {
		return nil, fmt.Errorf("unmarshal all: %w", err)
	}
	return statuses, nil
}

func (c *RedisCache) SetAllStatuses(ctx context.Context, statusMap map[string]model.RegionStatus) error {
	pipe := c.rdb.Pipeline()

	all := make([]model.RegionStatus, 0, len(statusMap))
	for oblastUID, status := range statusMap {
		data, err := json.Marshal(status)
		if err != nil {
			continue
		}
		pipe.Set(ctx, keyPrefix+oblastUID, data, stateTTL)
		all = append(all, status)
	}

	allData, err := json.Marshal(all)
	if err != nil {
		return fmt.Errorf("marshal all: %w", err)
	}
	pipe.Set(ctx, keyAll, allData, allStateTTL)

	_, err = pipe.Exec(ctx)
	return err
}

func (c *RedisCache) GetAllDistricts(ctx context.Context) ([]model.DistrictStatus, error) {
	raw, err := c.rdb.Get(ctx, keyAllDistricts).Bytes()
	if err == redis.Nil {
		return []model.DistrictStatus{}, nil
	}
	if err != nil {
		return nil, fmt.Errorf("redis get districts: %w", err)
	}
	var districts []model.DistrictStatus
	if err := json.Unmarshal(raw, &districts); err != nil {
		return nil, fmt.Errorf("unmarshal districts: %w", err)
	}
	return districts, nil
}

func (c *RedisCache) SetAllDistricts(ctx context.Context, districts []model.DistrictStatus) error {
	data, err := json.Marshal(districts)
	if err != nil {
		return fmt.Errorf("marshal districts: %w", err)
	}
	return c.rdb.Set(ctx, keyAllDistricts, data, allStateTTL).Err()
}

func (c *RedisCache) Client() *redis.Client {
	return c.rdb
}
