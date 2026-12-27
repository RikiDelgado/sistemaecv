CREATE TABLE IF NOT EXISTS products (
 id text PRIMARY KEY, name text NOT NULL, notes text NOT NULL DEFAULT '', active boolean NOT NULL DEFAULT false, price integer CHECK (price IS NULL OR price >= 0)
);
CREATE TABLE IF NOT EXISTS variants (
 sku text PRIMARY KEY, product_id text NOT NULL REFERENCES products(id) ON DELETE CASCADE,
 size text NOT NULL CHECK(size IN ('S','M','L','XL','XXL')), color text NOT NULL, quantity integer NOT NULL CHECK(quantity >= 0), UNIQUE(product_id,size,color)
);
CREATE TABLE IF NOT EXISTS images (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, product_id text NOT NULL REFERENCES products(id) ON DELETE CASCADE, color text NOT NULL,
 path text, mime text, content bytea, UNIQUE(product_id,color), CHECK((path IS NOT NULL AND content IS NULL) OR (path IS NULL AND content IS NOT NULL))
);
CREATE TABLE IF NOT EXISTS settings (
 id integer PRIMARY KEY CHECK(id=1), price integer NOT NULL CHECK(price >= 0), whatsapp text NOT NULL
);
CREATE TABLE IF NOT EXISTS admin_attempts (
 fingerprint text PRIMARY KEY, attempts integer NOT NULL DEFAULT 0, since timestamptz NOT NULL DEFAULT now()
);
