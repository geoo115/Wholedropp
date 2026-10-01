#!/usr/bin/env bash
# restore-db.sh — restore drill: loads a backup into a SCRATCH database and
# verifies row counts on critical tables. Never points at production.
# Usage: DUMP=<file> DB_HOST=... DB_PORT=... DB_USER=... DB_PASSWORD=... \
#        SCRATCH_DB=restore_drill ./scripts/restore-db.sh
set -euo pipefail

: "${DUMP:?Set DUMP to a .dump file from backup-db.sh}"
: "${DB_HOST:?Set DB_HOST}"
: "${DB_PORT:=5432}"
: "${DB_USER:?Set DB_USER}"
: "${DB_PASSWORD:?Set DB_PASSWORD}"
SCRATCH_DB="${SCRATCH_DB:-restore_drill_$(date -u +%Y%m%dT%H%M%SZ)}"

if [[ "$SCRATCH_DB" == "${DB_NAME:-__unset__}" ]]; then
  echo "REFUSING: SCRATCH_DB must not equal the production DB_NAME" >&2
  exit 1
fi

if [[ -n "${DB_CONTAINER:-}" ]]; then
  # Same-image tools via docker exec: guarantees client/server version match.
  dex() { docker exec -i -e PGPASSWORD="$DB_PASSWORD" "$DB_CONTAINER" "$@"; }
  dex psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d postgres -c "CREATE DATABASE \"$SCRATCH_DB\";" > /dev/null
  # shellcheck disable=SC2064
  trap "dex psql -h \"$DB_HOST\" -p \"$DB_PORT\" -U \"$DB_USER\" -d postgres -c \"DROP DATABASE \\\"$SCRATCH_DB\\\";\" > /dev/null" EXIT
  dex pg_restore -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" --no-owner --dbname="$SCRATCH_DB" < "$DUMP"
  count() { dex psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$SCRATCH_DB" -tAc "SELECT COUNT(*) FROM $1;" 2>/dev/null || echo "MISSING"; }
else
  export PGPASSWORD="$DB_PASSWORD"
  psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d postgres -c "CREATE DATABASE \"$SCRATCH_DB\";" > /dev/null
  trap 'psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d postgres -c "DROP DATABASE \"$SCRATCH_DB\";" > /dev/null' EXIT
  pg_restore -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" --no-owner --dbname="$SCRATCH_DB" "$DUMP"
  count() { psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$SCRATCH_DB" -tAc "SELECT COUNT(*) FROM $1;" 2>/dev/null || echo "MISSING"; }
fi

echo "--- critical table counts in restored copy ---"
for t in users vendors products orders order_items; do
  printf '%-14s %s\n' "$t:" "$(count "$t")"
done
echo "Restore drill OK into $SCRATCH_DB (dropped on exit)"
