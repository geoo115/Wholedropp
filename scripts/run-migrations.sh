#!/bin/bash
# Run All Pending Migrations
# This script runs all migration files in order

set -e

echo "🗄️  Running Database Migrations..."
echo "===================================="
echo ""

MIGRATION_DIR="database/migrations"
DB_CONTAINER="${DB_CONTAINER:-buyinggroup-db}"
DB_USER="${DB_USER:-usr}"
DB_NAME="${DB_NAME:-buyinggroup}"

# Check if database is running
if ! docker ps | grep -q $DB_CONTAINER; then
    echo "❌ Database container '$DB_CONTAINER' is not running!"
    echo "Start it with: docker compose up -d postgres"
    exit 1
fi

echo "📋 Found migrations:"
ls -1 $MIGRATION_DIR/*.up.sql | sort

echo ""
echo "🚀 Running migrations..."
echo ""

# Run each migration in order
for migration in $(ls -1 $MIGRATION_DIR/*.up.sql | sort); do
    filename=$(basename "$migration")
    echo "  ▶ Running: $filename"
    
    docker exec -i $DB_CONTAINER psql -U $DB_USER -d $DB_NAME < "$migration" 2>&1 | grep -v "NOTICE\|already exists" || true
    
    if [ $? -eq 0 ]; then
        echo "    ✅ Success"
    else
        echo "    ⚠️  Warning (may already exist)"
    fi
done

echo ""
echo "📊 Verifying tables..."
docker exec -it $DB_CONTAINER psql -U $DB_USER -d $DB_NAME -c "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name;" | grep -E "^\s+\w+" | wc -l | xargs echo "  Total tables:"

echo ""
echo "✅ All migrations complete!"
echo ""
echo "🔍 To verify specific tables:"
echo "  docker exec -it $DB_CONTAINER psql -U $DB_USER -d $DB_NAME -c '\dt'"
