-- UI Enhancement Tables Migration
-- Run: psql -d your_database -f database/migrations/ui_enhancements.sql

-- 1. Product Reviews
CREATE TABLE IF NOT EXISTS product_reviews (
    id SERIAL PRIMARY KEY,
    product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    author_name VARCHAR(100) NOT NULL,
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    title VARCHAR(255),
    content TEXT,
    is_verified_purchase BOOLEAN DEFAULT false,
    helpful_count INTEGER DEFAULT 0,
    status VARCHAR(20) DEFAULT 'approved' CHECK (status IN ('pending', 'approved', 'rejected')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_reviews_product ON product_reviews(product_id);
CREATE INDEX IF NOT EXISTS idx_reviews_user ON product_reviews(user_id);
CREATE INDEX IF NOT EXISTS idx_reviews_rating ON product_reviews(rating);

-- 2. Review Helpful Votes (to prevent duplicate votes)
CREATE TABLE IF NOT EXISTS review_helpful_votes (
    id SERIAL PRIMARY KEY,
    review_id INTEGER NOT NULL REFERENCES product_reviews(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(review_id, user_id)
);

-- 3. Product FAQs
CREATE TABLE IF NOT EXISTS product_faqs (
    id SERIAL PRIMARY KEY,
    product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
    category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    helpful_count INTEGER DEFAULT 0,
    is_global BOOLEAN DEFAULT false,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_faqs_product ON product_faqs(product_id);
CREATE INDEX IF NOT EXISTS idx_faqs_category ON product_faqs(category_id);

-- 4. Price Alerts
CREATE TABLE IF NOT EXISTS price_alerts (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    original_price DECIMAL(10,2) NOT NULL,
    target_price DECIMAL(10,2),
    is_active BOOLEAN DEFAULT true,
    notified_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_alerts_user ON price_alerts(user_id);
CREATE INDEX IF NOT EXISTS idx_alerts_product ON price_alerts(product_id);
CREATE INDEX IF NOT EXISTS idx_alerts_active ON price_alerts(is_active) WHERE is_active = true;

-- 5. Marketing Subscribers (Exit Intent, Newsletter)
CREATE TABLE IF NOT EXISTS marketing_subscribers (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    source VARCHAR(50) DEFAULT 'exit_intent',
    discount_code VARCHAR(50),
    discount_used BOOLEAN DEFAULT false,
    subscribed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    unsubscribed_at TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_subscribers_email ON marketing_subscribers(email);

-- Insert some sample FAQs (global)
INSERT INTO product_faqs (question, answer, is_global, sort_order) VALUES
('What are the delivery times?', 'Standard delivery is 2-3 business days. Express delivery is available for next-day arrival on orders placed before 2pm.', true, 1),
('What is the minimum order quantity?', 'Minimum order quantities vary by product. Check individual product pages for specific requirements.', true, 2),
('Do you offer trade discounts?', 'Yes! We offer competitive trade pricing. The more you order, the more you save with our volume discounts.', true, 3),
('What payment methods do you accept?', 'We accept all major credit/debit cards, bank transfers, and offer credit terms for approved accounts.', true, 4),
('How do I track my order?', 'Once your order is dispatched, you will receive tracking information via email. You can also track orders in your account dashboard.', true, 5)
ON CONFLICT DO NOTHING;

-- Insert some sample reviews for the first few products
DO $$
DECLARE
    first_product_id INTEGER;
BEGIN
    SELECT id INTO first_product_id FROM products LIMIT 1;
    
    IF first_product_id IS NOT NULL THEN
        INSERT INTO product_reviews (product_id, author_name, rating, title, content, is_verified_purchase, helpful_count) VALUES
        (first_product_id, 'Sarah Johnson', 5, 'Excellent quality and fast delivery', 'Ordered this product for our business and couldn''t be happier. The quality exceeded expectations and the bulk pricing made it very cost-effective. Delivery was prompt and packaging was secure.', true, 24),
        (first_product_id, 'Michael Chen', 4, 'Good value for money', 'Product meets our needs well. Minor packaging issue but customer service resolved it quickly. Would recommend for wholesale buyers.', true, 15),
        (first_product_id, 'Emma Davis', 5, 'Perfect for our restaurant', 'We''ve been using this product for 3 months now and it''s been consistent quality every time. Great for bulk ordering.', false, 12),
        (first_product_id, 'James Wilson', 5, 'Bulk ordering made easy', 'The ordering process is seamless and the prices are unbeatable. Fast delivery too!', true, 8),
        (first_product_id, 'Lisa Brown', 4, 'Great product, minor issue', 'Product quality is excellent. Only giving 4 stars because one item was slightly damaged, but support was helpful.', true, 5)
        ON CONFLICT DO NOTHING;
    END IF;
END $$;

COMMENT ON TABLE product_reviews IS 'Customer reviews for products';
COMMENT ON TABLE product_faqs IS 'Frequently asked questions for products or globally';
COMMENT ON TABLE price_alerts IS 'User subscriptions for price drop notifications';
COMMENT ON TABLE marketing_subscribers IS 'Email subscribers from exit intent and other marketing campaigns';
