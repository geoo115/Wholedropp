CREATE TABLE IF NOT EXISTS public.platform_settings (
    id INTEGER PRIMARY KEY,
    settings_json JSONB NOT NULL,
    updated_at TIMESTAMP DEFAULT now()
);

-- Insert default settings
INSERT INTO public.platform_settings (id, settings_json)
VALUES (1, '{
    "site_name": "Wholedropp UK",
    "site_description": "Premier B2B Wholesale Marketplace",
    "contact_email": "support@wholedropp.uk",
    "default_commission_rate": 10.0,
    "platform_fee_percent": 2.5,
    "stripe_enabled": true,
    "credit_line_enabled": true,
    "voice_order_enabled": true,
    "chat_enabled": true,
    "referral_enabled": true,
    "notifications_enabled": true,
    "email_notifications_enabled": true
}'::jsonb)
ON CONFLICT (id) DO NOTHING;
