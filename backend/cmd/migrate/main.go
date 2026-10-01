package main

import (
	"fmt"
	"log"
	"os"
	"strconv"

	"github.com/golang-migrate/migrate/v4"
	_ "github.com/golang-migrate/migrate/v4/database/postgres"
	_ "github.com/golang-migrate/migrate/v4/source/file"
	"github.com/joho/godotenv"
)

func main() {
	// Try loading .env from various locations
	_ = godotenv.Load(".env")
	_ = godotenv.Load("../.env")
	_ = godotenv.Load("../../.env")

	if len(os.Args) < 2 {
		log.Fatal("Usage: migrate <command> [args]")
	}

	command := os.Args[1]
	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		fmt.Println("DATABASE_URL environment variable is required")
		os.Exit(1)
	}

	// Source URL (file system)
	// Works from the backend directory or one level below it.
	// We'll try to find the migrations directory
	sourceURL := "file://database/migrations"
	if _, err := os.Stat("database/migrations"); os.IsNotExist(err) {
		if _, err := os.Stat("../database/migrations"); err == nil {
			sourceURL = "file://../database/migrations"
		} else {
			fmt.Println("Could not find database/migrations directory")
			os.Exit(1)
		}
	}

	m, err := migrate.New(sourceURL, dbURL)
	if err != nil {
		fmt.Printf("Failed to create migrate instance: %v\n", err)
		os.Exit(1)
	}

	switch command {
	case "up":
		if err := m.Up(); err != nil && err != migrate.ErrNoChange {
			fmt.Printf("Up failed: %v\n", err)
			os.Exit(1)
		}
		fmt.Println("Migration up completed")

	case "down":
		if err := m.Down(); err != nil && err != migrate.ErrNoChange {
			log.Fatalf("Down failed: %v", err)
		}
		log.Println("Migration down completed")

	case "force":
		if len(os.Args) < 3 {
			log.Fatal("Usage: migrate force <version>")
		}
		version, err := strconv.Atoi(os.Args[2])
		if err != nil {
			log.Fatalf("Invalid version: %v", err)
		}
		if err := m.Force(version); err != nil {
			log.Fatalf("Force failed: %v", err)
		}
		log.Printf("Forced version to %d", version)

	case "version":
		version, dirty, err := m.Version()
		if err != nil && err != migrate.ErrNilVersion {
			log.Fatalf("Version failed: %v", err)
		}
		if err == migrate.ErrNilVersion {
			log.Println("No migration applied")
		} else {
			log.Printf("Version: %d, Dirty: %v", version, dirty)
		}

	default:
		log.Fatalf("Unknown command: %s", command)
	}
}
