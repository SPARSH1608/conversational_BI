/**
 * Demo database seed script
 * Generates realistic ecommerce data using Faker.js
 *
 * Usage: npm run seed:demo
 * Requires: DATABASE_URL in backend/.env
 */

import 'dotenv/config';
import { Pool } from 'pg';
import { faker } from '@faker-js/faker';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL?.includes('neon.tech') ? { rejectUnauthorized: false } : false,
});

// ── Config ────────────────────────────────────────────────────────────────────
const NUM_CUSTOMERS = 2000;
const NUM_PRODUCTS  = 150;
const NUM_ORDERS    = 12000;
const MONTHS_BACK   = 12;

// ── Categories + product templates ───────────────────────────────────────────
const CATEGORIES: { name: string; adjectives: string[]; nouns: string[] }[] = [
  {
    name: 'Electronics',
    adjectives: ['Smart', 'Wireless', 'Portable', 'Ultra', 'Pro', 'Slim'],
    nouns: ['Speaker', 'Headphones', 'Tablet', 'Charger', 'Monitor', 'Keyboard', 'Webcam', 'Router'],
  },
  {
    name: 'Clothing',
    adjectives: ['Classic', 'Slim-Fit', 'Relaxed', 'Premium', 'Athletic', 'Vintage'],
    nouns: ['T-Shirt', 'Hoodie', 'Jeans', 'Jacket', 'Sneakers', 'Cap', 'Shorts', 'Sweater'],
  },
  {
    name: 'Home & Garden',
    adjectives: ['Modern', 'Rustic', 'Compact', 'Deluxe', 'Ergonomic', 'Foldable'],
    nouns: ['Lamp', 'Planter', 'Cushion', 'Shelf', 'Rug', 'Candle', 'Mirror', 'Organizer'],
  },
  {
    name: 'Sports & Outdoors',
    adjectives: ['Lightweight', 'Heavy-Duty', 'All-Weather', 'Pro-Grade', 'Compact', 'Adjustable'],
    nouns: ['Backpack', 'Water Bottle', 'Yoga Mat', 'Resistance Band', 'Tent', 'Bike Lock', 'Gloves'],
  },
  {
    name: 'Books & Media',
    adjectives: ['Bestselling', 'Illustrated', 'Collector\'s', 'Revised', 'Complete', 'Essential'],
    nouns: ['Novel', 'Cookbook', 'Planner', 'Journal', 'Guide', 'Atlas', 'Workbook'],
  },
  {
    name: 'Beauty & Health',
    adjectives: ['Organic', 'Hydrating', 'Natural', 'Brightening', 'Daily', 'Gentle'],
    nouns: ['Serum', 'Moisturizer', 'Shampoo', 'Vitamins', 'Sunscreen', 'Face Mask', 'Lip Balm'],
  },
  {
    name: 'Toys & Games',
    adjectives: ['Interactive', 'Educational', 'Creative', 'Classic', 'Deluxe', 'Mini'],
    nouns: ['Puzzle', 'Board Game', 'Building Set', 'Action Figure', 'Card Game', 'Craft Kit'],
  },
  {
    name: 'Kitchen',
    adjectives: ['Non-Stick', 'Stainless', 'Smart', 'Compact', 'Professional', 'Eco-Friendly'],
    nouns: ['Pan', 'Knife Set', 'Blender', 'Storage Container', 'Cutting Board', 'Coffee Maker'],
  },
];

const US_STATES = [
  'CA','TX','NY','FL','WA','IL','PA','OH','GA','NC',
  'AZ','CO','MA','MI','NV','OR','MN','IN','TN','MO',
];

// ── Helpers ───────────────────────────────────────────────────────────────────
function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/** Seasonal order weight: peak Nov-Dec, dip Jan-Feb */
function seasonalDate(): Date {
  const now = new Date();
  const start = new Date(now);
  start.setMonth(start.getMonth() - MONTHS_BACK);

  while (true) {
    const d = faker.date.between({ from: start, to: now });
    const month = d.getMonth(); // 0=Jan
    // weight: Dec(11)=0.18, Nov(10)=0.14, Jul(6)=0.10, Jan(0)=0.06
    const weights = [0.06,0.06,0.07,0.08,0.09,0.09,0.10,0.09,0.08,0.09,0.14,0.18,0.07];
    if (Math.random() < (weights[month] ?? 0.08) * 4) return d;
  }
}

// ── Schema ────────────────────────────────────────────────────────────────────
async function createSchema(client: import('pg').PoolClient) {
  await client.query(`
    DROP TABLE IF EXISTS reviews     CASCADE;
    DROP TABLE IF EXISTS order_items CASCADE;
    DROP TABLE IF EXISTS orders      CASCADE;
    DROP TABLE IF EXISTS products    CASCADE;
    DROP TABLE IF EXISTS categories  CASCADE;
    DROP TABLE IF EXISTS customers   CASCADE;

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
  `);
  console.log('✓ Schema created');
}

// ── Seed categories ───────────────────────────────────────────────────────────
async function seedCategories(client: import('pg').PoolClient): Promise<number[]> {
  const ids: number[] = [];
  for (const cat of CATEGORIES) {
    const { rows } = await client.query(
      'INSERT INTO categories (name) VALUES ($1) RETURNING id',
      [cat.name]
    );
    ids.push(rows[0].id);
  }
  console.log(`✓ ${ids.length} categories`);
  return ids;
}

// ── Seed products ─────────────────────────────────────────────────────────────
async function seedProducts(
  client: import('pg').PoolClient,
  categoryIds: number[]
): Promise<{ id: number; price: number }[]> {
  const products: { id: number; price: number }[] = [];
  const perCategory = Math.ceil(NUM_PRODUCTS / CATEGORIES.length);

  for (let ci = 0; ci < CATEGORIES.length; ci++) {
    const cat = CATEGORIES[ci];
    const catId = categoryIds[ci];
    for (let j = 0; j < perCategory && products.length < NUM_PRODUCTS; j++) {
      const adj = pick(cat.adjectives);
      const noun = pick(cat.nouns);
      const brand = faker.company.name().split(' ')[0];
      const name = `${brand} ${adj} ${noun}`;
      // Price ranges differ by category
      const priceRanges: Record<string, [number, number]> = {
        'Electronics':      [29, 999],
        'Clothing':         [15, 149],
        'Home & Garden':    [12, 299],
        'Sports & Outdoors':[18, 249],
        'Books & Media':    [8,   49],
        'Beauty & Health':  [9,   89],
        'Toys & Games':     [14,  99],
        'Kitchen':          [19, 199],
      };
      const [lo, hi] = priceRanges[cat.name] ?? [10, 200];
      const price = parseFloat((Math.random() * (hi - lo) + lo).toFixed(2));

      const { rows } = await client.query(
        'INSERT INTO products (name, category_id, price) VALUES ($1,$2,$3) RETURNING id',
        [name, catId, price]
      );
      products.push({ id: rows[0].id, price });
    }
  }
  console.log(`✓ ${products.length} products`);
  return products;
}

// ── Seed customers ────────────────────────────────────────────────────────────
async function seedCustomers(client: import('pg').PoolClient): Promise<number[]> {
  const ids: number[] = [];
  const emails = new Set<string>();
  const CHUNK = 200;

  for (let offset = 0; offset < NUM_CUSTOMERS; offset += CHUNK) {
    const values: unknown[] = [];
    const placeholders: string[] = [];
    let count = 0;

    while (count < CHUNK && offset + count < NUM_CUSTOMERS) {
      let email = faker.internet.email().toLowerCase();
      while (emails.has(email)) email = faker.internet.email().toLowerCase();
      emails.add(email);

      const name = faker.person.fullName();
      const state = pick(US_STATES);
      const createdAt = faker.date.past({ years: 2 });
      const base = count * 4;
      placeholders.push(`($${base+1},$${base+2},$${base+3},$${base+4})`);
      values.push(name, email, state, createdAt);
      count++;
    }

    const { rows } = await client.query(
      `INSERT INTO customers (name, email, state, created_at) VALUES ${placeholders.join(',')} RETURNING id`,
      values
    );
    rows.forEach(r => ids.push(r.id));
    process.stdout.write(`\r  customers ${ids.length}/${NUM_CUSTOMERS}`);
  }
  console.log(`\n✓ ${ids.length} customers`);
  return ids;
}

// ── Seed orders + order_items ─────────────────────────────────────────────────
async function seedOrders(
  client: import('pg').PoolClient,
  customerIds: number[],
  products: { id: number; price: number }[]
): Promise<void> {
  let inserted = 0;
  const CHUNK = 200;

  for (let offset = 0; offset < NUM_ORDERS; offset += CHUNK) {
    const batchSize = Math.min(CHUNK, NUM_ORDERS - offset);

    // Insert orders batch
    const orderVals: unknown[] = [];
    const orderPlaceholders: string[] = [];
    const orderDates: Date[] = [];
    for (let i = 0; i < batchSize; i++) {
      const customerId = pick(customerIds);
      const orderDate = seasonalDate();
      orderDates.push(orderDate);
      const base = i * 2;
      orderPlaceholders.push(`($${base+1},$${base+2})`);
      orderVals.push(customerId, orderDate);
    }
    const { rows: orderRows } = await client.query(
      `INSERT INTO orders (customer_id, order_date) VALUES ${orderPlaceholders.join(',')} RETURNING id`,
      orderVals
    );

    // Insert order_items for each order
    const itemVals: unknown[] = [];
    const itemPlaceholders: string[] = [];
    const orderTotals: Map<number, number> = new Map();

    for (const row of orderRows) {
      const orderId = row.id;
      const numItems = Math.floor(Math.random() * 3) + 1; // 1-3 items
      let orderTotal = 0;
      for (let k = 0; k < numItems; k++) {
        const product = pick(products);
        const qty = Math.floor(Math.random() * 3) + 1;
        const unitPrice = product.price;
        orderTotal += qty * unitPrice;
        const base = itemVals.length;
        itemPlaceholders.push(`($${base+1},$${base+2},$${base+3},$${base+4})`);
        itemVals.push(orderId, product.id, qty, unitPrice);
      }
      orderTotals.set(orderId, parseFloat(orderTotal.toFixed(2)));
    }

    await client.query(
      `INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES ${itemPlaceholders.join(',')}`,
      itemVals
    );

    // Update totals
    for (const [orderId, total] of orderTotals) {
      await client.query('UPDATE orders SET total=$1 WHERE id=$2', [total, orderId]);
    }

    inserted += batchSize;
    process.stdout.write(`\r  orders ${inserted}/${NUM_ORDERS}`);
  }
  console.log(`\n✓ ${inserted} orders with items`);
}

// ── Seed reviews ──────────────────────────────────────────────────────────────
async function seedReviews(
  client: import('pg').PoolClient,
  customerIds: number[],
  products: { id: number; price: number }[]
): Promise<void> {
  const numReviews = Math.floor(NUM_CUSTOMERS * 1.5); // ~3000
  const CHUNK = 500;
  let inserted = 0;

  for (let offset = 0; offset < numReviews; offset += CHUNK) {
    const batchSize = Math.min(CHUNK, numReviews - offset);
    const vals: unknown[] = [];
    const placeholders: string[] = [];

    for (let i = 0; i < batchSize; i++) {
      const customerId = pick(customerIds);
      const productId = pick(products).id;
      // Skew ratings toward 4-5 (realistic distribution)
      const rand = Math.random();
      const rating = rand < 0.05 ? 1 : rand < 0.10 ? 2 : rand < 0.20 ? 3 : rand < 0.50 ? 4 : 5;
      const createdAt = faker.date.past({ years: 1 });
      const base = i * 4;
      placeholders.push(`($${base+1},$${base+2},$${base+3},$${base+4})`);
      vals.push(customerId, productId, rating, createdAt);
    }

    await client.query(
      `INSERT INTO reviews (customer_id, product_id, rating, created_at) VALUES ${placeholders.join(',')}`,
      vals
    );
    inserted += batchSize;
  }
  console.log(`✓ ${inserted} reviews`);
}

// ── Indexes ───────────────────────────────────────────────────────────────────
async function createIndexes(client: import('pg').PoolClient) {
  await client.query(`
    CREATE INDEX idx_orders_customer_id    ON orders(customer_id);
    CREATE INDEX idx_orders_order_date     ON orders(order_date);
    CREATE INDEX idx_order_items_order_id  ON order_items(order_id);
    CREATE INDEX idx_order_items_product_id ON order_items(product_id);
    CREATE INDEX idx_reviews_customer_id   ON reviews(customer_id);
    CREATE INDEX idx_reviews_product_id    ON reviews(product_id);
    CREATE INDEX idx_products_category_id  ON products(category_id);
  `);
  console.log('✓ Indexes created');
}

// ── Main ──────────────────────────────────────────────────────────────────────
async function main() {
  if (!process.env.DATABASE_URL) {
    console.error('❌  DATABASE_URL not set in backend/.env');
    process.exit(1);
  }

  console.log('🌱 Seeding demo database...');
  console.log(`   ${process.env.DATABASE_URL.replace(/:[^:@]+@/, ':***@')}\n`);

  const client = await pool.connect();
  try {
    await createSchema(client);
    const categoryIds = await seedCategories(client);
    const products    = await seedProducts(client, categoryIds);
    const customerIds = await seedCustomers(client);
    await seedOrders(client, customerIds, products);
    await seedReviews(client, customerIds, products);
    await createIndexes(client);

    // Summary
    const counts = await client.query(`
      SELECT
        (SELECT COUNT(*) FROM categories)  AS categories,
        (SELECT COUNT(*) FROM customers)   AS customers,
        (SELECT COUNT(*) FROM products)    AS products,
        (SELECT COUNT(*) FROM orders)      AS orders,
        (SELECT COUNT(*) FROM order_items) AS order_items,
        (SELECT COUNT(*) FROM reviews)     AS reviews
    `);
    console.log('\n📊 Final row counts:');
    console.table(counts.rows[0]);
    console.log('\n✅  Done! Connect with:');
    console.log(`   ${process.env.DATABASE_URL.replace(/:[^:@]+@/, ':***@')}`);
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch(err => {
  console.error('❌ Seed failed:', err.message);
  process.exit(1);
});
