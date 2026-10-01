.PHONY: migrate-up migrate-down migrate-force migrate-version

migrate-up:
	go run cmd/migrate/main.go up

migrate-down:
	go run cmd/migrate/main.go down

migrate-force:
	@if [ -z "$(VERSION)" ]; then echo "VERSION is required (e.g. make migrate-force VERSION=8)"; exit 1; fi
	go run cmd/migrate/main.go force $(VERSION)

migrate-version:
	go run cmd/migrate/main.go version
