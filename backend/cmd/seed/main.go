package main

import (
	"log"
	"os"
	"time"

	"github.com/buyinggroup/platform/internal/config"
	"github.com/buyinggroup/platform/internal/platform/database"
	"github.com/joho/godotenv"
)

func main() {
	log.Println("Starting seeder...")

	// Load .env
	if err := godotenv.Load(".env"); err != nil {
		log.Println("Warning: .env not found in current dir")
	}

	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		// Hardcode fallback from what we know
		dbURL = devDatabaseURL()
		log.Printf("DATABASE_URL not set, using fallback: %s\n", dbURL)
	}

	log.Println("Connecting to database...")
	dbConfig := config.DatabaseConfig{
		URL:             dbURL,
		MaxConns:        10,
		MinConns:        2,
		MaxConnLifetime: time.Hour,
		HealthCheck:     1 * time.Minute,
	}
	db, err := database.NewPostgresDB(dbConfig)
	if err != nil {
		log.Fatalf("Failed to connect to database: %v", err)
	}
	defer db.Close()

	seedPath := envOr("SEED_FILE", "backend/database/seed_data.sql")
	log.Printf("Reading seed file: %s\n", seedPath)

	content, err := os.ReadFile(seedPath)
	if err != nil {
		log.Fatalf("Failed to read seed file: %v", err)
	}

	log.Println("Executing SQL script...")

	// Execute
	_, err = db.DB().Exec(string(content))
	if err != nil {
		log.Fatalf("Failed to execute seed script: %v", err)
	}

	log.Println("Seed data executed successfully!")
}

// devDatabaseURL builds a LOCAL-ONLY dev database URL from environment.
// Defaults match docker-compose dev settings; override with DATABASE_URL
// or DB_* vars. Never use these defaults outside local development.
func devDatabaseURL() string {
	if v := os.Getenv("DATABASE_URL"); v != "" {
		return v
	}
	user := envOr("DB_USER", "usr")
	pass := envOr("DB_PASSWORD", "changeme")
	host := envOr("DB_HOST", "localhost")
	port := envOr("DB_PORT", "5435")
	name := envOr("DB_NAME", "buyinggroup")
	return "postgres://" + user + ":" + pass + "@" + host + ":" + port + "/" + name + "?sslmode=disable"
}

func envOr(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}
