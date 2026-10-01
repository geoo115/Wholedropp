package database

import (
	"context"
	"database/sql"
	"fmt"
	"time"

	"github.com/buyinggroup/platform/internal/config"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/jackc/pgx/v5/stdlib"
)

// PostgresDB wraps the connection pool
type PostgresDB struct {
	Pool  *pgxpool.Pool
	sqlDB *sql.DB // Standard library sql.DB for compatibility
}

// NewPostgresDB creates a new database connection pool
func NewPostgresDB(cfg config.DatabaseConfig) (*PostgresDB, error) {
	poolConfig, err := pgxpool.ParseConfig(cfg.URL)
	if err != nil {
		return nil, fmt.Errorf("failed to parse database URL: %w", err)
	}

	// Pool limits come from config (DB_MAX_CONNS etc.).
	poolConfig.MaxConns = cfg.MaxConns
	poolConfig.MinConns = cfg.MinConns
	poolConfig.MaxConnLifetime = cfg.MaxConnLifetime
	poolConfig.MaxConnIdleTime = cfg.MaxConnIdleTime
	poolConfig.HealthCheckPeriod = cfg.HealthCheck

	pool, err := pgxpool.NewWithConfig(context.Background(), poolConfig)
	if err != nil {
		return nil, fmt.Errorf("failed to create connection pool: %w", err)
	}

	// Test connection with retries to handle transient DNS/network readiness (useful in container orchestration)
	for attempt := 1; attempt <= 10; attempt++ {
		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		if err = pool.Ping(ctx); err == nil {
			cancel()
			break
		}
		cancel()
		// Last attempt: return the error
		if attempt == 10 {
			return nil, fmt.Errorf("failed to ping database: %w", err)
		}
		// Exponential backoff-ish
		time.Sleep(time.Duration(attempt) * time.Second)
	}

	// Create stdlib sql.DB for backward compatibility
	sqlDB := stdlib.OpenDBFromPool(pool)

	return &PostgresDB{Pool: pool, sqlDB: sqlDB}, nil
}

// Close closes the database connection pool
func (db *PostgresDB) Close() {
	if db.sqlDB != nil {
		db.sqlDB.Close()
	}
	db.Pool.Close()
}

// DB returns a standard *sql.DB for use with database/sql compatible code
func (db *PostgresDB) DB() *sql.DB {
	return db.sqlDB
}
