-- Shopping Lists
CREATE TABLE IF NOT EXISTS public.shopping_lists (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES public.users(id),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    is_public BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT now(),
    updated_at TIMESTAMP DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.shopping_list_items (
    id SERIAL PRIMARY KEY,
    list_id INTEGER NOT NULL REFERENCES public.shopping_lists(id) ON DELETE CASCADE,
    product_id INTEGER NOT NULL REFERENCES public.products(id),
    quantity INTEGER DEFAULT 1,
    added_at TIMESTAMP DEFAULT now()
);

-- Loyalty System
CREATE TABLE IF NOT EXISTS public.loyalty_ledger (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES public.users(id),
    amount INTEGER NOT NULL, -- Positive for earn, negative for spend
    transaction_type VARCHAR(50) NOT NULL, -- 'purchase', 'redemption', 'bonus', 'expiry'
    reference_id VARCHAR(255), -- Order ID or other ref
    description TEXT,
    expiry_date TIMESTAMP,
    created_at TIMESTAMP DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.loyalty_rewards (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    points_cost INTEGER NOT NULL,
    reward_type VARCHAR(50) NOT NULL, -- 'discount_amount', 'discount_percent', 'free_shipping', 'product'
    reward_value NUMERIC(10,2), -- e.g. 5.00 for £5 off, or product_id
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT now()
);

-- Price Alerts
CREATE TABLE IF NOT EXISTS public.price_alerts (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES public.users(id),
    product_id INTEGER NOT NULL REFERENCES public.products(id),
    target_price NUMERIC(10,2) NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT now(),
    triggered_at TIMESTAMP
);

-- Support Tickets (Broader than refunds)
CREATE TABLE IF NOT EXISTS public.support_tickets (
    id SERIAL PRIMARY KEY,
    ticket_number VARCHAR(50) NOT NULL UNIQUE,
    user_id INTEGER NOT NULL REFERENCES public.users(id),
    order_id INTEGER REFERENCES public.orders(id),
    type VARCHAR(50) NOT NULL, -- 'missing_items', 'damaged', 'wrong_item', 'late', 'other'
    status VARCHAR(50) DEFAULT 'open', -- 'open', 'in_progress', 'resolved', 'closed'
    subject VARCHAR(255) NOT NULL,
    description TEXT,
    priority VARCHAR(20) DEFAULT 'medium', -- 'low', 'medium', 'high', 'urgent'
    assigned_to INTEGER REFERENCES public.users(id), -- Admin user
    resolution_notes TEXT,
    created_at TIMESTAMP DEFAULT now(),
    updated_at TIMESTAMP DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ticket_messages (
    id SERIAL PRIMARY KEY,
    ticket_id INTEGER NOT NULL REFERENCES public.support_tickets(id) ON DELETE CASCADE,
    sender_id INTEGER NOT NULL REFERENCES public.users(id),
    message TEXT NOT NULL,
    is_internal BOOLEAN DEFAULT false, -- For admin notes
    created_at TIMESTAMP DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ticket_attachments (
    id SERIAL PRIMARY KEY,
    ticket_id INTEGER NOT NULL REFERENCES public.support_tickets(id) ON DELETE CASCADE,
    file_url TEXT NOT NULL,
    file_type VARCHAR(50),
    uploaded_at TIMESTAMP DEFAULT now()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_shopping_lists_user ON public.shopping_lists(user_id);
CREATE INDEX IF NOT EXISTS idx_loyalty_ledger_user ON public.loyalty_ledger(user_id);
CREATE INDEX IF NOT EXISTS idx_price_alerts_user ON public.price_alerts(user_id);
CREATE INDEX IF NOT EXISTS idx_price_alerts_product ON public.price_alerts(product_id);
CREATE INDEX IF NOT EXISTS idx_support_tickets_user ON public.support_tickets(user_id);
CREATE INDEX IF NOT EXISTS idx_support_tickets_status ON public.support_tickets(status);
