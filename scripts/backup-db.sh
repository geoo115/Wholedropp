#!/usr/bin/env bash
# backup-db.sh — timestamped pg_dump of the platform database with retention.
# Usage: DB_HOST=... DB_PORT=... DB_USER=... DB_PASSWORD=... DB_NAME=... \
#        BACKUP_DIR=/var/backups/wholedropp RETENTION_DAYS=14 ./scripts/backup-db.sh
set -euo pipefail

: "${DB_HOST:?Set DB_HOST}"
: "${DB_PORT:=5432}"
: "${DB_USER:?Set DB_USER}"
: "${DB_PASSWORD:?Set DB_PASSWORD}"
: "${DB_NAME:?Set DB_NAME}"
BACKUP_DIR="${BACKUP_DIR:-./backups}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"

mkdir -p "$BACKUP_DIR"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
OUT="$BACKUP_DIR/${DB_NAME}_${STAMP}.dump"

DUMP_ARGS=(--format=custom --compress=9 --no-owner)
if [[ -n "${DB_CONTAINER:-}" ]]; then
  # Same-image tools via docker exec: guarantees client/server version match.
  docker exec -i -e PGPASSWORD="$DB_PASSWORD" "$DB_CONTAINER" \
    pg_dump -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" "${DUMP_ARGS[@]}" "$DB_NAME" > "$OUT"
else
  export PGPASSWORD="$DB_PASSWORD"
  pg_dump -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" \
    "${DUMP_ARGS[@]}" --file="$OUT" "$DB_NAME"
fi

# Verify the dump is restorable (header check, no partial file accepted)
pg_restore --list "$OUT" > /dev/null

# Retention prune
find "$BACKUP_DIR" -name "${DB_NAME}_*.dump" -mtime +"$RETENTION_DAYS" -delete

echo "Backup OK: $OUT ($(du -h "$OUT" | cut -f1))"
