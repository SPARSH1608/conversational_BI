import { runQuery } from '../src/services/query.service';
import { Schema } from '../src/types';

// Mock all dependencies
jest.mock('../src/services/db.service');
jest.mock('../src/services/llm.service');
jest.mock('../src/services/safety.service', () => ({
  ...jest.requireActual('../src/services/safety.service'),
}));

import * as db from '../src/services/db.service';
import * as llm from '../src/services/llm.service';

const mockGetSchema = db.getSchema as jest.Mock;
const mockExecute = db.execute as jest.Mock;
const mockGenerateSQL = llm.generateSQL as jest.Mock;

const mockSchema: Schema = {
  tables: [
    {
      name: 'orders',
      columns: [
        { name: 'id', type: 'integer', isFK: false },
        { name: 'total', type: 'numeric', isFK: false },
      ],
      rowCount: 10000,
      sampleRows: [{ id: 1, total: 99.99 }],
    },
  ],
  relationships: [],
  summary: '1 table, 2 columns',
};

beforeEach(() => {
  jest.clearAllMocks();
  mockGetSchema.mockResolvedValue(mockSchema);
});

describe('runQuery', () => {
  it('throws 400 for unsafe question (destructive intent)', async () => {
    await expect(
      runQuery('drop all tables', 'postgres://localhost/test', [], 'sk-test')
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  it('throws 500 when LLM returns error object', async () => {
    mockGenerateSQL.mockResolvedValueOnce({ error: 'Could not generate valid SQL after 3 attempts' });
    await expect(
      runQuery('top orders', 'postgres://localhost/test', [], 'sk-test')
    ).rejects.toMatchObject({ statusCode: 500 });
  });

  it('throws 400 when LLM returns destructive SQL', async () => {
    mockGenerateSQL.mockResolvedValueOnce({ sql: 'DROP TABLE orders' });
    await expect(
      runQuery('top orders', 'postgres://localhost/test', [], 'sk-test')
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  it('retries and throws 500 when execute fails all 3 attempts', async () => {
    mockGenerateSQL
      .mockResolvedValueOnce({ sql: 'SELECT id FROM orders' })
      .mockResolvedValueOnce({ sql: 'SELECT id FROM orders' })
      .mockResolvedValueOnce({ sql: 'SELECT id FROM orders' });
    mockExecute.mockRejectedValue(new Error('syntax error at or near "FROM"'));

    await expect(
      runQuery('top orders', 'postgres://localhost/test', [], 'sk-test')
    ).rejects.toMatchObject({ statusCode: 500 });

    expect(mockExecute).toHaveBeenCalledTimes(3);
  });

  it('succeeds on retry after first execute failure', async () => {
    mockGenerateSQL
      .mockResolvedValueOnce({ sql: 'SELECT id FROM orders' })
      .mockResolvedValueOnce({ sql: 'SELECT id, total FROM orders' });
    mockExecute
      .mockRejectedValueOnce(new Error('column does not exist'))
      .mockResolvedValueOnce({
        rows: [{ id: 1, total: 99.99 }],
        columns: ['id', 'total'],
      });

    const result = await runQuery('top orders', 'postgres://localhost/test', [], 'sk-test');
    expect(result).toHaveProperty('sql');
    expect(result.rowCount).toBe(1);
  });
});
