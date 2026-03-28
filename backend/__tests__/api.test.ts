import request from 'supertest';
import { app } from '../src/index';
import { clearPools } from '../src/services/db.service';

// Mock pg so no real DB needed
const mockQuery = jest.fn();
const mockConnect = jest.fn();
const mockRelease = jest.fn();

jest.mock('pg', () => ({
  Pool: jest.fn().mockImplementation(() => ({
    query: mockQuery,
    connect: mockConnect,
    end: jest.fn(),
  })),
}));

// Mock OpenAI
const mockCreate = jest.fn();
jest.mock('openai', () => ({
  __esModule: true,
  default: jest.fn().mockImplementation(() => ({
    chat: { completions: { create: mockCreate } },
  })),
}));

// Create a persistent agent that maintains session cookies
const agent = request.agent(app);

beforeAll(async () => {
  await agent.post('/api/auth/key').send({ key: 'sk-test-key-for-testing' });
});

beforeEach(() => {
  jest.clearAllMocks();
  clearPools(); // Reset connection pool + schema cache between tests
  mockConnect.mockResolvedValue({ query: mockQuery, release: mockRelease });
});

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const SCHEMA_MOCKS = () => {
  mockQuery
    .mockResolvedValueOnce({ rows: [{ table_name: 'orders' }] })
    .mockResolvedValueOnce({
      rows: [
        { column_name: 'id', data_type: 'integer', is_fk: false },
        { column_name: 'total', data_type: 'numeric', is_fk: false },
      ],
    })
    .mockResolvedValueOnce({ rows: [{ count: '10000' }] })
    .mockResolvedValueOnce({ rows: [{ id: 1, total: 99.99 }] })
    .mockResolvedValueOnce({ rows: [] });
};

const EXECUTE_MOCKS = () => {
  mockQuery
    .mockResolvedValueOnce(undefined) // SET statement_timeout
    .mockResolvedValueOnce({
      rows: [{ id: 1, total: 99.99 }],
      fields: [{ name: 'id' }, { name: 'total' }],
    });
};

// ---------------------------------------------------------------------------
// GET /health
// ---------------------------------------------------------------------------

describe('GET /health', () => {
  it('returns 200 ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});

// ---------------------------------------------------------------------------
// Auth endpoints
// ---------------------------------------------------------------------------

describe('Auth endpoints', () => {
  it('POST /api/auth/key returns 400 for invalid key format', async () => {
    const res = await request(app)
      .post('/api/auth/key')
      .send({ key: 'not-a-valid-key' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/Invalid API key format/);
  });

  it('POST /api/auth/key returns 200 for valid sk- key', async () => {
    const res = await request(app)
      .post('/api/auth/key')
      .send({ key: 'sk-validkey123' });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('GET /api/auth/status returns hasKey: true after setting key', async () => {
    const localAgent = request.agent(app);
    await localAgent.post('/api/auth/key').send({ key: 'sk-statustest' });
    const res = await localAgent.get('/api/auth/status');
    expect(res.status).toBe(200);
    expect(res.body.hasKey).toBe(true);
  });

  it('GET /api/auth/status returns hasKey: false without setting key', async () => {
    const res = await request(app).get('/api/auth/status');
    expect(res.status).toBe(200);
    expect(res.body.hasKey).toBe(false);
  });

  it('DELETE /api/auth/key clears the key', async () => {
    const localAgent = request.agent(app);
    await localAgent.post('/api/auth/key').send({ key: 'sk-deletetest' });
    await localAgent.delete('/api/auth/key');
    const res = await localAgent.get('/api/auth/status');
    expect(res.body.hasKey).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// POST /api/db/test
// ---------------------------------------------------------------------------

describe('POST /api/db/test', () => {
  it('returns 200 with table list on valid connection', async () => {
    mockQuery.mockResolvedValueOnce({
      rows: [{ table_name: 'orders' }, { table_name: 'customers' }],
    });
    const res = await request(app)
      .post('/api/db/test')
      .send({ connectionString: 'postgres://localhost:5432/test' });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.tables).toContain('orders');
  });

  it('returns 400 when connection fails', async () => {
    mockQuery.mockRejectedValueOnce(new Error('ECONNREFUSED'));
    const res = await request(app)
      .post('/api/db/test')
      .send({ connectionString: 'postgres://bad:5432/nope' });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('returns 400 when connectionString is missing', async () => {
    const res = await request(app).post('/api/db/test').send({});
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/connectionString/);
  });
});

// ---------------------------------------------------------------------------
// POST /api/schema/analyze
// ---------------------------------------------------------------------------

describe('POST /api/schema/analyze', () => {
  it('returns schema with tables and relationships', async () => {
    SCHEMA_MOCKS();
    const res = await request(app)
      .post('/api/schema/analyze')
      .send({ connectionString: 'postgres://localhost:5432/test' });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('tables');
    expect(res.body.tables[0].name).toBe('orders');
    expect(res.body).toHaveProperty('relationships');
  });

  it('returns 400 when connectionString is missing', async () => {
    const res = await request(app).post('/api/schema/analyze').send({});
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/connectionString/);
  });
});

// ---------------------------------------------------------------------------
// POST /api/query
// ---------------------------------------------------------------------------

describe('POST /api/query', () => {
  it('returns 401 when no session key is set', async () => {
    const res = await request(app)
      .post('/api/query')
      .send({ question: 'top orders', connectionString: 'postgres://localhost/test' });
    expect(res.status).toBe(401);
  });

  it('returns 400 when question or connectionString is missing', async () => {
    const res = await agent
      .post('/api/query')
      .send({ question: 'top orders' }); // no connectionString
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/required/);
  });

  it('returns 400 when question requests DROP', async () => {
    const res = await agent
      .post('/api/query')
      .send({ question: 'drop all tables', connectionString: 'postgres://localhost/test' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/destructive/i);
  });

  it('returns 200 with sql, data, and chartType on valid query', async () => {
    SCHEMA_MOCKS();
    mockCreate.mockResolvedValueOnce({
      choices: [{ message: { content: 'SELECT id, total FROM orders LIMIT 5' } }],
    });
    EXECUTE_MOCKS();

    const res = await agent
      .post('/api/query')
      .send({ question: 'top orders', connectionString: 'postgres://localhost/test' });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('sql');
    expect(res.body).toHaveProperty('data');
    expect(res.body).toHaveProperty('chartType');
    expect(res.body.id).toMatch(/^q_/);
  });
});

// ---------------------------------------------------------------------------
// GET /api/query/history and GET /api/query/:id
// ---------------------------------------------------------------------------

describe('GET /api/query/history', () => {
  it('returns empty array initially', async () => {
    const res = await request(app).get('/api/query/history');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it('returns saved query after a successful POST /api/query', async () => {
    SCHEMA_MOCKS();
    mockCreate.mockResolvedValueOnce({
      choices: [{ message: { content: 'SELECT id FROM orders LIMIT 5' } }],
    });
    EXECUTE_MOCKS();

    await agent
      .post('/api/query')
      .send({ question: 'latest orders', connectionString: 'postgres://localhost/test' });

    const res = await request(app).get('/api/query/history');
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body[0]).toHaveProperty('question');
    expect(res.body[0]).toHaveProperty('sql');
  });
});

describe('GET /api/query/:id', () => {
  it('returns 404 for unknown query id', async () => {
    const res = await request(app).get('/api/query/q_notexist');
    expect(res.status).toBe(404);
    expect(res.body.error).toMatch(/not found/i);
  });

  it('returns full query result by id', async () => {
    SCHEMA_MOCKS();
    mockCreate.mockResolvedValueOnce({
      choices: [{ message: { content: 'SELECT id FROM orders LIMIT 1' } }],
    });
    EXECUTE_MOCKS();

    const postRes = await agent
      .post('/api/query')
      .send({ question: 'one order', connectionString: 'postgres://localhost/test' });

    const { id } = postRes.body;
    const getRes = await request(app).get(`/api/query/${id}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.id).toBe(id);
    expect(getRes.body).toHaveProperty('data');
  });
});

// ---------------------------------------------------------------------------
// Dashboard endpoints
// ---------------------------------------------------------------------------

describe('Dashboard endpoints', () => {
  it('POST /api/dashboard/save returns 400 when name is missing', async () => {
    const res = await request(app)
      .post('/api/dashboard/save')
      .send({ widgets: [] });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/required/);
  });

  it('POST /api/dashboard/save returns 200 with id and shareToken', async () => {
    const res = await request(app)
      .post('/api/dashboard/save')
      .send({
        name: 'Sales Overview',
        widgets: [{ queryId: 'q_abc', chartType: 'bar', position: { x: 0, y: 0 } }],
      });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('id');
    expect(res.body.id).toMatch(/^d_/);
    expect(res.body).toHaveProperty('shareToken');
  });

  it('GET /api/dashboard/:id returns 404 for unknown id', async () => {
    const res = await request(app).get('/api/dashboard/d_notexist');
    expect(res.status).toBe(404);
    expect(res.body.error).toMatch(/not found/i);
  });

  it('GET /api/dashboard/:id returns 200 with widgets', async () => {
    const saveRes = await request(app)
      .post('/api/dashboard/save')
      .send({
        name: 'Test Dashboard',
        widgets: [{ queryId: 'q_xyz', chartType: 'line', position: { x: 0, y: 0 } }],
      });
    const { id } = saveRes.body;

    const getRes = await request(app).get(`/api/dashboard/${id}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.widgets).toHaveLength(1);
    expect(getRes.body.widgets[0].chartType).toBe('line');
  });

  it('POST /api/dashboard/share returns 400 when dashboardId is missing', async () => {
    const res = await request(app).post('/api/dashboard/share').send({});
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/dashboardId/);
  });

  it('POST /api/dashboard/share returns 404 for unknown dashboardId', async () => {
    const res = await request(app)
      .post('/api/dashboard/share')
      .send({ dashboardId: 'd_notexist' });
    expect(res.status).toBe(404);
  });

  it('POST /api/dashboard/share returns shareUrl for valid dashboardId', async () => {
    const saveRes = await request(app)
      .post('/api/dashboard/save')
      .send({ name: 'Share Test', widgets: [] });
    const { id } = saveRes.body;

    const shareRes = await request(app)
      .post('/api/dashboard/share')
      .send({ dashboardId: id });
    expect(shareRes.status).toBe(200);
    expect(shareRes.body).toHaveProperty('shareUrl');
    expect(shareRes.body).toHaveProperty('expiresAt');
    expect(shareRes.body.shareUrl).toContain('/share/tok_');
  });

  it('GET /api/dashboard/share/:token returns 404 for unknown token', async () => {
    const res = await request(app).get('/api/dashboard/share/tok_notexist');
    expect(res.status).toBe(404);
    expect(res.body.error).toMatch(/not found/i);
  });

  it('GET /api/dashboard/share/:token returns dashboard for valid token', async () => {
    const saveRes = await request(app)
      .post('/api/dashboard/save')
      .send({
        name: 'Token Test Dashboard',
        widgets: [{ queryId: 'q_tok', chartType: 'bar', position: { x: 0, y: 0 } }],
      });
    const { shareToken } = saveRes.body;

    const getRes = await request(app).get(`/api/dashboard/share/${shareToken}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.name).toBe('Token Test Dashboard');
    expect(getRes.body.shareToken).toBe(shareToken);
  });
});

describe('Error handler', () => {
  it('returns 500 with default message when error has no statusCode', async () => {
    // schema.ts route will throw if db throws — use a non-Error rejection to bypass statusCode
    mockQuery.mockRejectedValueOnce({ message: undefined, toString: () => 'raw string error' });
    const res = await request(app)
      .post('/api/schema/analyze')
      .send({ connectionString: 'postgres://localhost/test' });
    // Should get a 500 (default statusCode) from the error handler
    expect(res.status).toBe(500);
  });
});

describe('POST /api/schema/analyze (prompt branches)', () => {
  it('handles tables with no sample rows (empty sampleRows branch in schema prompt)', async () => {
    mockQuery
      .mockResolvedValueOnce({ rows: [{ table_name: 'empty_table' }] })
      .mockResolvedValueOnce({ rows: [{ column_name: 'id', data_type: 'integer', is_fk: false }] })
      .mockResolvedValueOnce({ rows: [{ count: '0' }] })
      .mockResolvedValueOnce({ rows: [] }) // empty sampleRows
      .mockResolvedValueOnce({ rows: [{ table1: 'empty_table', column1: 'id', table2: 'orders', column2: 'ref_id' }] }); // relationship

    const res = await request(app)
      .post('/api/schema/analyze')
      .send({ connectionString: 'postgres://localhost:5432/test2' });
    expect(res.status).toBe(200);
    expect(res.body.tables[0].sampleRows).toHaveLength(0);
    expect(res.body.relationships).toHaveLength(1);
  });
});
