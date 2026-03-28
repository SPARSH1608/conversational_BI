-- Conversational BI Platform — Demo Ecommerce Database
-- 6 tables, ~10K orders, 12 months data
-- Run: psql $DATABASE_URL -f demo-db.sql

DROP TABLE IF EXISTS reviews CASCADE;
DROP TABLE IF EXISTS order_items CASCADE;
DROP TABLE IF EXISTS orders CASCADE;
DROP TABLE IF EXISTS products CASCADE;
DROP TABLE IF EXISTS categories CASCADE;
DROP TABLE IF EXISTS customers CASCADE;

CREATE TABLE categories (
  id   SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL
);

CREATE TABLE customers (
  id         SERIAL PRIMARY KEY,
  name       VARCHAR(200) NOT NULL,
  email      VARCHAR(200) UNIQUE NOT NULL,
  state      CHAR(2) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE products (
  id          SERIAL PRIMARY KEY,
  name        VARCHAR(200) NOT NULL,
  category_id INTEGER NOT NULL REFERENCES categories(id),
  price       NUMERIC(10,2) NOT NULL
);

CREATE TABLE orders (
  id          SERIAL PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customers(id),
  order_date  TIMESTAMP NOT NULL,
  total       NUMERIC(10,2) NOT NULL DEFAULT 0
);

CREATE TABLE order_items (
  id         SERIAL PRIMARY KEY,
  order_id   INTEGER NOT NULL REFERENCES orders(id),
  product_id INTEGER NOT NULL REFERENCES products(id),
  quantity   INTEGER NOT NULL,
  unit_price NUMERIC(10,2) NOT NULL
);

CREATE TABLE reviews (
  id          SERIAL PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customers(id),
  product_id  INTEGER NOT NULL REFERENCES products(id),
  rating      INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  created_at  TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Seed categories
INSERT INTO categories (name) VALUES
  ('Electronics'), ('Clothing'), ('Home & Garden'), ('Sports & Outdoors'), ('Books & Media');

-- Seed 100 products
INSERT INTO products (name, category_id, price)
SELECT
  (ARRAY['Alpha','Beta','Gamma','Delta','Epsilon','Zeta','Eta','Theta','Iota','Kappa'])[(i-1) % 10 + 1]
    || ' ' ||
  (ARRAY['Pro','Plus','Max','Ultra','Lite','Elite','Basic','Advanced','Premium','Standard'])[(i-1)/10 % 10 + 1]
    || ' ' ||
  (ARRAY['Gear','Device','Tool','Kit','Bundle','Set','Pack','System','Unit','Module'])[i % 10 + 1],
  (i % 5) + 1,
  ROUND((RANDOM() * 495 + 5)::NUMERIC, 2)
FROM generate_series(1, 100) AS i;

-- Seed 1000 customers
INSERT INTO customers (name, email, state, created_at)
SELECT
  'Customer ' || i,
  'customer' || i || '@example.com',
  (ARRAY['CA','TX','NY','FL','WA','IL','PA','OH','GA','NC','AZ','CO','MA','MI','NV'])[i % 15 + 1],
  NOW() - (RANDOM() * 730 || ' days')::INTERVAL
FROM generate_series(1, 1000) AS i;

-- Seed 10,000 orders over last 12 months
INSERT INTO orders (customer_id, order_date, total)
SELECT
  (RANDOM() * 999 + 1)::INTEGER,
  NOW() - (RANDOM() * 365 || ' days')::INTERVAL,
  0
FROM generate_series(1, 10000) AS i;

-- Seed order_items (2–4 items per order)
INSERT INTO order_items (order_id, product_id, quantity, unit_price)
SELECT
  o.id,
  (RANDOM() * 99 + 1)::INTEGER,
  (RANDOM() * 3 + 1)::INTEGER,
  p.price
FROM orders o
CROSS JOIN LATERAL generate_series(1, (RANDOM() * 3 + 2)::INTEGER) AS s(n)
JOIN products p ON p.id = ((RANDOM() * 99 + 1)::INTEGER);

-- Update order totals from items
UPDATE orders o
SET total = (
  SELECT COALESCE(SUM(quantity * unit_price), 0)
  FROM order_items oi
  WHERE oi.order_id = o.id
);

-- Seed ~3000 reviews (30% of customers)
INSERT INTO reviews (customer_id, product_id, rating, created_at)
SELECT
  (RANDOM() * 999 + 1)::INTEGER,
  (RANDOM() * 99 + 1)::INTEGER,
  (RANDOM() * 4 + 1)::INTEGER,
  NOW() - (RANDOM() * 365 || ' days')::INTERVAL
FROM generate_series(1, 3000) AS i;

-- Indexes for common BI queries
CREATE INDEX idx_orders_customer_id ON orders(customer_id);
CREATE INDEX idx_orders_order_date ON orders(order_date);
CREATE INDEX idx_order_items_order_id ON order_items(order_id);
CREATE INDEX idx_order_items_product_id ON order_items(product_id);
CREATE INDEX idx_reviews_customer_id ON reviews(customer_id);
CREATE INDEX idx_products_category_id ON products(category_id);
