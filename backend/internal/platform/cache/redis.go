package cache

import (
	"context"
	"fmt"
	"time"

	"sync/atomic"

	"github.com/buyinggroup/platform/internal/config"
	"github.com/redis/go-redis/v9"
)

// RedisCache wraps the Redis client
type RedisCache struct {
	Client *redis.Client
	hits   uint64
	misses uint64
}

// NewRedisCache creates a new Redis connection
func NewRedisCache(cfg config.RedisConfig) (*RedisCache, error) {
	addr := fmt.Sprintf("%s:%s", cfg.Host, cfg.Port)
	client := redis.NewClient(&redis.Options{
		Addr:     addr,
		Password: cfg.Password,
		DB:       cfg.DB,
	})

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	if err := client.Ping(ctx).Err(); err != nil {
		return nil, fmt.Errorf("failed to connect to redis: %w", err)
	}

	return &RedisCache{Client: client}, nil
}

// Get retrieves a value from Redis
func (r *RedisCache) Get(ctx context.Context, key string) (string, error) {
	val, err := r.Client.Get(ctx, key).Result()
	if err == redis.Nil {
		atomic.AddUint64(&r.misses, 1)
		return "", err
	} else if err != nil {
		return "", err
	}
	atomic.AddUint64(&r.hits, 1)
	return val, nil
}

// Set sets a value in Redis with TTL
func (r *RedisCache) Set(ctx context.Context, key string, value interface{}, expiration time.Duration) error {
	return r.Client.Set(ctx, key, value, expiration).Err()
}

// Del deletes a value from Redis
func (r *RedisCache) Del(ctx context.Context, key string) error {
	return r.Client.Del(ctx, key).Err()
}

// Close closes the Redis connection
func (r *RedisCache) Close() error {
	return r.Client.Close()
}

// GetStats returns cache statistics
func (r *RedisCache) GetStats() map[string]uint64 {
	return map[string]uint64{
		"hits":   atomic.LoadUint64(&r.hits),
		"misses": atomic.LoadUint64(&r.misses),
	}
}
