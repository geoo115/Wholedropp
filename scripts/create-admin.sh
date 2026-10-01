#!/bin/bash
# Create Admin User Script
# This script creates an admin account for accessing the admin dashboard

set -e

echo "🔐 Creating Admin Account..."
echo "================================"
echo ""

: "${ADMIN_PASSWORD_HASH:?Set ADMIN_PASSWORD_HASH to a bcrypt hash before running this script}"

# Admin credentials
ADMIN_EMAIL="${ADMIN_EMAIL:-admin@wholedropp.com}"
ADMIN_BUSINESS_NAME="${ADMIN_BUSINESS_NAME:-Wholedropp Admin}"
ADMIN_PHONE="${ADMIN_PHONE:-+447700900000}"

echo "📝 Admin Details:"
echo "  Email: $ADMIN_EMAIL"
echo "  Role: admin"
echo ""

# Check if admin already exists
EXISTING_ADMIN=$(docker exec -i buyinggroup-db psql -U usr -d buyinggroup -t -c "SELECT COUNT(*) FROM users WHERE email = '$ADMIN_EMAIL';")

if [ "$EXISTING_ADMIN" -gt 0 ]; then
    echo "⚠️  Admin user already exists!"
    echo ""
    echo "To reset password, run:"
    echo "docker exec -it buyinggroup-db psql -U usr -d buyinggroup -c \"UPDATE users SET password_hash = '<bcrypt hash>' WHERE email = '$ADMIN_EMAIL';\""
    exit 0
fi

# Create admin user
echo "Creating admin user in database..."
docker exec -i buyinggroup-db psql -U usr -d buyinggroup <<EOF
INSERT INTO users (
    email,
    password_hash,
    role,
    business_name,
    owner_name,
    phone,
    verification_status,
    created_at
) VALUES (
    '$ADMIN_EMAIL',
    '$ADMIN_PASSWORD_HASH',
    'admin',
    '$ADMIN_BUSINESS_NAME',
    'Admin User',
    '$ADMIN_PHONE',
    'verified',
    NOW()
);
EOF

if [ $? -eq 0 ]; then
    echo "✅ Admin user created successfully!"
    echo ""
    echo "📋 Login Credentials:"
    echo "  URL: http://localhost:3000/auth/login"
    echo "  Email: $ADMIN_EMAIL"
    echo ""
    echo "🎯 After login, you can access:"
    echo "  - Admin Dashboard: /dashboard/admin"
    echo "  - User Management: /dashboard/admin/users"
    echo "  - Vendor Management: /dashboard/admin/vendors"
    echo "  - Order Management: /dashboard/admin/orders"
    echo ""
else
    echo "❌ Failed to create admin user"
    exit 1
fi
