-- Migración aditiva sobre NEXOR. No modifica cantidades, fotos ni precios.
ALTER TABLE products ADD COLUMN IF NOT EXISTS collection text NOT NULL DEFAULT 'adultos' CHECK(collection IN ('adultos','kids'));
ALTER TABLE products ADD COLUMN IF NOT EXISTS category text NOT NULL DEFAULT 'remeras' CHECK(category IN ('remeras','conjuntos','otros'));
ALTER TABLE products ADD COLUMN IF NOT EXISTS wholesale_price integer CHECK(wholesale_price IS NULL OR wholesale_price > 0);
ALTER TABLE variants DROP CONSTRAINT IF EXISTS variants_size_check;
ALTER TABLE variants ADD CONSTRAINT variants_size_check CHECK(size IN ('S','M','L','XL','XXL','4','6','8','10','12','14','16'));
CREATE TABLE IF NOT EXISTS nexor_admin_credentials (
 id integer PRIMARY KEY CHECK(id=1), password_hash text, version integer NOT NULL DEFAULT 1 CHECK(version>0)
);
INSERT INTO nexor_admin_credentials(id) VALUES(1) ON CONFLICT DO NOTHING;
CREATE TABLE IF NOT EXISTS nexor_orders (
 id text PRIMARY KEY, request_key uuid UNIQUE,
 status text NOT NULL DEFAULT 'pendiente' CHECK(status IN ('pendiente','confirmado','cancelado')),
 channel text NOT NULL CHECK(channel IN ('whatsapp','presencial')),
 lines jsonb NOT NULL, demand jsonb NOT NULL,
 total bigint NOT NULL CHECK(total>=0), units integer NOT NULL CHECK(units>0),
 created_at timestamptz NOT NULL DEFAULT now(), resolved_at timestamptz
);
CREATE INDEX IF NOT EXISTS nexor_orders_created ON nexor_orders(created_at DESC);
CREATE INDEX IF NOT EXISTS nexor_orders_pending ON nexor_orders(status,created_at DESC);
CREATE TABLE IF NOT EXISTS nexor_checkout_attempts (
 fingerprint text PRIMARY KEY, attempts integer NOT NULL, since timestamptz NOT NULL DEFAULT now()
);
