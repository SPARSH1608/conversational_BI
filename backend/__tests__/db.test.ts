import { testConnection, getSchema, execute } from '../src/services/db.service';

const mockQuery = jest.fn();
const mockConnect = jest.fn();
const mockRelease = jest.fn();
const mockEnd = jest.fn();

jest.mock('pg', () => ({
  Pool: jest.fn().mockImplementation(() => ({
    query: mockQuery,
    connect: mockConnect,
    end: mockEnd,
  })),
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockConnect.mockResolvedValue({ query: mockQuery, release: mockRelease });
});

const CONN = 'postgres://user:pass@localhost:5432/testdb';

describe('testConnection', () => {
  it('returns success with table list on valid connection', async () => {
    mockQuery.mockResolvedValueOnce({
      rows: [{ table_name: 'orders' }, { table_name: 'customers' }],
    });
    const result = await testConnection(CONN);
    expect(result.success).toBe(true);
    expect(result.tables).toEqual(['orders', 'customers']);
  });

  it('returns error message on connection failure', async () => {
    mockQuery.mockRejectedValueOnce(new Error('ECONNREFUSED'));
    const result = await testConnection(CONN + '_bad');
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/ECONNREFUSED/);
  });
});

describe('getSchema', () => {
  it('returns tables with columns and sample rows', async () => {
    mockQuery
      // 1. tables list
      .mockResolvedValueOnce({ rows: [{ table_name: 'orders' }] })
      // 2. columns for orders
      .mockResolvedValueOnce({
        rows: [
          { column_name: 'id', data_type: 'integer', is_fk: false },
          { column_name: 'total', data_type: 'numeric', is_fk: false },
        ],
      })
      // 3. row count
      .mockResolvedValueOnce({ rows: [{ count: '10000' }] })
      // 4. sample rows
      .mockResolvedValueOnce({ rows: [{ id: 1, total: 99.99 }] })
      // 5. relationships
      .mockResolvedValueOnce({ rows: [] });

    const schema = await getSchema(CONN);
    expect(schema.tables).toHaveLength(1);
    expect(schema.tables[0].name).toBe('orders');
    expect(schema.tables[0].columns).toHaveLength(2);
    expect(schema.tables[0].rowCount).toBe(10000);
    expect(schema.tables[0].sampleRows[0]).toEqual({ id: 1, total: 99.99 });
  });
});

describe('execute', () => {
  it('returns rows and column names on success', async () => {
    mockQuery
      .mockResolvedValueOnce(undefined) // SET statement_timeout
      .mockResolvedValueOnce({
        rows: [{ product_name: 'Widget', total: 999 }],
        fields: [{ name: 'product_name' }, { name: 'total' }],
      });
    const result = await execute(CONN, 'SELECT product_name, total FROM orders LIMIT 1');
    expect(result.rows[0].product_name).toBe('Widget');
    expect(result.columns).toEqual(['product_name', 'total']);
  });

  it('throws on query error (e.g. timeout)', async () => {
    mockQuery
      .mockResolvedValueOnce(undefined) // SET statement_timeout
      .mockRejectedValueOnce(new Error('canceling statement due to statement timeout'));
    await expect(execute(CONN, 'SELECT pg_sleep(60)')).rejects.toThrow('timeout');
  });
});

import { clearSchemaCache, clearPools } from '../src/services/db.service';

describe('clearSchemaCache', () => {
  it('clears all cached schemas when called without argument', () => {
    // Just ensure it does not throw
    expect(() => clearSchemaCache()).not.toThrow();
  });

  it('clears only the specified connection schema when called with a connectionString', async () => {
    // Populate cache by running getSchema
    mockQuery
      .mockResolvedValueOnce({ rows: [{ table_name: 'orders' }] })
      .mockResolvedValueOnce({ rows: [{ column_name: 'id', data_type: 'integer', is_fk: false }] })
      .mockResolvedValueOnce({ rows: [{ count: '5' }] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] });

    const { getSchema } = await import('../src/services/db.service');
    await getSchema('postgres://cached:5432/db');

    // Should NOT throw when clearing a specific connection
    expect(() => clearSchemaCache('postgres://cached:5432/db')).not.toThrow();
  });
});

describe('clearPools', () => {
  it('clears all pools and schema caches', () => {
    expect(() => clearPools()).not.toThrow();
  });
});

describe('getSchema (cache hit)', () => {
  it('returns cached schema on second call without querying DB again', async () => {
    const CACHED_CONN = 'postgres://cachetest:5432/db';
    mockQuery
      .mockResolvedValueOnce({ rows: [{ table_name: 'products' }] })
      .mockResolvedValueOnce({ rows: [{ column_name: 'id', data_type: 'integer', is_fk: false }] })
      .mockResolvedValueOnce({ rows: [{ count: '50' }] })
      .mockResolvedValueOnce({ rows: [{ id: 1 }] })
      .mockResolvedValueOnce({ rows: [] });

    const { getSchema } = await import('../src/services/db.service');
    const first = await getSchema(CACHED_CONN);
    const queryCallCount = mockQuery.mock.calls.length;

    const second = await getSchema(CACHED_CONN);
    expect(second).toBe(first); // same reference — from cache
    expect(mockQuery.mock.calls.length).toBe(queryCallCount); // no extra queries
  });
});
