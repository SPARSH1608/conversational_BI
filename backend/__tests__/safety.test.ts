import {
  validateSQL,
  validateQuestion,
  ensureLimit,
} from '../src/services/safety.service';

describe('validateSQL — blocked keywords', () => {
  test.each([
    ['DROP TABLE users'],
    ['DELETE FROM orders'],
    ['UPDATE customers SET email = "x"'],
    ['INSERT INTO logs VALUES (1)'],
    ['TRUNCATE TABLE sessions'],
    ['ALTER TABLE users ADD COLUMN foo INT'],
    ['CREATE TABLE hacked (id INT)'],
    ['GRANT ALL ON users TO hacker'],
    ['REVOKE SELECT ON orders FROM app'],
  ])('blocks: %s', (sql) => {
    expect(validateSQL(sql).safe).toBe(false);
  });
});

describe('validateSQL — injection patterns', () => {
  test.each([
    ["'; DROP TABLE users; --"],
    ['SELECT * UNION ALL SELECT password FROM users'],
    ['SELECT /* bypass */ * FROM users'],
  ])('blocks injection: %s', (sql) => {
    expect(validateSQL(sql).safe).toBe(false);
  });
});

describe('validateSQL — allowed queries', () => {
  test.each([
    ['SELECT * FROM orders WHERE id = 1'],
    ['SELECT product_name, SUM(total) FROM orders GROUP BY product_name ORDER BY SUM(total) DESC LIMIT 5'],
    ["WITH recent AS (SELECT * FROM orders WHERE order_date > NOW() - INTERVAL '30 days') SELECT * FROM recent"],
    ['SELECT ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY total DESC), id FROM orders'],
  ])('allows: %s', (sql) => {
    expect(validateSQL(sql).safe).toBe(true);
  });
});

describe('validateSQL — limits', () => {
  it('blocks queries over 5000 characters', () => {
    const longSQL = 'SELECT ' + 'a,'.repeat(2500);
    expect(validateSQL(longSQL).safe).toBe(false);
    expect(validateSQL(longSQL).reason).toMatch(/5000/);
  });

  it('is case-insensitive (dRoP TaBlE)', () => {
    expect(validateSQL('dRoP TaBlE users').safe).toBe(false);
  });
});

describe('ensureLimit', () => {
  it('appends LIMIT 1000 when no LIMIT clause present', () => {
    expect(ensureLimit('SELECT * FROM orders')).toBe('SELECT * FROM orders LIMIT 1000');
  });

  it('does not change query that already has LIMIT', () => {
    expect(ensureLimit('SELECT * FROM orders LIMIT 5')).toBe('SELECT * FROM orders LIMIT 5');
  });

  it('removes trailing semicolon before appending LIMIT', () => {
    expect(ensureLimit('SELECT * FROM orders;')).toBe('SELECT * FROM orders LIMIT 1000');
  });
});

describe('validateQuestion', () => {
  it('blocks "drop all users"', () => {
    expect(validateQuestion('drop all users').safe).toBe(false);
  });

  it('blocks "delete all orders from last year"', () => {
    expect(validateQuestion('delete all orders from last year').safe).toBe(false);
  });

  it('allows normal analytics questions', () => {
    expect(validateQuestion('top 5 products by revenue').safe).toBe(true);
    expect(validateQuestion('orders by day past 30 days').safe).toBe(true);
    expect(validateQuestion('customers with more than 10 orders').safe).toBe(true);
  });
});
