-- ============================================
-- SEED DATA FOR B2B GROCERY PLATFORM
-- ============================================
-- Run this after schema.sql to populate initial data
-- psql $DATABASE_URL -f seed_data.sql

-- ============================================
-- 1. ADMIN USER
-- ============================================
-- Password: Admin@123
INSERT INTO users (
    business_name, owner_name, email, phone, role, is_admin,
    password_hash, email_verified, verification_status,
    created_at, updated_at
) VALUES (
    'Platform Admin',
    'Administrator',
    'admin@wholedropp.com',
    '+447700900000',
    'admin',
    true,
    '$2a$10$EEWjYOtNgPUHSaQyPCaUTeNIMuyXgZeoY/GERU9fjt9gj.jM9JD9i',
    true,
    'verified',
    NOW(),
    NOW()
) ON CONFLICT (email) DO UPDATE SET
    is_admin = true,
    role = 'admin';

-- ============================================
-- 2. SAMPLE VENDORS
-- ============================================
INSERT INTO vendors (
    name, contact_name, contact_email, contact_phone, address,
    commission_rate, min_order_value, delivery_radius_km, delivery_fee,
    allow_pickup, allow_delivery, status, rating, description,
    latitude, longitude, is_active, logo_url, created_at, updated_at
) VALUES
(
    'Fresh Farm Foods',
    'James Wilson',
    'james@freshfarm.co.uk',
    '+447700100001',
    '123 Farm Lane, Manchester M1 1AA',
    5.00, 50.00, 25, 5.99,
    true, true, 'active', 4.9,
    'Premium organic produce and dairy products sourced directly from UK farms.',
    53.4808, -2.2426, true,
    'https://images.unsplash.com/photo-1595855709915-d7b5b6302789?auto=format&fit=crop&w=200&q=80',
    NOW(), NOW()
),
(
    'Metro Wholesale',
    'Sarah Johnson',
    'sarah@metrowholesale.co.uk',
    '+447700100002',
    '456 Industrial Estate, London E1 2BB',
    4.50, 75.00, 30, 7.99,
    true, true, 'active', 4.7,
    'Your one-stop shop for beverages, snacks, and household essentials at wholesale prices.',
    51.5074, -0.1278, true,
    'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=200&q=80',
    NOW(), NOW()
),
(
    'Ocean Catch Seafood',
    'Mike Thompson',
    'mike@oceancatch.co.uk',
    '+447700100003',
    '789 Harbor Road, Bristol BS1 3CC',
    6.00, 100.00, 20, 9.99,
    false, true, 'active', 4.8,
    'Fresh and frozen seafood delivered directly from sustainable fisheries.',
    51.4545, -2.5879, true,
    'https://images.unsplash.com/photo-1615141982880-19ed7e6656fa?auto=format&fit=crop&w=200&q=80',
    NOW(), NOW()
),
(
    'Bakers Best Supplies',
    'Emma Brown',
    'emma@bakersbest.co.uk',
    '+447700100004',
    '321 High Street, Birmingham B2 4DD',
    5.50, 40.00, 15, 4.99,
    true, true, 'active', 4.6,
    'Professional baking ingredients, equipment, and packaging for bakeries and cafes.',
    52.4862, -1.8904, true,
    'https://images.unsplash.com/photo-1517433670267-08bbd4be890f?auto=format&fit=crop&w=200&q=80',
    NOW(), NOW()
),
(
    'Green Valley Organics',
    'David Green',
    'david@greenvalley.co.uk',
    '+447700100005',
    '555 Orchard Way, Devon EX1 5EE',
    5.00, 60.00, 35, 6.99,
    true, true, 'active', 4.9,
    'Certified organic fruits, vegetables, and plant-based products.',
    50.7184, -3.5339, true,
    'https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=200&q=80',
    NOW(), NOW()
),
(
    'London Beverage Co.',
    'David Miller',
    'david@londonbeverage.co.uk',
    '+447700100006',
    '789 Thames Street, London SE1 2XY',
    4.00, 30.00, 15, 3.99,
    true, true, 'active', 4.6,
    'Your one-stop shop for premium beverages, from artisan coffee to soft drinks.',
    51.5074, -0.0901, true,
    'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?auto=format&fit=crop&q=80&w=200',
    NOW(), NOW()
),
(
    'CleanPro Supplies',
    'Sarah Sarahson',
    'sarah@cleanpro.co.uk',
    '+447700100007',
    '456 Clean Way, Birmingham B1 1AA',
    6.00, 20.00, 10, 2.99,
    true, false, 'active', 4.5,
    'Industrial cleaning and household supplies for businesses and homes.',
    52.4862, -1.8904, true,
    'https://images.unsplash.com/photo-1563453392212-326f5e854473?auto=format&fit=crop&q=80&w=200',
    NOW(), NOW()
)
ON CONFLICT (contact_email) DO NOTHING;

-- ============================================
-- 3. VENDOR USER ACCOUNTS
-- ============================================
-- Create user accounts for vendors (Password: Vendor@123)
-- We'll create one generic vendor account linked to Fresh Farm Foods for login testing
INSERT INTO users (
    business_name, owner_name, email, phone, role,
    password_hash, email_verified, verification_status,
    vendor_id, created_at, updated_at
)
SELECT
    v.name,
    v.contact_name,
    v.contact_email,
    v.contact_phone,
    'vendor',
    '$2a$10$sEthLJaOEnQhfR2rzd3t0OniJp5AG.x26nCBybeRai7XIBxLZvAhK',
    true,
    'verified',
    v.id,
    NOW(),
    NOW()
FROM vendors v
ON CONFLICT (email) DO NOTHING;

-- Link vendors back to their user accounts
UPDATE vendors v SET user_id = u.id
FROM users u WHERE u.email = v.contact_email AND u.role = 'vendor';

-- ============================================
-- 4. DRIVER USER
-- ============================================
-- Password: Driver@123
INSERT INTO users (
    business_name, owner_name, email, phone, role,
    password_hash, email_verified, verification_status,
    created_at, updated_at
) VALUES (
    'Swift Deliveries',
    'John Driver',
    'driver@wholedropp.com',
    '+447700200001',
    'driver',
    '$2a$10$9ca6g7GH3u2YmeXMN5ORN.bwKmN5/wxtn3AsdYA4KDiohdjZwUut.',
    true,
    'verified',
    NOW(),
    NOW()
) ON CONFLICT (email) DO NOTHING;

-- Create driver profile
INSERT INTO driver_profiles (
    driver_id, vehicle_type, vehicle_plate, vehicle_capacity_kg,
    vehicle_make, vehicle_model, service_radius_km,
    license_number, created_at, updated_at
)
SELECT
    id,
    'van',
    'AB12 CDE',
    500,
    'Ford',
    'Transit',
    20,
    'DRVR123456GB',
    NOW(),
    NOW()
FROM users WHERE email = 'driver@wholedropp.com'
ON CONFLICT (driver_id) DO NOTHING;

-- ============================================
-- 5. SAMPLE BUYER USER
-- ============================================
-- Password: User@123
INSERT INTO users (
    business_name, owner_name, email, phone, role,
    password_hash, email_verified, verification_status,
    credit_limit, credit_status, address,
    latitude, longitude,
    created_at, updated_at
) VALUES (
    'Corner Shop Express',
    'Ali Khan',
    'buyer@wholedropp.com',
    '+447700300001',
    'shop_owner',
    '$2a$10$oAcCTcyhRl/2PD0SQ3IN6.cP2pVRrlvHd32qmskvSA/vjl8VBYeyW',
    true,
    'verified',
    5000.00,
    'approved',
    '99 High Street, Leeds LS1 1AA',
    53.7996, -1.5491,
    NOW(),
    NOW()
) ON CONFLICT (email) DO NOTHING;

-- Demo Users for Testing (matching mock-data.ts)
INSERT INTO users (
    business_name, owner_name, email, phone, role,
    password_hash, email_verified, verification_status,
    credit_limit, credit_status, address,
    created_at, updated_at
) VALUES (
    'Smith''s Corner Shop',
    'John Smith',
    'buyer@demo.com',
    '+447700900123',
    'buyer',
    '$2a$10$oAcCTcyhRl/2PD0SQ3IN6.cP2pVRrlvHd32qmskvSA/vjl8VBYeyW', -- User@123 (assuming same hash for demo)
    true,
    'verified',
    50000.00,
    'approved',
    '10 Demo Lane, London',
    NOW(),
    NOW()
) ON CONFLICT (email) DO NOTHING;

INSERT INTO users (
    business_name, owner_name, email, phone, role,
    password_hash, email_verified, verification_status,
    vendor_id,
    created_at, updated_at
) VALUES (
    'Fresh Farm Foods',
    'Sarah Johnson',
    'seller@demo.com',
    '+447700900456',
    'seller',
    '$2a$10$sEthLJaOEnQhfR2rzd3t0OniJp5AG.x26nCBybeRai7XIBxLZvAhK', -- Vendor@123
    true,
    'verified',
    (SELECT id FROM vendors WHERE name = 'Fresh Farm Foods'),
    NOW(),
    NOW()
) ON CONFLICT (email) DO NOTHING;

INSERT INTO users (
    business_name, owner_name, email, phone, role, is_admin,
    password_hash, email_verified, verification_status,
    created_at, updated_at
) VALUES (
    'Wholedropp Marketplace',
    'Admin User',
    'admin@demo.com',
    '+447700900789',
    'admin',
    true,
    '$2a$10$EEWjYOtNgPUHSaQyPCaUTeNIMuyXgZeoY/GERU9fjt9gj.jM9JD9i', -- Admin@123
    true,
    'verified',
    NOW(),
    NOW()
) ON CONFLICT (email) DO NOTHING;
INSERT INTO categories (name, description, sort_order, image_url) VALUES 
('Fresh Produce', 'Fruits, vegetables, and herbs', 10, 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=500&q=80'),
('Dairy & Eggs', 'Milk, cheese, eggs, and yogurt', 20, 'https://images.unsplash.com/photo-1628088062854-d1870b4553da?auto=format&fit=crop&w=500&q=80'),
('Bakery', 'Bread, pastries, and flour', 30, 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=500&q=80'),
('Meat & Poultry', 'Fresh cuts of beef, lamb, pork, and chicken', 40, 'https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?auto=format&fit=crop&w=500&q=80'),
('Seafood', 'Fresh and frozen fish and seafood', 50, 'https://images.unsplash.com/photo-1615141982880-19ed7e6656fa?auto=format&fit=crop&w=500&q=80'),
('Beverages', 'Soft drinks, juices, coffee, and tea', 60, 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=500&q=80'),
('Pantry', 'Canned goods, pasta, rice, and sauces', 70, 'https://images.unsplash.com/photo-1596568359553-a56de6970068?auto=format&fit=crop&w=500&q=80'),
('Frozen', 'Frozen meals, vegetables, and desserts', 80, 'https://images.unsplash.com/photo-1560155016-bd4879ae8f21?auto=format&fit=crop&w=500&q=80'),
('Household', 'Cleaning supplies and paper products', 90, 'https://images.unsplash.com/photo-1563453392212-326f5e854473?auto=format&fit=crop&w=500&q=80')
ON CONFLICT (name) DO NOTHING;

-- ============================================
-- 7. PRODUCTS
-- ============================================

-- Fresh Farm Foods products (Produce & Dairy)
INSERT INTO products (
    vendor_id, sku, name, description, category_id,
    unit_type, units_per_case, unit_price, wholesale_cost, benchmark_price,
    vat_rate, stock_qty, min_order_qty, max_order_qty,
    barcode, is_available, is_active, image_url, created_at, updated_at
)
SELECT
    v.id,
    'FFD-MILK-001',
    'Organic Whole Milk 1L x 12',
    'Fresh organic whole milk from grass-fed cows. Perfect for cafes and restaurants.',
    (SELECT id FROM categories WHERE name = 'Dairy & Eggs' LIMIT 1),
    'case', 12, 14.99, 12.00, 18.99,
    0.00, 500, 1, 50,
    '5000112637001', true, true,
    'https://images.unsplash.com/photo-1563636619-e9143da7973b?auto=format&fit=crop&w=800&q=80',
    NOW(), NOW()
FROM vendors v WHERE v.name = 'Fresh Farm Foods'
ON CONFLICT (sku) DO NOTHING;

INSERT INTO products (
    vendor_id, sku, name, description, category_id,
    unit_type, units_per_case, unit_price, wholesale_cost, benchmark_price,
    vat_rate, stock_qty, min_order_qty, max_order_qty,
    barcode, is_available, is_active, image_url, created_at, updated_at
)
SELECT
    v.id,
    'FFD-CHEESE-001',
    'Mature Cheddar Block 2.5kg',
    'Aged 12 months mature cheddar cheese. Ideal for restaurants and delis.',
    (SELECT id FROM categories WHERE name = 'Dairy & Eggs' LIMIT 1),
    'each', 1, 22.50, 18.00, 29.99,
    0.00, 80, 2, 20,
    '5000112637002', true, true,
    'https://images.unsplash.com/photo-1618167297247-7c7c151d33cc?auto=format&fit=crop&w=800&q=80',
    NOW(), NOW()
FROM vendors v WHERE v.name = 'Fresh Farm Foods'
ON CONFLICT (sku) DO NOTHING;

INSERT INTO products (
    vendor_id, sku, name, description, category_id,
    unit_type, units_per_case, unit_price, wholesale_cost, benchmark_price,
    vat_rate, stock_qty, min_order_qty, max_order_qty,
    barcode, is_available, is_active, image_url, created_at, updated_at
)
SELECT
    v.id,
    'FFD-APPLES-001',
    'Organic Gala Apples 18kg',
    'Fresh, crisp Gala apples. Case of roughly 100 apples.',
    (SELECT id FROM categories WHERE name = 'Fresh Produce' LIMIT 1),
    'box', 1, 28.00, 20.00, 35.99,
    0.00, 50, 1, 10,
    '5000112637022', true, true,
    'https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?auto=format&fit=crop&w=800&q=80',
    NOW(), NOW()
FROM vendors v WHERE v.name = 'Fresh Farm Foods'
ON CONFLICT (sku) DO NOTHING;


-- Metro Wholesale products (Beverages & Dry Goods)
INSERT INTO products (
    vendor_id, sku, name, description, category_id,
    unit_type, units_per_case, unit_price, wholesale_cost, benchmark_price,
    vat_rate, stock_qty, min_order_qty, max_order_qty,
    barcode, is_available, is_active, image_url, created_at, updated_at
)
SELECT
    v.id,
    'MW-COFFEE-001',
    'Premium Arabica Coffee Beans 1kg',
    'Medium roast Arabica coffee beans. Ideal for espresso machines.',
    (SELECT id FROM categories WHERE name = 'Beverages' LIMIT 1),
    'bag', 1, 15.99, 12.00, 24.99,
    0.00, 200, 5, 100,
    '5000112637003', true, true,
    'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?auto=format&fit=crop&w=800&q=80',
    NOW(), NOW()
FROM vendors v WHERE v.name = 'Metro Wholesale'
ON CONFLICT (sku) DO NOTHING;

INSERT INTO products (
    vendor_id, sku, name, description, category_id,
    unit_type, units_per_case, unit_price, wholesale_cost, benchmark_price,
    vat_rate, stock_qty, min_order_qty, max_order_qty,
    barcode, is_available, is_active, image_url, created_at, updated_at
)
SELECT
    v.id,
    'MW-COLA-001',
    'Coca Cola Original 330ml x 24',
    'Original Coca Cola cans in cases of 24.',
    (SELECT id FROM categories WHERE name = 'Beverages' LIMIT 1),
    'case', 24, 11.00, 9.50, 14.99,
    20.00, 300, 1, 50,
    '5000112637922', true, true,
    'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=800&q=80',
    NOW(), NOW()
FROM vendors v WHERE v.name = 'Metro Wholesale'
ON CONFLICT (sku) DO NOTHING;

INSERT INTO products (
    vendor_id, sku, name, description, category_id,
    unit_type, units_per_case, unit_price, wholesale_cost, benchmark_price,
    vat_rate, stock_qty, min_order_qty, max_order_qty,
    barcode, is_available, is_active, image_url, created_at, updated_at
)
SELECT
    v.id,
    'MW-JUICE-001',
    'Orange Juice Concentrate 5L',
    'Pure orange juice concentrate. Makes 25L of fresh juice.',
    (SELECT id FROM categories WHERE name = 'Beverages' LIMIT 1),
    'bottle', 1, 18.99, 14.00, 28.99,
    20.00, 120, 4, 30,
    '5000112637004', true, true,
    'https://images.unsplash.com/photo-1600271886742-f049cd451bba?auto=format&fit=crop&w=800&q=80',
    NOW(), NOW()
FROM vendors v WHERE v.name = 'Metro Wholesale'
ON CONFLICT (sku) DO NOTHING;

INSERT INTO products (
    vendor_id, sku, name, description, category_id,
    unit_type, units_per_case, unit_price, wholesale_cost, benchmark_price,
    vat_rate, stock_qty, min_order_qty, max_order_qty,
    barcode, is_available, is_active, image_url, created_at, updated_at
)
SELECT
    v.id,
    'MW-PASTA-001',
    'Italian Penne Pasta 5kg',
    'Authentic durum wheat semolina pasta. Restaurant catering pack.',
    (SELECT id FROM categories WHERE name = 'Pantry' LIMIT 1),
    'bag', 1, 8.50, 5.50, 12.99,
    0.00, 150, 2, 25,
    '5000112637201', true, true,
    'https://images.unsplash.com/photo-1551462147-37885acc36f1?auto=format&fit=crop&w=800&q=80',
    NOW(), NOW()
FROM vendors v WHERE v.name = 'Metro Wholesale'
ON CONFLICT (sku) DO NOTHING;


-- Bakers Best products
INSERT INTO products (
    vendor_id, sku, name, description, category_id,
    unit_type, units_per_case, unit_price, wholesale_cost, benchmark_price,
    vat_rate, stock_qty, min_order_qty, max_order_qty,
    barcode, is_available, is_active, image_url, created_at, updated_at
)
SELECT
    v.id,
    'BB-FLOUR-001',
    'Strong White Flour 16kg',
    'Professional-grade strong white bread flour. Perfect for artisan baking.',
    (SELECT id FROM categories WHERE name = 'Bakery' LIMIT 1),
    'bag', 1, 12.99, 9.00, 19.99,
    0.00, 300, 2, 50,
    '5000112637005', true, true,
    'https://images.unsplash.com/photo-1627485937980-221c88ac04f9?auto=format&fit=crop&w=800&q=80',
    NOW(), NOW()
FROM vendors v WHERE v.name = 'Bakers Best Supplies'
ON CONFLICT (sku) DO NOTHING;

INSERT INTO products (
    vendor_id, sku, name, description, category_id,
    unit_type, units_per_case, unit_price, wholesale_cost, benchmark_price,
    vat_rate, stock_qty, min_order_qty, max_order_qty,
    barcode, is_available, is_active, image_url, created_at, updated_at
)
SELECT
    v.id,
    'BB-CROIS-001',
    'Frozen Butter Croissants x48',
    'Ready-to-bake pure butter croissants. Rise and bake in 20 mins.',
    (SELECT id FROM categories WHERE name = 'Frozen' LIMIT 1),
    'case', 48, 24.00, 18.00, 32.00,
    0.00, 50, 1, 10,
    '5000112637205', true, true,
    'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=800&q=80',
    NOW(), NOW()
FROM vendors v WHERE v.name = 'Bakers Best Supplies'
ON CONFLICT (sku) DO NOTHING;


-- Ocean Catch products
INSERT INTO products (
    vendor_id, sku, name, description, category_id,
    unit_type, units_per_case, unit_price, wholesale_cost, benchmark_price,
    vat_rate, stock_qty, min_order_qty, max_order_qty,
    barcode, is_available, is_active, is_clearance, image_url,
    created_at, updated_at
)
SELECT
    v.id,
    'OCS-SALMON-001',
    'Atlantic Salmon Fillets 1kg',
    'Fresh Atlantic salmon fillets, sustainably sourced. Frozen for freshness.',
    (SELECT id FROM categories WHERE name = 'Seafood' LIMIT 1),
    'pack', 1, 18.50, 14.00, 29.99,
    0.00, 150, 5, 30,
    '5000112637007', true, true, false,
    'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=800&q=80',
    NOW(), NOW()
FROM vendors v WHERE v.name = 'Ocean Catch Seafood'
ON CONFLICT (sku) DO NOTHING;

INSERT INTO products (
    vendor_id, sku, name, description, category_id,
    unit_type, units_per_case, unit_price, wholesale_cost, benchmark_price,
    vat_rate, stock_qty, min_order_qty, max_order_qty,
    barcode, is_available, is_active, is_clearance, image_url,
    created_at, updated_at
)
SELECT
    v.id,
    'OCS-COD-001',
    'Cod Loin Fillets 2kg',
    'Premium white fish, skinless and boneless.',
    (SELECT id FROM categories WHERE name = 'Seafood' LIMIT 1),
    'box', 1, 22.00, 17.00, 35.00,
    0.00, 90, 2, 20,
    '5000112637307', true, true, true,
    'https://images.unsplash.com/photo-1535914254981-b5012eebbd15?auto=format&fit=crop&w=800&q=80',
    NOW(), NOW()
FROM vendors v WHERE v.name = 'Ocean Catch Seafood'
ON CONFLICT (sku) DO NOTHING;

-- Additional Products with Images

-- Green Valley Organics - Fresh Produce
INSERT INTO products (
    vendor_id, sku, name, description, category_id,
    unit_type, units_per_case, unit_price, wholesale_cost, benchmark_price,
    vat_rate, stock_qty, min_order_qty, max_order_qty,
    barcode, is_available, is_active, image_url, created_at, updated_at
)
SELECT
    v.id,
    'GVO-TOMATO-001',
    'Vine Ripened Tomatoes 5kg',
    'Fresh, locally grown vine tomatoes. Perfect for salads and cooking.',
    (SELECT id FROM categories WHERE name = 'Fresh Produce' LIMIT 1),
    'box', 1, 12.99, 9.00, 18.99,
    0.00, 200, 1, 20,
    '5000112637401', true, true,
    'https://images.unsplash.com/photo-1546094096-0df4bcaaa337?auto=format&fit=crop&w=800&q=80',
    NOW(), NOW()
FROM vendors v WHERE v.name = 'Green Valley Organics'
ON CONFLICT (sku) DO NOTHING;

INSERT INTO products (
    vendor_id, sku, name, description, category_id,
    unit_type, units_per_case, unit_price, wholesale_cost, benchmark_price,
    vat_rate, stock_qty, min_order_qty, max_order_qty,
    barcode, is_available, is_active, image_url, created_at, updated_at
)
SELECT
    v.id,
    'GVO-BANANA-001',
    'Organic Bananas 18kg Case',
    'Fair trade organic bananas. Approximately 100 bananas per case.',
    (SELECT id FROM categories WHERE name = 'Fresh Produce' LIMIT 1),
    'case', 1, 24.99, 18.00, 32.99,
    0.00, 150, 1, 15,
    '5000112637402', true, true,
    'https://images.unsplash.com/photo-1603833665858-e61d17a86224?auto=format&fit=crop&w=800&q=80',
    NOW(), NOW()
FROM vendors v WHERE v.name = 'Green Valley Organics'
ON CONFLICT (sku) DO NOTHING;

-- Metro Wholesale - More Beverages
INSERT INTO products (
    vendor_id, sku, name, description, category_id,
    unit_type, units_per_case, unit_price, wholesale_cost, benchmark_price,
    vat_rate, stock_qty, min_order_qty, max_order_qty,
    barcode, is_available, is_active, image_url, created_at, updated_at
)
SELECT
    v.id,
    'MW-WATER-001',
    'Highland Spring Water 500ml x 24',
    'Premium Scottish still mineral water. Perfect for restaurants and cafes.',
    (SELECT id FROM categories WHERE name = 'Beverages' LIMIT 1),
    'case', 24, 8.99, 6.50, 12.99,
    20.00, 400, 1, 100,
    '5000112637601', true, true,
    'https://images.unsplash.com/photo-1548839140-29a749e1cf4d?auto=format&fit=crop&w=800&q=80',
    NOW(), NOW()
FROM vendors v WHERE v.name = 'Metro Wholesale'
ON CONFLICT (sku) DO NOTHING;

INSERT INTO products (
    vendor_id, sku, name, description, category_id,
    unit_type, units_per_case, unit_price, wholesale_cost, benchmark_price,
    vat_rate, stock_qty, min_order_qty, max_order_qty,
    barcode, is_available, is_active, image_url, created_at, updated_at
)
SELECT
    v.id,
    'MW-TEA-001',
    'Yorkshire Tea 480 Bags',
    'The nations favorite tea. Catering pack of 480 bags.',
    (SELECT id FROM categories WHERE name = 'Beverages' LIMIT 1),
    'box', 480, 11.99, 8.50, 16.99,
    0.00, 250, 2, 50,
    '5000112637602', true, true,
    'https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=800&q=80',
    NOW(), NOW()
FROM vendors v WHERE v.name = 'Metro Wholesale'
ON CONFLICT (sku) DO NOTHING;

-- Fresh Farm Foods - More Dairy
INSERT INTO products (
    vendor_id, sku, name, description, category_id,
    unit_type, units_per_case, unit_price, wholesale_cost, benchmark_price,
    vat_rate, stock_qty, min_order_qty, max_order_qty,
    barcode, is_available, is_active, image_url, created_at, updated_at
)
SELECT
    v.id,
    'FFD-BUTTER-001',
    'Salted Butter Block 2kg',
    'Premium quality salted butter. Ideal for baking and cooking.',
    (SELECT id FROM categories WHERE name = 'Dairy & Eggs' LIMIT 1),
    'block', 1, 18.50, 14.00, 24.99,
    0.00, 100, 2, 20,
    '5000112637701', true, true,
    'https://images.unsplash.com/photo-1589985270826-4b7bb135bc9d?auto=format&fit=crop&w=800&q=80',
    NOW(), NOW()
FROM vendors v WHERE v.name = 'Fresh Farm Foods'
ON CONFLICT (sku) DO NOTHING;

INSERT INTO products (
    vendor_id, sku, name, description, category_id,
    unit_type, units_per_case, unit_price, wholesale_cost, benchmark_price,
    vat_rate, stock_qty, min_order_qty, max_order_qty,
    barcode, is_available, is_active, image_url, created_at, updated_at
)
SELECT
    v.id,
    'FFD-EGGS-001',
    'Free Range Eggs Large x 360',
    'Large free range eggs from happy hens. Catering tray of 360.',
    (SELECT id FROM categories WHERE name = 'Dairy & Eggs' LIMIT 1),
    'tray', 360, 42.00, 32.00, 55.00,
    0.00, 80, 1, 10,
    '5000112637702', true, true,
    'https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?auto=format&fit=crop&w=800&q=80',
    NOW(), NOW()
FROM vendors v WHERE v.name = 'Fresh Farm Foods'
ON CONFLICT (sku) DO NOTHING;

-- Bakers Best - More Bakery
INSERT INTO products (
    vendor_id, sku, name, description, category_id,
    unit_type, units_per_case, unit_price, wholesale_cost, benchmark_price,
    vat_rate, stock_qty, min_order_qty, max_order_qty,
    barcode, is_available, is_active, image_url, created_at, updated_at
)
SELECT
    v.id,
    'BB-YEAST-001',
    'Instant Dry Yeast 500g x 20',
    'Professional grade instant yeast. Case of 20 packs.',
    (SELECT id FROM categories WHERE name = 'Bakery' LIMIT 1),
    'case', 20, 35.00, 26.00, 48.00,
    0.00, 60, 1, 15,
    '5000112637801', true, true,
    'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80',
    NOW(), NOW()
FROM vendors v WHERE v.name = 'Bakers Best Supplies'
ON CONFLICT (sku) DO NOTHING;

-- London Beverage Co. Products
INSERT INTO products (
    vendor_id, sku, name, description, category_id,
    unit_type, units_per_case, unit_price, wholesale_cost, benchmark_price,
    vat_rate, stock_qty, min_order_qty, max_order_qty,
    barcode, is_available, is_active, image_url, created_at, updated_at
)
SELECT
    v.id,
    'BEV-COF-001',
    'Premium Coffee Beans (1kg)',
    'High-quality Arabica beans roasted to perfection. Ideal for cafes and restaurants.',
    (SELECT id FROM categories WHERE name = 'Beverages' LIMIT 1),
    'case', 1, 12.50, 9.00, 15.99,
    0.00, 500, 1, 50,
    '5000112638001', true, true,
    'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?auto=format&fit=crop&q=80&w=600',
    NOW(), NOW()
FROM vendors v WHERE v.name = 'London Beverage Co.'
ON CONFLICT (sku) DO NOTHING;

INSERT INTO products (
    vendor_id, sku, name, description, category_id,
    unit_type, units_per_case, unit_price, wholesale_cost, benchmark_price,
    vat_rate, stock_qty, min_order_qty, max_order_qty,
    barcode, is_available, is_active, image_url, created_at, updated_at
)
SELECT
    v.id,
    'SNK-CHP-001',
    'Sea Salt Potato Chips (150g)',
    'Hand-cooked potato chips seasoned with natural sea salt. Gluten-free.',
    (SELECT id FROM categories WHERE name = 'Pantry' LIMIT 1), -- Mapped to Pantry or Snacks if exists. Using Pantry as fallback if Snacks not in seed.
    'pack', 1, 1.95, 1.20, 2.50,
    20.00, 800, 10, 100,
    '5000112638002', true, true,
    'https://images.unsplash.com/photo-1566478919030-26d9c286e13d?auto=format&fit=crop&q=80&w=600',
    NOW(), NOW()
FROM vendors v WHERE v.name = 'London Beverage Co.'
ON CONFLICT (sku) DO NOTHING;

INSERT INTO products (
    vendor_id, sku, name, description, category_id,
    unit_type, units_per_case, unit_price, wholesale_cost, benchmark_price,
    vat_rate, stock_qty, min_order_qty, max_order_qty,
    barcode, is_available, is_active, image_url, created_at, updated_at
)
SELECT
    v.id,
    'BEV-ALM-001',
    'Almond Milk Barista Edition',
    'Formulated specifically for coffee, creates perfect micro-foam.',
    (SELECT id FROM categories WHERE name = 'Beverages' LIMIT 1),
    'case', 6, 11.20, 8.50, 14.00,
    0.00, 300, 1, 20,
    '5000112638003', true, true,
    'https://images.unsplash.com/photo-1602152668576-96a928237330?auto=format&fit=crop&q=80&w=600',
    NOW(), NOW()
FROM vendors v WHERE v.name = 'London Beverage Co.'
ON CONFLICT (sku) DO NOTHING;

INSERT INTO products (
    vendor_id, sku, name, description, category_id,
    unit_type, units_per_case, unit_price, wholesale_cost, benchmark_price,
    vat_rate, stock_qty, min_order_qty, max_order_qty,
    barcode, is_available, is_active, image_url, created_at, updated_at
)
SELECT
    v.id,
    'SNK-NUT-001',
    'Mixed Nuts Selection (1kg)',
    'Premium roasted assortment of almonds, cashews, hazelnuts and walnuts.',
    (SELECT id FROM categories WHERE name = 'Pantry' LIMIT 1),
    'bag', 1, 18.50, 14.00, 24.99,
    20.00, 180, 1, 20,
    '5000112638004', true, true,
    'https://images.unsplash.com/photo-1543884877-c3027b370d9e?auto=format&fit=crop&q=80&w=600',
    NOW(), NOW()
FROM vendors v WHERE v.name = 'London Beverage Co.'
ON CONFLICT (sku) DO NOTHING;

-- CleanPro Supplies Products
INSERT INTO products (
    vendor_id, sku, name, description, category_id,
    unit_type, units_per_case, unit_price, wholesale_cost, benchmark_price,
    vat_rate, stock_qty, min_order_qty, max_order_qty,
    barcode, is_available, is_active, image_url, created_at, updated_at
)
SELECT
    v.id,
    'HHS-CLN-001',
    'Professional Cleaning Kit',
    'Complete set of industrial grade cleaning solutions for commercial kitchens.',
    (SELECT id FROM categories WHERE name = 'Household' LIMIT 1),
    'set', 1, 28.99, 20.00, 39.99,
    20.00, 150, 1, 10,
    '5000112639001', true, true,
    'https://images.unsplash.com/photo-1563453392212-326f5e854473?auto=format&fit=crop&q=80&w=600',
    NOW(), NOW()
FROM vendors v WHERE v.name = 'CleanPro Supplies'
ON CONFLICT (sku) DO NOTHING;

INSERT INTO products (
    vendor_id, sku, name, description, category_id,
    unit_type, units_per_case, unit_price, wholesale_cost, benchmark_price,
    vat_rate, stock_qty, min_order_qty, max_order_qty,
    barcode, is_available, is_active, image_url, created_at, updated_at
)
SELECT
    v.id,
    'HHS-FLR-001',
    'Industrial Floor Cleaner (5L)',
    'Heavy-duty floor cleaner suitable for commercial and industrial use.',
    (SELECT id FROM categories WHERE name = 'Household' LIMIT 1),
    'bottle', 1, 14.50, 10.00, 19.99,
    20.00, 100, 2, 20,
    '5000112639002', true, true,
    'https://images.unsplash.com/photo-1585421514738-01798e348b17?auto=format&fit=crop&q=80&w=600',
    NOW(), NOW()
FROM vendors v WHERE v.name = 'CleanPro Supplies'
ON CONFLICT (sku) DO NOTHING;

-- ============================================
-- 8. PRODUCT TIERS (Volume Discounts)
-- ============================================
INSERT INTO product_tiers (product_id, min_qty, unit_price, created_at)
SELECT p.id, 10, p.unit_price * 0.95, NOW()
FROM products p WHERE p.sku IN ('MW-COLA-001', 'MW-COFFEE-001', 'FFD-MILK-001')
ON CONFLICT (product_id, min_qty) DO NOTHING;

INSERT INTO product_tiers (product_id, min_qty, unit_price, created_at)
SELECT p.id, 25, p.unit_price * 0.90, NOW()
FROM products p WHERE p.sku IN ('MW-COLA-001', 'MW-COFFEE-001', 'FFD-MILK-001')
ON CONFLICT (product_id, min_qty) DO NOTHING;

INSERT INTO product_tiers (product_id, min_qty, unit_price, created_at)
SELECT p.id, 50, p.unit_price * 0.85, NOW()
FROM products p WHERE p.sku IN ('MW-COLA-001', 'MW-COFFEE-001', 'FFD-MILK-001')
ON CONFLICT (product_id, min_qty) DO NOTHING;

-- ============================================
-- 9. SAMPLE ORDERS
-- ============================================

-- Create a pending order for the Buyer user
INSERT INTO orders (
    order_number, user_id, vendor_id, vendor_name, status,
    subtotal, delivery_fee, total_amount, platform_fee, vendor_payout,
    payment_method, payment_status, delivery_method, fulfillment_type,
    delivery_address, created_at, updated_at, vat_amount
)
SELECT
    'ORD-2023-001',
    (SELECT id FROM users WHERE email = 'buyer@wholedropp.com'),
    v.id,
    v.name,
    'pending',
    45.97, 5.99, 51.96, 2.30, 43.67,
    'credit', 'pending', 'delivery', 'DELIVERY',
    '99 High Street, Leeds LS1 1AA',
    NOW(), NOW(), 0.00
FROM vendors v WHERE v.name = 'Fresh Farm Foods'
ON CONFLICT (order_number) DO NOTHING;

-- Add items to the order
INSERT INTO order_items (
    order_id, product_id, quantity, unit_price, total_price, created_at
)
SELECT
    (SELECT id FROM orders WHERE order_number = 'ORD-2023-001'),
    p.id,
    2,
    p.unit_price,
    p.unit_price * 2,
    NOW()
FROM products p WHERE p.sku = 'FFD-MILK-001'
ON CONFLICT DO NOTHING;

INSERT INTO order_items (
    order_id, product_id, quantity, unit_price, total_price, created_at
)
SELECT
    (SELECT id FROM orders WHERE order_number = 'ORD-2023-001'),
    p.id,
    1,
    p.unit_price,
    p.unit_price,
    NOW()
FROM products p WHERE p.sku = 'FFD-COFFEE-001'
ON CONFLICT DO NOTHING;

-- Fixup for valid item
INSERT INTO order_items (
    order_id, product_id, quantity, unit_price, total_price, created_at
)
SELECT
    (SELECT id FROM orders WHERE order_number = 'ORD-2023-001'),
    p.id,
    1,
    p.unit_price,
    p.unit_price,
    NOW()
FROM products p WHERE p.sku = 'MW-COFFEE-001'
ON CONFLICT DO NOTHING;


-- ============================================
-- 10. WELCOME NOTIFICATION FOR ADMIN
-- ============================================
INSERT INTO notifications (user_id, type, title, message, is_read, created_at)
SELECT id, 'system', 'Welcome to WholeDropp', 'Platform is ready for use. Configure your settings to get started.', false, NOW()
FROM users WHERE email = 'admin@wholedropp.com'
ON CONFLICT DO NOTHING;

-- ============================================
-- 11. SHOPPING LISTS
-- ============================================
INSERT INTO shopping_lists (
    user_id, name, description, is_public, created_at, updated_at
)
SELECT id, 'Weekly Staples', 'Essentials I buy every week', false, NOW(), NOW()
FROM users WHERE email = 'buyer@wholedropp.com'
ON CONFLICT DO NOTHING;

INSERT INTO shopping_list_items (
    list_id, product_id, quantity, added_at
)
SELECT 
    (SELECT id FROM shopping_lists WHERE name = 'Weekly Staples' ORDER BY id DESC LIMIT 1),
    p.id,
    2,
    NOW()
FROM products p WHERE p.sku IN ('FFD-MILK-001', 'BB-FLOUR-001')
ON CONFLICT DO NOTHING;

INSERT INTO shopping_lists (
    user_id, name, description, is_public, created_at, updated_at
)
SELECT id, 'Coffee Shop Supplies', 'Items for the cafe', true, NOW(), NOW()
FROM users WHERE email = 'buyer@wholedropp.com'
ON CONFLICT DO NOTHING;

INSERT INTO shopping_list_items (
    list_id, product_id, quantity, added_at
)
SELECT 
    (SELECT id FROM shopping_lists WHERE name = 'Coffee Shop Supplies' ORDER BY id DESC LIMIT 1),
    p.id,
    4,
    NOW()
FROM products p WHERE p.sku IN ('MW-COFFEE-001', 'MW-TEA-001', 'FFD-MILK-001')
ON CONFLICT DO NOTHING;

-- ============================================
-- 12. PRICE ALERTS
-- ============================================
INSERT INTO price_alerts (
    user_id, product_id, target_price, is_active, original_price, created_at
)
SELECT 
    u.id, 
    p.id, 
    10.00, 
    true, 
    p.unit_price,
    NOW()
FROM users u 
JOIN products p ON p.sku = 'MW-COFFEE-001'
WHERE u.email = 'buyer@wholedropp.com'
ON CONFLICT DO NOTHING;

INSERT INTO price_alerts (
    user_id, product_id, target_price, is_active, original_price, created_at
)
SELECT 
    u.id, 
    p.id, 
    16.00, 
    true, 
    p.unit_price,
    NOW()
FROM users u 
JOIN products p ON p.sku = 'OCS-SALMON-001'
WHERE u.email = 'buyer@wholedropp.com'
ON CONFLICT DO NOTHING;

-- ============================================
-- 13. SUPPORT TICKETS
-- ============================================
INSERT INTO support_tickets (
    ticket_number, user_id, subject, description, type, priority, status, created_at, updated_at
)
SELECT 
    'TKT-2023-001',
    id, 
    'Late Delivery Enquiry', 
    'My order #ORD-2023-001 was supposed to arrive yesterday.', 
    'late', 
    'high', 
    'open', 
    NOW() - INTERVAL '2 hours', 
    NOW()
FROM users WHERE email = 'buyer@wholedropp.com'
ON CONFLICT (ticket_number) DO NOTHING;

INSERT INTO support_tickets (
    ticket_number, user_id, subject, description, type, priority, status, created_at, updated_at
)
SELECT 
    'TKT-2023-002',
    id, 
    'Product Question', 
    'Are the wholesale cheese blocks suitable for freezing?', 
    'other', 
    'low', 
    'closed', 
    NOW() - INTERVAL '2 days', 
    NOW() - INTERVAL '1 day'
FROM users WHERE email = 'buyer@wholedropp.com'
ON CONFLICT (ticket_number) DO NOTHING;

INSERT INTO ticket_messages (
    ticket_id, sender_id, message, is_internal, created_at
)
SELECT 
    t.id, 
    (SELECT id FROM users WHERE email = 'admin@wholedropp.com'), 
    'We apologize for the delay. The driver is stuck in traffic and will be there shortly.', 
    false, 
    NOW() - INTERVAL '1 hour'
FROM support_tickets t WHERE t.subject = 'Late Delivery Enquiry'
ON CONFLICT DO NOTHING;

-- ============================================
-- 14. PLATFORM SETTINGS
-- ============================================
-- Platform settings are typically single row JSON in this schema design
UPDATE platform_settings SET settings_json = '{
    "site_name": "WholeDropp B2B",
    "site_description": "Premier B2B Wholesale Marketplace",
    "contact_email": "support@wholedropp.com",
    "default_commission_rate": 10.0,
    "platform_fee_percent": 2.5,
    "stripe_enabled": true,
    "credit_line_enabled": true,
    "voice_order_enabled": true,
    "chat_enabled": true,
    "referral_enabled": true,
    "notifications_enabled": true,
    "email_notifications_enabled": true,
    "min_order_value": 50.00
}'::jsonb
WHERE id = 1;

-- ============================================
-- 15. GROUP BUYS
-- ============================================
INSERT INTO group_buys (
    product_id, vendor_id, name, description, 
    original_price, group_price, min_quantity, current_quantity,
    status, starts_at, ends_at, created_at
)
SELECT 
    p.id, v.id, 
    'Bulk Coffee Beans Group Buy', 
    'Join together to save 20% on premium coffee beans when we reach 50kg.',
    15.99, 12.79, 50, 15,
    'active', NOW(), NOW() + INTERVAL '7 days', NOW()
FROM products p
JOIN vendors v ON p.vendor_id = v.id
WHERE p.sku = 'MW-COFFEE-001'
ON CONFLICT DO NOTHING;

INSERT INTO group_buys (
    product_id, vendor_id, name, description, 
    original_price, group_price, min_quantity, current_quantity,
    status, starts_at, ends_at, created_at
)
SELECT 
    p.id, v.id, 
    'Salmon Fillet Team Buy', 
    'Wholesale price for everyone if we hit 100 packs.',
    18.50, 14.50, 100, 102,
    'active', NOW() - INTERVAL '3 days', NOW() + INTERVAL '4 days', NOW()
FROM products p
JOIN vendors v ON p.vendor_id = v.id
WHERE p.sku = 'OCS-SALMON-001'
ON CONFLICT DO NOTHING;

-- ============================================
-- 16. VENDOR COMMISSIONS & INVOICES
-- ============================================

-- Create some historical delivered orders for commission data
INSERT INTO orders (
    order_number, user_id, vendor_id, vendor_name, status,
    subtotal, delivery_fee, total_amount, platform_fee, vendor_payout,
    payment_method, payment_status, delivery_method, fulfillment_type,
    delivery_address, created_at, updated_at
)
SELECT
    'ORD-2023-002',
    (SELECT id FROM users WHERE email = 'buyer@wholedropp.com'),
    v.id, v.name,
    'delivered',
    150.00, 10.00, 160.00, 7.50, 142.50,
    'card', 'paid', 'delivery', 'DELIVERY',
    '99 High Street, Leeds LS1 1AA',
    NOW() - INTERVAL '5 days', NOW() - INTERVAL '5 days'
FROM vendors v WHERE v.name = 'Fresh Farm Foods'
ON CONFLICT (order_number) DO NOTHING;

INSERT INTO orders (
    order_number, user_id, vendor_id, vendor_name, status,
    subtotal, delivery_fee, total_amount, platform_fee, vendor_payout,
    payment_method, payment_status, delivery_method, fulfillment_type,
    delivery_address, created_at, updated_at
)
SELECT
    'ORD-2023-003',
    (SELECT id FROM users WHERE email = 'buyer@wholedropp.com'),
    v.id, v.name,
    'delivered',
    85.00, 5.00, 90.00, 4.25, 80.75,
    'card', 'paid', 'delivery', 'DELIVERY',
    '99 High Street, Leeds LS1 1AA',
    NOW() - INTERVAL '2 days', NOW() - INTERVAL '2 days'
FROM vendors v WHERE v.name = 'London Beverage Co.'
ON CONFLICT (order_number) DO NOTHING;

-- Populate Vendor Commissions from these orders
INSERT INTO vendor_commissions (
    vendor_id, order_id, order_number, order_total, 
    commission_rate, commission_amount, status, created_at
)
SELECT 
    o.vendor_id, o.id, o.order_number, o.total_amount,
    COALESCE(v.commission_rate, 5.00),
    ROUND(o.total_amount * COALESCE(v.commission_rate, 5.00) / 100, 2),
    'pending',
    o.created_at
FROM orders o
JOIN vendors v ON o.vendor_id = v.id
WHERE o.status = 'delivered'
ON CONFLICT DO NOTHING;

-- Create a historical invoice
INSERT INTO commission_invoices (
    invoice_number, vendor_id, period_start, period_end,
    total_orders, total_gmv, commission_rate, total_commission,
    status, due_date, created_at
)
SELECT
    'INV-FFF-202312',
    v.id,
    NOW() - INTERVAL '1 month',
    NOW(),
    15, 1500.00, 5.00, 75.00,
    'paid',
    NOW() + INTERVAL '30 days',
    NOW()
FROM vendors v WHERE v.name = 'Fresh Farm Foods'
ON CONFLICT DO NOTHING;

-- ============================================
-- 17. COUPONS
-- ============================================
INSERT INTO coupons (
    vendor_id, code, description, discount_type, discount_value,
    min_order_value, max_uses, is_active, valid_until, created_at
)
SELECT
    v.id, 'WELCOME20', 'First order discount', 'percentage', 20.00,
    50.00, 1000, true, NOW() + INTERVAL '1 year', NOW()
FROM vendors v WHERE v.name = 'Fresh Farm Foods'
ON CONFLICT DO NOTHING;

INSERT INTO coupons (
    vendor_id, code, description, discount_type, discount_value,
    min_order_value, max_uses, is_active, valid_until, created_at
)
SELECT
    v.id, 'SAVE10', 'Save £10 on orders over £100', 'fixed_amount', 10.00,
    100.00, 500, true, NOW() + INTERVAL '6 months', NOW()
FROM vendors v WHERE v.name = 'Metro Wholesale'
ON CONFLICT DO NOTHING;

-- ============================================
-- 18. LOYALTY POINTS (Initial Seeding)
-- ============================================
INSERT INTO loyalty_ledger (
    user_id, amount, transaction_type, reference_id, description, created_at
)
SELECT 
    id, 
    500, 
    'bonus', 
    'WELCOME2023', 
    'Welcome Bonus', 
    NOW() - INTERVAL '1 month'
FROM users WHERE email = 'buyer@wholedropp.com'
ON CONFLICT DO NOTHING;

INSERT INTO loyalty_ledger (
    user_id, amount, transaction_type, reference_id, description, created_at
)
SELECT 
    u.id, 
    150, 
    'purchase', 
    o.id::text, 
    'Points for Order #' || o.order_number, 
    NOW()
FROM users u
JOIN orders o ON o.user_id = u.id
WHERE u.email = 'buyer@wholedropp.com' AND o.order_number = 'ORD-2023-001'
ON CONFLICT DO NOTHING;

-- ============================================
-- 19. GROUP BUY PARTICIPANTS
-- ============================================
INSERT INTO group_buy_participants (
    group_buy_id, user_id, quantity, status, joined_at
)
SELECT
    gb.id,
    (SELECT id FROM users WHERE email = 'buyer@wholedropp.com'),
    2,
    'joined',
    NOW()
FROM group_buys gb WHERE gb.name = 'Bulk Coffee Beans Group Buy'
ON CONFLICT DO NOTHING;

-- ============================================
-- 20. USER INVOICES (Billing)
-- ============================================
INSERT INTO invoices (
    invoice_number, user_id, order_id, amount, 
    tax_amount, total_amount, status, due_date, created_at
)
SELECT
    'INV-USR-2023-001',
    o.user_id, o.id, o.subtotal, 
    0.00, o.total_amount, 'paid', NOW(), NOW()
FROM orders o WHERE o.order_number = 'ORD-2023-001'
ON CONFLICT DO NOTHING;

-- ============================================
-- 21. DELIVERY UPDATES
-- ============================================
INSERT INTO delivery_updates (
    order_id, status, message, location, created_at
)
SELECT
    o.id, 'picked_up', 'Driver has picked up your order', 'Vendor Warehouse',
    NOW() - INTERVAL '4 days'
FROM orders o WHERE o.order_number = 'ORD-2023-002'
ON CONFLICT DO NOTHING;

INSERT INTO delivery_updates (
    order_id, status, message, location, created_at
)
SELECT
    o.id, 'delivered', 'Order successfully delivered', '99 High Street, Leeds',
    NOW() - INTERVAL '5 days'
FROM orders o WHERE o.order_number = 'ORD-2023-002' -- Delivered earlier
ON CONFLICT DO NOTHING;

-- ============================================
-- 22. MARKETING SUBSCRIBERS
-- ============================================
INSERT INTO marketing_subscribers (
    email, source, subscribed_at
) VALUES 
('interested@example.com', 'footer', NOW()),
('prospect@example.com', 'popup', NOW())
ON CONFLICT DO NOTHING;

-- ============================================
-- 23. DRIVER JOB RESPONSES
-- ============================================
INSERT INTO driver_job_responses (
    driver_id, order_id, action, reason, response_time_seconds, created_at
)
SELECT
    u.id, o.id, 'accepted', NULL, 45, NOW() - INTERVAL '5 days'
FROM users u, orders o
WHERE u.email = 'driver@wholedropp.com' AND o.order_number = 'ORD-2023-002'
ON CONFLICT DO NOTHING;

-- ============================================
-- VERIFICATION
-- ============================================

-- ============================================
-- 24. REVIEWS
-- ============================================
-- Create product reviews
INSERT INTO product_reviews (
    product_id, user_id, author_name, rating, title, content, is_verified_purchase, helpful_count, status, created_at, updated_at
)
SELECT
    p.id,
    u.id,
    'John Doe',
    5,
    'Great quality!',
    'The milk is always fresh and lasts long. Highly recommended for any cafe.',
    true,
    12,
    'approved',
    NOW() - INTERVAL '10 days',
    NOW() - INTERVAL '10 days'
FROM products p
CROSS JOIN users u
WHERE p.sku = 'FFD-MILK-001' AND u.email = 'buyer@wholedropp.com'
ON CONFLICT DO NOTHING;

INSERT INTO product_reviews (
    product_id, user_id, author_name, rating, title, content, is_verified_purchase, helpful_count, status, created_at, updated_at
)
SELECT
    p.id,
    u.id,
    'Jane Smith',
    4,
    'Good value',
    'Excellent value for money, though the delivery was a bit late.',
    true,
    3,
    'approved',
    NOW() - INTERVAL '5 days',
    NOW() - INTERVAL '5 days'
FROM products p
CROSS JOIN users u
WHERE p.sku = 'MW-COFFEE-001' AND u.email = 'buyer@wholedropp.com'
ON CONFLICT DO NOTHING;

-- ============================================
-- 25. PRODUCT FAQS
-- ============================================
-- Simplified FAQs (schema does not support asked_by/answered_by user tracking)
INSERT INTO product_faqs (
    product_id, question, answer, is_global, created_at
)
SELECT
    p.id,
    'Is this milk pasteurized?',
    'Yes, all our milk is pasteurized and homogenized.',
    false,
    NOW() - INTERVAL '20 days'
FROM products p
WHERE p.sku = 'FFD-MILK-001'
ON CONFLICT DO NOTHING;

-- ============================================
-- 26. VENDOR PAYOUTS
-- ============================================
-- Seed historical payouts to test the PayoutService history
INSERT INTO vendor_payouts (
    vendor_id, amount, status, stripe_transfer_id,
    period_start, period_end, orders_count, gross_amount,
    commission_amount, net_amount,
    created_at, processed_at, completed_at
)
SELECT
    v.id,
    142.50,
    'completed',
    'tr_fake123456789',
    NOW() - INTERVAL '1 month',
    NOW() - INTERVAL '1 week',
    5,
    150.00,
    7.50,
    142.50,
    NOW() - INTERVAL '1 week',
    NOW() - INTERVAL '6 days',
    NOW() - INTERVAL '6 days'
FROM vendors v WHERE v.name = 'Fresh Farm Foods'
ON CONFLICT DO NOTHING;

INSERT INTO vendor_payouts (
    vendor_id, amount, status,
    created_at
)
SELECT
    v.id,
    50.00,
    'pending',
    NOW() - INTERVAL '1 hour'
FROM vendors v WHERE v.name = 'Fresh Farm Foods'
ON CONFLICT DO NOTHING;

-- ============================================
-- 27. CARTS & ITEMS
-- ============================================
-- Ensure user has a cart
INSERT INTO carts (user_id, created_at, updated_at)
SELECT id, NOW(), NOW()
FROM users WHERE email = 'buyer@wholedropp.com'
ON CONFLICT DO NOTHING;

-- Add item to cart
INSERT INTO cart_items (
    cart_id, product_id, vendor_id, quantity, unit_price, created_at, updated_at
)
SELECT
    c.id,
    p.id,
    p.vendor_id,
    5,
    p.unit_price,
    NOW(),
    NOW()
FROM carts c
CROSS JOIN products p
WHERE c.user_id = (SELECT id FROM users WHERE email = 'buyer@wholedropp.com')
AND p.sku = 'BB-CROIS-001'
ON CONFLICT DO NOTHING;

-- ============================================
-- 28. DRIVER LOCATIONS & JOBS
-- ============================================
INSERT INTO driver_locations (
    driver_id, latitude, longitude, timestamp
)
SELECT
    id,
    53.4800,
    -2.2400,
    NOW()
FROM users WHERE email = 'driver@wholedropp.com'
ORDER BY id LIMIT 1;

-- ============================================
-- 29. WISHLISTS
-- ============================================
INSERT INTO wishlists (user_id, product_id, created_at)
SELECT
    u.id,
    p.id,
    NOW()
FROM users u
CROSS JOIN products p
WHERE u.email = 'buyer@wholedropp.com' AND p.sku = 'GVO-TOMATO-001'
ON CONFLICT DO NOTHING;

-- ============================================
-- 30. AUDIT LOGS / SEARCH HISTORY
-- ============================================
-- Attempting to populate some less common tables if they exist
-- Search History not explicitly in schema snippet but common
-- We will stick to known tables from schema analysis

-- ============================================
-- VERIFICATION
-- ============================================
DO $$
DECLARE
    user_count INT;
    vendor_count INT;
    product_count INT;
    category_count INT;
    order_count INT;
    payout_count INT;
    review_count INT;
    cart_count INT;
BEGIN
    SELECT COUNT(*) INTO user_count FROM users;
    SELECT COUNT(*) INTO vendor_count FROM vendors;
    SELECT COUNT(*) INTO product_count FROM products;
    SELECT COUNT(*) INTO category_count FROM categories;
    SELECT COUNT(*) INTO order_count FROM orders;
    SELECT COUNT(*) INTO payout_count FROM vendor_payouts;
    SELECT COUNT(*) INTO review_count FROM product_reviews;
    SELECT COUNT(*) INTO cart_count FROM carts;

    RAISE NOTICE 'Seed data complete:';
    RAISE NOTICE '  Users: %', user_count;
    RAISE NOTICE '  Vendors: %', vendor_count;
    RAISE NOTICE '  Categories: %', category_count;
    RAISE NOTICE '  Products: %', product_count;
    RAISE NOTICE '  Orders: %', order_count;
    RAISE NOTICE '  Payouts: %', payout_count;
    RAISE NOTICE '  Reviews: %', review_count;
    RAISE NOTICE '  Carts: %', cart_count;
END $$;
