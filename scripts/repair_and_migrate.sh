#!/usr/bin/env bash
set -euo pipefail

# repair_and_migrate.sh
# Safe helper to recover postgres, run DB migrations, and restart services for production compose
# Usage: ./scripts/repair_and_migrate.sh [--compose-file docker-compose.prod.yml]

COMPOSE_FILE=${1:-docker-compose.prod.yml}
if [ ! -f "$COMPOSE_FILE" ]; then
  echo "Compose file '$COMPOSE_FILE' not found, falling back to docker-compose.yml"
  COMPOSE_FILE=docker-compose.yml
fi

echo "Using compose file: $COMPOSE_FILE"

# Choose compose command
if command -v docker >/dev/null 2>&1 && docker compose version >/dev/null 2>&1; then
  DC=(docker compose -f "$COMPOSE_FILE")
elif command -v docker-compose >/dev/null 2>&1; then
  DC=(docker-compose -f "$COMPOSE_FILE")
else
  echo "ERROR: neither 'docker compose' nor 'docker-compose' found. Install Docker Compose v2 or docker-compose." >&2
  exit 1
fi

# Helper to run compose commands
run_dc() { "${DC[@]}" "$@"; }

echo "== Inspecting existing containers =="
# Show any existing compose-managed containers
"${DC[@]}" ps || true

# Attempt to remove stale postgres container entries
echo "== Cleaning up stale postgres containers =="
# Try to remove by common names
docker rm -f b2b_deploy_postgres_1 2>/dev/null || true
docker rm -f buyinggroup-db 2>/dev/null || true

# Remove any container labeled as service=postgres for this compose project
for cid in $(docker ps -a --filter "label=com.docker.compose.service=postgres" --format '{{.ID}}'); do
  echo "Removing container $cid (compose-labeled postgres)"
  docker rm -f "$cid" || true
done

# Try to bring up postgres using compose
echo "== Bringing up postgres via compose =="
if run_dc up -d postgres; then
  echo "Compose started postgres"
else
  echo "Compose failed to start postgres. Trying to start a standalone postgres attached to the compose network as fallback."

  # Determine network (try project_default then fallback to any matching project network)
  PROJ_NETWORK="$(basename "$PWD")_default"
  if ! docker network ls --format '{{.Name}}' | grep -qx "$PROJ_NETWORK"; then
    echo "Project network $PROJ_NETWORK not found. Looking for any network containing 'b2b'"
    PROJ_NETWORK=$(docker network ls --format '{{.Name}}' | grep -i b2b | head -n1 || true)
  fi
  if [ -z "$PROJ_NETWORK" ]; then
    echo "No suitable compose network found; using bridge"
    PROJ_NETWORK=bridge
  fi
  echo "Using network: $PROJ_NETWORK"

  # Start a postgres container used for recovery (non-destructive name)
  docker rm -f buyinggroup-db 2>/dev/null || true
  docker run -d --name buyinggroup-db --network "$PROJ_NETWORK" \
    -e POSTGRES_USER="${DB_USER:-usr}" \
    -e POSTGRES_PASSWORD="${DB_PASSWORD:?set DB_PASSWORD}" \
    -e POSTGRES_DB="${DB_NAME:-buyinggroup}" \
    -v postgres_data:/var/lib/postgresql/data \
    postgres:16-alpine
fi

# Find running postgres container name
db_container=""
if docker ps --filter "name=buyinggroup-db" --format '{{.Names}}' | grep -q .; then
  db_container=$(docker ps --filter "name=buyinggroup-db" --format '{{.Names}}' | head -n1)
else
  db_container=$(docker ps --filter "label=com.docker.compose.service=postgres" --format '{{.Names}}' | head -n1 || true)
fi

if [ -z "$db_container" ]; then
  echo "ERROR: Could not find a running postgres container" >&2
  docker ps -a
  exit 1
fi

echo "Found DB container: $db_container"

# Wait for postgres readiness
echo "Waiting for Postgres to accept connections..."
tries=0
max_tries=60
until docker exec -i "$db_container" pg_isready -U "${DB_USER:-usr}" -d "${DB_NAME:-buyinggroup}" >/dev/null 2>&1 || [ "$tries" -ge "$max_tries" ]; do
  tries=$((tries+1))
  echo "  waiting... ($tries/$max_tries)"
  sleep 2
done
if [ "$tries" -ge "$max_tries" ]; then
  echo "Postgres didn't become ready in time" >&2
  docker logs "$db_container" --tail 50
  exit 1
fi

echo "Postgres is ready"

# Run migrations using the repository script if present
if [ -x ./scripts/run-migrations.sh ]; then
  echo "== Running migrations =="
  DB_CONTAINER="$db_container" ./scripts/run-migrations.sh
else
  echo "Migration script ./scripts/run-migrations.sh not found or not executable. Skipping migrations." >&2
fi

# Restart services (prefer compose)
echo "== Restarting API and web services =="
if run_dc restart api web; then
  echo "Restarted api and web via compose"
else
  echo "Compose restart failed; trying to restart known containers by name"
  docker restart b2b_deploy_api_1 b2b_deploy_web_1 || true
fi

# Show final status and a tail of API logs
echo "== Final status =="
run_dc ps || docker ps --filter "name=b2b_deploy" || true

echo "Tail of API logs (last 200 lines):"
if docker ps --filter "name=b2b_deploy_api_1" --format '{{.Names}}' | grep -q .; then
  docker logs --tail 200 b2b_deploy_api_1 || true
else
  # try to show compose-labeled api logs
  apicont=$(docker ps --filter "label=com.docker.compose.service=api" --format '{{.Names}}' | head -n1 || true)
  if [ -n "$apicont" ]; then
    docker logs --tail 200 "$apicont" || true
  fi
fi

echo "Done. If issues remain, copy the log output and share it for further diagnosis."
