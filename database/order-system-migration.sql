-- AL ADNAN SHOP: customer order request support
-- Run this once in Supabase SQL Editor for project al-adnan-shop.
-- Keep service-role credentials only in Netlify environment variables.
ALTER TABLE public.orders
  ALTER COLUMN amount DROP NOT NULL;

ALTER TABLE public.orders
  ALTER COLUMN currency SET DEFAULT 'BDT',
  ALTER COLUMN status SET DEFAULT 'pending';

CREATE INDEX IF NOT EXISTS orders_user_created_idx
  ON public.orders (user_id, created_at DESC);
