#!/bin/bash
# Quick Start Script for Accounting System Phase 1
# Run this script to set up the accounting system

set -e  # Exit on error

echo "🚀 Accounting System Phase 1 Setup"
echo "===================================="
echo ""

# Step 1: Run database migration
echo "📊 Step 1: Running database migration..."
docker exec -i buyinggroup-db psql -U usr -d buyinggroup < database/migrations/000009_accounting_expenses.up.sql

if [ $? -eq 0 ]; then
    echo "✅ Migration completed successfully"
else
    echo "❌ Migration failed. Please check the error above."
    exit 1
fi

echo ""

# Step 2: Verify tables created
echo "🔍 Step 2: Verifying tables..."
docker exec -it buyinggroup-db psql -U usr -d buyinggroup -c "\dt expenses" | grep expenses
docker exec -it buyinggroup-db psql -U usr -d buyinggroup -c "SELECT COUNT(*) FROM expense_categories;" | grep -E "[0-9]+"

echo "✅ Tables verified"
echo ""

# Step 3: Rebuild backend (to include new routes)
echo "🔨 Step 3: Rebuilding backend..."
docker compose down backend
docker compose up -d --build backend

echo "✅ Backend rebuilt"
echo ""

# Step 4: Rebuild frontend
echo "🎨 Step 4: Rebuilding frontend..."
docker compose down frontend
docker compose up -d --build frontend

echo "✅ Frontend rebuilt"
echo ""

# Step 5: Check services are running
echo "🏥 Step 5: Health check..."
sleep 3
curl -f http://localhost:8080/health || echo "⚠️  Backend not responding yet (may take a few seconds)"
curl -f http://localhost:3000 || echo "⚠️  Frontend not responding yet (may take a few seconds)"

echo ""
echo "✅ Setup complete!"
echo ""
echo "📝 Next steps:"
echo "1. Login to http://localhost:3000"
echo "2. Navigate to /dashboard/accounting"
echo "3. Click 'Add Expense' to create your first expense"
echo ""
echo "🧪 Test the API:"
echo "curl http://localhost:8080/api/v1/accounting/categories -H 'Authorization: Bearer YOUR_TOKEN'" # gitleaks:allow (placeholder)
echo ""
