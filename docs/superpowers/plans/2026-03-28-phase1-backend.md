# Phase 1: Full Backend Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a production-ready Express/TypeScript backend with DB introspection, OpenAI SQL generation, query safety, chart recommendations, dashboard management, and a 90%+ Jest test suite.

**Architecture:** Flat Express + Services pattern. Routes stay thin and delegate to services. All business logic lives in `src/services/`. In-memory Maps for query history and dashboards (no metadata DB needed in Phase 1).

**Tech Stack:** Node.js 20, Express 4, TypeScript 5, `pg` (PostgreSQL), OpenAI SDK v4, Jest 29, Supertest 7, `uuid`

---

## File Map

| File | Responsibility |
|------|---------------|
| `src/types/index.ts` | All shared TypeScript types |
| `src/services/safety.service.ts` | Block destructive SQL keywords + injection patterns |
| `src/services/chart.service.ts` | Auto-detect chart type from result shape |
| `src/services/db.service.ts` | Connection pooling, schema introspection, query execution |
| `src/services/llm.service.ts` | OpenAI GPT-4o calls, per-request API key |
| `src/services/dashboard.service.ts` | In-memory CRUD + share token generation |
| `src/services/query.service.ts` | Orchestrates safety → schema → LLM → execute → chart pipeline |
| `src/prompts/schema.ts` | Builds system prompt from schema |
| `src/prompts/sql.ts` | Builds message array for SQL generation |
| `src/middleware/auth.ts` | Validates `x-openai-key` header on `/api/query` routes |
| `src/middleware/cors.ts` | CORS config |
| `src/middleware/error.ts` | Global Express error handler |
| `src/routes/db.ts` | `POST /api/db/test` |
| `src/routes/schema.ts` | `POST /api/schema/analyze` |
| `src/routes/query.ts` | `POST /api/query`, `GET /api/query/:id` |
| `src/routes/dashboard.ts` | Dashboard CRUD + share |
| `src/index.ts` | Express server entry point |
| `__tests__/safety.test.ts` | 15 safety unit tests |
| `__tests__/chart.test.ts` | 6 chart unit tests |
| `__tests__/db.test.ts` | 4 DB unit tests (pg mocked) |
| `__tests__/llm.test.ts` | 5 LLM unit tests (OpenAI mocked) |
| `__tests__/api.test.ts` | 6 Supertest integration tests |
| `demo-db.sql` | Local PostgreSQL seed: 6 tables, 10K orders |

---

## Task 1: Project Scaffold

**Files:**
- Create: `backend/package.json`
- Create: `backend/tsconfig.json`
- Create: `backend/jest.config.ts`
- Create: `backend/.env.example`
- Create: `backend/.gitignore`

- [ ] **Step 1: Create the `backend/` directory and `package.json`**
```json
{
  "name": "conversational-bi-backend",
  "version": "1.0.0",
  "scripts": {
    "dev": "ts-node-dev --respawn --transpile-only src/index.ts",
    "build": "tsc",
    "start": "node dist/index.js",
    "test": "jest",
    "test:coverage": "jest --coverage",
    "test:watch": "jest --watch",
    "db:setup": "psql $DATABASE_URL -f demo-db.sql"
  },
  "dependencies": {
    "cors": "^2.8.5",
    "dotenv": "^16.4.5",
    "express": "^4.18.3",
    "openai": "^4.47.1",
    "pg": "^8.11.5",
    "uuid": "^9.0.1"
  },
  "devDependencies": {
    "@types/cors": "^2.8.17",
    "@types/express": "^4.17.21",
    "@types/jest": "^29.5.12",
    "@types/node": "^20.12.12",
    "@types/pg": "^8.11.6",
    "@types/supertest": "^6.0.2",
    "@types/uuid": "^9.0.8",
    "jest": "^29.7.0",
    "supertest": "^7.0.0",
    "ts-jest": "^29.1.4",
    "ts-node": "^10.9.2",
    "ts-node-dev": "^2.0.0",
    "typescript": "^5.4.5"
  }
}
```

- [ ] **Step 2: Create `tsconfig.json`**
```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "lib": ["ES2020"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist", "__tests__"]
}
```

- [ ] **Step 3: Create `jest.config.ts`**
```typescript
import type { Config } from 'jest';

const config: Config = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/__tests__'],
  testMatch: ['**/*.test.ts'],
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/index.ts',
    '!src/types/**',
  ],
  coverageThreshold: {
    global: { branches: 90, functions: 90, lines: 90, statements: 90 },
  },
};

export default config;
```

- [ ] **Step 4: Create `.env.example`**
```
PORT=3001
DATABASE_URL=postgres://localhost:5432/bi_demo
NODE_ENV=development
PUBLIC_URL=http://localhost:3001
```

- [ ] **Step 5: Create `.gitignore`**
```
node_modules/
dist/
.env
*.js.map
coverage/
```

- [ ] **Step 6: Install dependencies**
Run: `cd backend && npm install`
Expected: `node_modules/` created, no errors.

- [ ] **Step 7: Verify TypeScript compiles (no src files yet — just check tsc is available)**
Run: `cd backend && npx tsc --version`
Expected: `Version 5.x.x`

- [ ] **Step 8: Commit**
```
git init && git add . && git commit -m "chore: project scaffold — package.json, tsconfig, jest config"
```

---

## Task 2: Shared TypeScript Types

**Files:**
- Create: `src/types/index.ts`

- [ ] **Step 1: Create `src/types/index.ts`**
```typescript
export interface ColumnInfo {
  name: string;
  type: string;
  isFK: boolean;
}

export interface TableInfo {
  name: string;
  columns: ColumnInfo[];
  rowCount: number;
  sampleRows: Record<string, unknown>[];
}

export interface Relationship {
  table1: string;
  column1: string;
  table2: string;
  column2: string;
}

export interface Schema {
  tables: TableInfo[];
  relationships: Relationship[];
  summary: string;
}

export type ChartType = 'gauge' | 'pie' | 'line' | 'bar' | 'table' | null;

export interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export interface QueryResult {
  id: string;
  question: string;
  sql: string;
  data: Record<string, unknown>[];
  columns: string[];
  rowCount: number;
  chartType: ChartType;
  createdAt: string;
}

export interface Widget {
  queryId: string;
  chartType: ChartType;
  position: { x: number; y: number };
}

export interface Dashboard {
  id: string;
  name: string;
  widgets: Widget[];
  shareToken: string;
  createdAt: string;
}

export interface SafetyResult {
  safe: boolean;
  reason?: string;
}

export interface ExecuteResult {
  rows: Record<string, unknown>[];
  columns: string[];
}
```

- [ ] **Step 2: Verify types compile**
Run: `cd backend && npx tsc --noEmit`
Expected: No errors.

- [ ] **Step 3: Commit**
```
git add . && git commit -m "feat: add shared TypeScript types"
```

---

## Task 3: Safety Service (TDD)

**Files:**
- Create: `__tests__/safety.test.ts`
- Create: `src/services/safety.service.ts`

- [ ] **Step 1: Write `__tests__/safety.test.ts`**
```typescript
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
```

- [ ] **Step 2: Run tests — verify they fail**
Run: `cd backend && npx jest __tests__/safety.test.ts --no-coverage`
Expected: FAIL — `Cannot find module '../src/services/safety.service'`

- [ ] **Step 3: Create `src/services/safety.service.ts`**
```typescript
import { SafetyResult } from '../types';

const BLOCKED_KEYWORDS = /\b(DROP|DELETE|UPDATE|INSERT|TRUNCATE|ALTER|CREATE|GRANT|REVOKE)\b/i;

const BLOCKED_PATTERNS: RegExp[] = [
  /';\s*--/,          // comment injection
  /UNION\s+ALL/i,     // UNION injection
  /\/\*[\s\S]*?\*\//,  // block comment
  /xp_cmdshell/i,     // SQL Server shell
  /EXEC\s*\(/i,       // EXEC() call
];

const MAX_QUERY_LENGTH = 5000;
const MAX_ROWS = 1000;

export function validateSQL(sql: string): SafetyResult {
  if (sql.length > MAX_QUERY_LENGTH) {
    return { safe: false, reason: `Query exceeds maximum length of ${MAX_QUERY_LENGTH} characters` };
  }

  const keywordMatch = sql.match(BLOCKED_KEYWORDS);
  if (keywordMatch) {
    return { safe: false, reason: `Query contains blocked keyword: ${keywordMatch[0].toUpperCase()}` };
  }

  for (const pattern of BLOCKED_PATTERNS) {
    if (pattern.test(sql)) {
      return { safe: false, reason: 'Query contains a blocked injection pattern' };
    }
  }

  return { safe: true };
}

export function validateQuestion(question: string): SafetyResult {
  const lower = question.toLowerCase();
  const destructiveIntents = ['drop', 'delete', 'truncate', 'remove all', 'wipe'];
  for (const intent of destructiveIntents) {
    if (lower.includes(intent)) {
      return { safe: false, reason: `Question requests a destructive operation: "${intent}"` };
    }
  }
  return { safe: true };
}

export function ensureLimit(sql: string): string {
  const trimmed = sql.trim().replace(/;$/, '');
  if (/\bLIMIT\s+\d+/i.test(trimmed)) return trimmed;
  return `${trimmed} LIMIT ${MAX_ROWS}`;
}
```

- [ ] **Step 4: Run tests — verify they pass**
Run: `cd backend && npx jest __tests__/safety.test.ts --no-coverage`
Expected: PASS — 15 tests pass.

- [ ] **Step 5: Commit**
```
git add . && git commit -m "feat: safety service with SQL keyword blocking and injection detection"
```

---

## Task 4: Chart Service (TDD)

**Files:**
- Create: `__tests__/chart.test.ts`
- Create: `src/services/chart.service.ts`

- [ ] **Step 1: Write `__tests__/chart.test.ts`**
```typescript
import { recommend } from '../src/services/chart.service';

describe('recommend', () => {
  it('returns null for empty data', () => {
    expect(recommend(['value'], [])).toBeNull();
  });

  it('returns gauge for single numeric column', () => {
    expect(recommend(['revenue'], [{ revenue: 9999 }])).toBe('gauge');
  });

  it('returns pie for single categorical column', () => {
    expect(recommend(['category'], [{ category: 'Electronics' }])).toBe('pie');
  });

  it('returns line for date + numeric columns', () => {
    expect(
      recommend(['order_date', 'total'], [{ order_date: '2026-01-01', total: 100 }])
    ).toBe('line');
  });

  it('returns bar for categorical + numeric columns', () => {
    expect(
      recommend(['product_name', 'revenue'], [{ product_name: 'Widget', revenue: 500 }])
    ).toBe('bar');
  });

  it('returns table for 3+ columns', () => {
    expect(
      recommend(['id', 'name', 'total', 'date'], [{ id: 1, name: 'A', total: 100, date: '2026-01-01' }])
    ).toBe('table');
  });
});
```

- [ ] **Step 2: Run tests — verify they fail**
Run: `cd backend && npx jest __tests__/chart.test.ts --no-coverage`
Expected: FAIL — `Cannot find module '../src/services/chart.service'`

- [ ] **Step 3: Create `src/services/chart.service.ts`**
```typescript
import { ChartType } from '../types';

function isNumeric(val: unknown): boolean {
  return typeof val === 'number';
}

function isDateLike(val: unknown): boolean {
  if (val instanceof Date) return true;
  if (typeof val === 'string') return /^\d{4}-\d{2}-\d{2}/.test(val);
  return false;
}

export function recommend(
  columns: string[],
  data: Record<string, unknown>[]
): ChartType {
  if (data.length === 0) return null;

  if (columns.length === 1) {
    const val = data[0][columns[0]];
    return isNumeric(val) ? 'gauge' : 'pie';
  }

  if (columns.length === 2) {
    const v0 = data[0][columns[0]];
    const v1 = data[0][columns[1]];

    if ((isDateLike(v0) && isNumeric(v1)) || (isDateLike(v1) && isNumeric(v0))) {
      return 'line';
    }
    if (isNumeric(v0) || isNumeric(v1)) return 'bar';
  }

  return 'table';
}
```

- [ ] **Step 4: Run tests — verify they pass**
Run: `cd backend && npx jest __tests__/chart.test.ts --no-coverage`
Expected: PASS — 6 tests pass.

- [ ] **Step 5: Commit**
```
git add . && git commit -m "feat: chart recommendation service with auto type detection"
```

---

## Task 5: Prompts

**Files:**
- Create: `src/prompts/schema.ts`
- Create: `src/prompts/sql.ts`

- [ ] **Step 1: Create `src/prompts/schema.ts`**
```typescript
import { Schema } from '../types';

export function buildSchemaSystemPrompt(schema: Schema): string {
  const tableDesc = schema.tables
    .map((t) => {
      const cols = t.columns
        .map((c) => `  - ${c.name} (${c.type}${c.isFK ? ', FK' : ''})`)
        .join('\n');
      const sample =
        t.sampleRows.length > 0
          ? `\n  Sample row: ${JSON.stringify(t.sampleRows[0])}`
          : '';
      return `Table: ${t.name} (${t.rowCount.toLocaleString()} rows)\nColumns:\n${cols}${sample}`;
    })
    .join('\n\n');

  const relationships =
    schema.relationships.length > 0
      ? '\nRelationships:\n' +
        schema.relationships
          .map((r) => `  ${r.table1}.${r.column1} → ${r.table2}.${r.column2}`)
          .join('\n')
      : '';

  return [
    'You are a PostgreSQL expert that generates read-only SQL queries.',
    'Generate SELECT statements only based on the schema below.',
    'Return ONLY the SQL query — no explanation, no markdown, no semicolon at the end.',
    '',
    '## Database Schema',
    tableDesc,
    relationships,
  ].join('\n');
}
```

- [ ] **Step 2: Create `src/prompts/sql.ts`**
```typescript
import OpenAI from 'openai';
import { Schema, Message } from '../types';
import { buildSchemaSystemPrompt } from './schema';

export function buildSQLMessages(
  question: string,
  schema: Schema,
  history: Message[],
  previousError?: string
): OpenAI.ChatCompletionMessageParam[] {
  const systemPrompt = buildSchemaSystemPrompt(schema);

  const historyMessages: OpenAI.ChatCompletionMessageParam[] = history
    .slice(-5)
    .map((m) => ({ role: m.role, content: m.content }));

  let userContent = question;
  if (previousError) {
    userContent =
      `${question}\n\n` +
      `Previous SQL attempt failed with error: ${previousError}\n` +
      `Please generate correct SQL that avoids this error.`;
  }

  return [
    { role: 'system', content: systemPrompt },
    ...historyMessages,
    { role: 'user', content: userContent },
  ];
}
```

- [ ] **Step 3: Verify compilation**
Run: `cd backend && npx tsc --noEmit`
Expected: No errors.

- [ ] **Step 4: Commit**
```
git add . && git commit -m "feat: LLM prompt builders for schema context and SQL generation"
```

---

## Task 6: DB Service (TDD)

**Files:**
- Create: `__tests__/db.test.ts`
- Create: `src/services/db.service.ts`

- [ ] **Step 1: Write `__tests__/db.test.ts`**
```typescript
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
```

- [ ] **Step 2: Run tests — verify they fail**
Run: `cd backend && npx jest __tests__/db.test.ts --no-coverage`
Expected: FAIL — `Cannot find module '../src/services/db.service'`

- [ ] **Step 3: Create `src/services/db.service.ts`**
```typescript
import { Pool } from 'pg';
import { Schema, TableInfo, ExecuteResult } from '../types';

const pools = new Map<string, Pool>();
const schemaCache = new Map<string, Schema>();

function getPool(connectionString: string): Pool {
  if (!pools.has(connectionString)) {
    pools.set(connectionString, new Pool({ connectionString }));
  }
  return pools.get(connectionString)!;
}

export async function testConnection(
  connectionString: string
): Promise<{ success: boolean; tables: string[]; error?: string }> {
  try {
    const pool = getPool(connectionString);
    const result = await pool.query(
      `SELECT table_name FROM information_schema.tables
       WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
       ORDER BY table_name`
    );
    return { success: true, tables: result.rows.map((r) => r.table_name) };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return { success: false, tables: [], error: message };
  }
}

export async function getSchema(connectionString: string): Promise<Schema> {
  if (schemaCache.has(connectionString)) return schemaCache.get(connectionString)!;

  const pool = getPool(connectionString);

  const tablesResult = await pool.query(
    `SELECT table_name FROM information_schema.tables
     WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
     ORDER BY table_name`
  );

  const tables: TableInfo[] = await Promise.all(
    tablesResult.rows.map(async (row) => {
      const colResult = await pool.query(
        `SELECT c.column_name, c.data_type,
           CASE WHEN kcu.column_name IS NOT NULL THEN true ELSE false END AS is_fk
         FROM information_schema.columns c
         LEFT JOIN information_schema.key_column_usage kcu
           ON kcu.table_name = c.table_name
           AND kcu.column_name = c.column_name
           AND EXISTS (
             SELECT 1 FROM information_schema.table_constraints tc
             WHERE tc.constraint_name = kcu.constraint_name
               AND tc.constraint_type = 'FOREIGN KEY'
           )
         WHERE c.table_schema = 'public' AND c.table_name = $1`,
        [row.table_name]
      );
      const countResult = await pool.query(`SELECT COUNT(*) FROM "${row.table_name}"`);
      const sampleResult = await pool.query(`SELECT * FROM "${row.table_name}" LIMIT 3`);

      return {
        name: row.table_name,
        columns: colResult.rows.map((c) => ({
          name: c.column_name,
          type: c.data_type,
          isFK: c.is_fk === true,
        })),
        rowCount: parseInt(countResult.rows[0].count, 10),
        sampleRows: sampleResult.rows,
      };
    })
  );

  const relResult = await pool.query(
    `SELECT kcu.table_name AS table1, kcu.column_name AS column1,
            ccu.table_name AS table2, ccu.column_name AS column2
     FROM information_schema.table_constraints tc
     JOIN information_schema.key_column_usage kcu
       ON tc.constraint_name = kcu.constraint_name
     JOIN information_schema.constraint_column_usage ccu
       ON ccu.constraint_name = tc.constraint_name
     WHERE tc.constraint_type = 'FOREIGN KEY'`
  );

  const totalCols = tables.reduce((acc, t) => acc + t.columns.length, 0);
  const orderTable = tables.find((t) => t.name === 'orders');
  const summary = `${tables.length} tables, ${totalCols} columns, ${orderTable?.rowCount.toLocaleString() ?? '?'} orders`;

  const schema: Schema = { tables, relationships: relResult.rows, summary };
  schemaCache.set(connectionString, schema);
  return schema;
}

export async function execute(
  connectionString: string,
  sql: string,
  options: { timeout?: number } = {}
): Promise<ExecuteResult> {
  const pool = getPool(connectionString);
  const client = await pool.connect();
  const timeout = options.timeout ?? 30000;
  try {
    await client.query(`SET statement_timeout = ${timeout}`);
    const result = await client.query(sql);
    return {
      rows: result.rows,
      columns: result.fields.map((f) => f.name),
    };
  } finally {
    client.release();
  }
}

export function clearSchemaCache(connectionString?: string): void {
  if (connectionString) schemaCache.delete(connectionString);
  else schemaCache.clear();
}

export function clearPools(): void {
  pools.clear();
  schemaCache.clear();
}
```

- [ ] **Step 4: Run tests — verify they pass**
Run: `cd backend && npx jest __tests__/db.test.ts --no-coverage`
Expected: PASS — 4 tests pass.

- [ ] **Step 5: Commit**
```
git add . && git commit -m "feat: DB service with connection pooling, schema introspection, safe query execution"
```

---

## Task 7: LLM Service (TDD)

**Files:**
- Create: `__tests__/llm.test.ts`
- Create: `src/services/llm.service.ts`

- [ ] **Step 1: Write `__tests__/llm.test.ts`**
```typescript
import { generateSQL } from '../src/services/llm.service';
import { Schema, Message } from '../types';

const mockCreate = jest.fn();

jest.mock('openai', () => {
  return {
    default: jest.fn().mockImplementation(() => ({
      chat: { completions: { create: mockCreate } },
    })),
  };
});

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
  summary: '1 table, 2 columns, 10,000 orders',
};

beforeEach(() => jest.clearAllMocks());

describe('generateSQL', () => {
  it('returns SQL string from OpenAI response', async () => {
    mockCreate.mockResolvedValueOnce({
      choices: [{ message: { content: 'SELECT id, total FROM orders LIMIT 5' } }],
    });
    const result = await generateSQL('top 5 orders', mockSchema, [], 'sk-test');
    expect(result.sql).toBe('SELECT id, total FROM orders LIMIT 5');
    expect(result.error).toBeUndefined();
  });

  it('returns error when attempt >= 3', async () => {
    const result = await generateSQL('top 5 orders', mockSchema, [], 'sk-test', undefined, 3);
    expect(result.error).toMatch(/Could not generate valid SQL after 3 attempts/);
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('includes previousError in the user message when provided', async () => {
    mockCreate.mockResolvedValueOnce({
      choices: [{ message: { content: 'SELECT id FROM orders' } }],
    });
    await generateSQL('top 5 orders', mockSchema, [], 'sk-test', 'syntax error at position 7');
    const callArgs = mockCreate.mock.calls[0][0];
    const userMsg = callArgs.messages.find(
      (m: { role: string; content: string }) => m.role === 'user'
    );
    expect(userMsg.content).toContain('syntax error at position 7');
  });

  it('includes last 5 history messages in the prompt', async () => {
    mockCreate.mockResolvedValueOnce({
      choices: [{ message: { content: 'SELECT 1' } }],
    });
    const history: Message[] = [
      { role: 'user', content: 'first question' },
      { role: 'assistant', content: 'SELECT * FROM orders' },
    ];
    await generateSQL('follow up', mockSchema, history, 'sk-test');
    const callArgs = mockCreate.mock.calls[0][0];
    const msgs = callArgs.messages as Array<{ role: string; content: string }>;
    expect(msgs.some((m) => m.content === 'first question')).toBe(true);
    expect(msgs.some((m) => m.content === 'SELECT * FROM orders')).toBe(true);
  });

  it('re-throws on 401 invalid API key error', async () => {
    const authError = Object.assign(new Error('Incorrect API key provided'), { status: 401 });
    mockCreate.mockRejectedValueOnce(authError);
    await expect(generateSQL('question', mockSchema, [], 'sk-invalid')).rejects.toThrow(
      'Incorrect API key provided'
    );
  });
});
```

- [ ] **Step 2: Run tests — verify they fail**
Run: `cd backend && npx jest __tests__/llm.test.ts --no-coverage`
Expected: FAIL — `Cannot find module '../src/services/llm.service'`

- [ ] **Step 3: Create `src/services/llm.service.ts`**
```typescript
import OpenAI from 'openai';
import { Schema, Message } from '../types';
import { buildSQLMessages } from '../prompts/sql';

export interface LLMResult {
  sql?: string;
  error?: string;
}

export async function generateSQL(
  question: string,
  schema: Schema,
  history: Message[],
  apiKey: string,
  previousError?: string,
  attempt = 0
): Promise<LLMResult> {
  if (attempt >= 3) {
    return { error: 'Could not generate valid SQL after 3 attempts' };
  }

  const openai = new OpenAI({ apiKey });
  const messages = buildSQLMessages(question, schema, history, previousError);

  const response = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages,
    temperature: 0,
  });

  const content = response.choices[0]?.message?.content?.trim() ?? '';
  // Strip markdown code blocks if present
  const sql = content.replace(/^```sql\s*/i, '').replace(/^```\s*/i, '').replace(/```$/, '').trim();

  return { sql };
}
```

- [ ] **Step 4: Run tests — verify they pass**
Run: `cd backend && npx jest __tests__/llm.test.ts --no-coverage`
Expected: PASS — 5 tests pass.

- [ ] **Step 5: Commit**
```
git add . && git commit -m "feat: LLM service wrapping OpenAI GPT-4o with per-request API key"
```

---

## Task 8: Dashboard Service

**Files:**
- Create: `src/services/dashboard.service.ts`

No separate unit test file — covered by `api.test.ts` integration tests in Task 12.

- [ ] **Step 1: Create `src/services/dashboard.service.ts`**
```typescript
import { v4 as uuidv4 } from 'uuid';
import { Dashboard, Widget } from '../types';

const store = new Map<string, Dashboard>();
const tokenIndex = new Map<string, string>(); // shareToken → id

export function create(name: string, widgets: Widget[]): Dashboard {
  const id = `d_${uuidv4().replace(/-/g, '').slice(0, 12)}`;
  const shareToken = `tok_${uuidv4().replace(/-/g, '').slice(0, 16)}`;
  const dashboard: Dashboard = {
    id,
    name,
    widgets,
    shareToken,
    createdAt: new Date().toISOString(),
  };
  store.set(id, dashboard);
  tokenIndex.set(shareToken, id);
  return dashboard;
}

export function getById(id: string): Dashboard | undefined {
  return store.get(id);
}

export function getByToken(token: string): Dashboard | undefined {
  const id = tokenIndex.get(token);
  return id ? store.get(id) : undefined;
}

export function buildShareUrl(shareToken: string, publicUrl: string): string {
  return `${publicUrl}/share/${shareToken}`;
}
```

- [ ] **Step 2: Verify compilation**
Run: `cd backend && npx tsc --noEmit`
Expected: No errors.

- [ ] **Step 3: Commit**
```
git add . && git commit -m "feat: in-memory dashboard service with CRUD and share token generation"
```

---

## Task 9: Query Service

**Files:**
- Create: `src/services/query.service.ts`

No separate unit test — covered by `api.test.ts` integration tests in Task 12.

- [ ] **Step 1: Create `src/services/query.service.ts`**
```typescript
import { v4 as uuidv4 } from 'uuid';
import { Message, QueryResult } from '../types';
import { validateQuestion, validateSQL, ensureLimit } from './safety.service';
import { getSchema, execute } from './db.service';
import { generateSQL } from './llm.service';
import { recommend } from './chart.service';

const history = new Map<string, QueryResult>();

export async function runQuery(
  question: string,
  connectionString: string,
  conversationHistory: Message[],
  apiKey: string
): Promise<QueryResult> {
  // 1. Validate question intent
  const questionSafety = validateQuestion(question);
  if (!questionSafety.safe) {
    throw Object.assign(new Error(questionSafety.reason ?? 'Unsafe question'), { statusCode: 400 });
  }

  // 2. Get schema (cached)
  const schema = await getSchema(connectionString);

  // 3. Retry loop: generate SQL → validate → execute
  let lastError: string | undefined;
  let sql = '';

  for (let attempt = 0; attempt < 3; attempt++) {
    const llmResult = await generateSQL(
      question, schema, conversationHistory, apiKey, lastError, attempt
    );

    if (llmResult.error) {
      throw Object.assign(new Error(llmResult.error), { statusCode: 500 });
    }

    sql = llmResult.sql!;

    // 4. Validate generated SQL
    const sqlSafety = validateSQL(sql);
    if (!sqlSafety.safe) {
      throw Object.assign(
        new Error(`Generated SQL failed safety check: ${sqlSafety.reason}`),
        { statusCode: 400 }
      );
    }

    // 5. Append LIMIT if missing
    sql = ensureLimit(sql);

    // 6. Execute
    try {
      const { rows, columns } = await execute(connectionString, sql);
      const chartType = recommend(columns, rows);

      const result: QueryResult = {
        id: `q_${uuidv4().replace(/-/g, '').slice(0, 12)}`,
        question,
        sql,
        data: rows,
        columns,
        rowCount: rows.length,
        chartType,
        createdAt: new Date().toISOString(),
      };

      history.set(result.id, result);
      return result;
    } catch (err: unknown) {
      lastError = err instanceof Error ? err.message : String(err);
      if (attempt === 2) {
        throw Object.assign(
          new Error(`Query execution failed after 3 attempts: ${lastError}`),
          { statusCode: 500 }
        );
      }
    }
  }

  // Unreachable, but TypeScript requires it
  throw new Error('Unexpected query failure');
}

export function getQueryById(id: string): QueryResult | undefined {
  return history.get(id);
}

export function getHistory(limit = 50): QueryResult[] {
  return Array.from(history.values())
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, limit);
}
```

- [ ] **Step 2: Verify compilation**
Run: `cd backend && npx tsc --noEmit`
Expected: No errors.

- [ ] **Step 3: Commit**
```
git add . && git commit -m "feat: query service orchestrating safety → schema → LLM → execute → chart pipeline"
```

---

## Task 10: Middleware

**Files:**
- Create: `src/middleware/cors.ts`
- Create: `src/middleware/auth.ts`
- Create: `src/middleware/error.ts`

- [ ] **Step 1: Create `src/middleware/cors.ts`**
```typescript
import cors from 'cors';

export const corsMiddleware = cors({
  origin: process.env.ALLOWED_ORIGINS?.split(',') ?? '*',
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'x-openai-key'],
});
```

- [ ] **Step 2: Create `src/middleware/auth.ts`**
```typescript
import { Request, Response, NextFunction } from 'express';

export function requireOpenAIKey(req: Request, res: Response, next: NextFunction): void {
  const apiKey = req.headers['x-openai-key'];
  if (!apiKey || typeof apiKey !== 'string' || !apiKey.startsWith('sk-')) {
    res.status(401).json({ error: 'Missing or invalid x-openai-key header' });
    return;
  }
  next();
}
```

- [ ] **Step 3: Create `src/middleware/error.ts`**
```typescript
import { Request, Response, NextFunction } from 'express';

interface AppError extends Error {
  statusCode?: number;
}

export function errorHandler(
  err: AppError,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  const status = err.statusCode ?? 500;
  const message = err.message ?? 'Internal server error';
  res.status(status).json({ error: message });
}
```

- [ ] **Step 4: Verify compilation**
Run: `cd backend && npx tsc --noEmit`
Expected: No errors.

- [ ] **Step 5: Commit**
```
git add . && git commit -m "feat: cors, auth, and error middleware"
```

---

## Task 11: Routes

**Files:**
- Create: `src/routes/db.ts`
- Create: `src/routes/schema.ts`
- Create: `src/routes/query.ts`
- Create: `src/routes/history.ts`
- Create: `src/routes/dashboard.ts`

- [ ] **Step 1: Create `src/routes/db.ts`**
```typescript
import { Router, Request, Response, NextFunction } from 'express';
import { testConnection } from '../services/db.service';

export const dbRouter = Router();

dbRouter.post('/test', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { connectionString } = req.body as { connectionString?: string };
    if (!connectionString) {
      res.status(400).json({ error: 'connectionString is required' });
      return;
    }
    const result = await testConnection(connectionString);
    res.status(result.success ? 200 : 400).json(result);
  } catch (err) {
    next(err);
  }
});
```

- [ ] **Step 2: Create `src/routes/schema.ts`**
```typescript
import { Router, Request, Response, NextFunction } from 'express';
import { getSchema } from '../services/db.service';

export const schemaRouter = Router();

schemaRouter.post('/analyze', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { connectionString } = req.body as { connectionString?: string };
    if (!connectionString) {
      res.status(400).json({ error: 'connectionString is required' });
      return;
    }
    const schema = await getSchema(connectionString);
    res.json(schema);
  } catch (err) {
    next(err);
  }
});
```

- [ ] **Step 3: Create `src/routes/query.ts`**
```typescript
import { Router, Request, Response, NextFunction } from 'express';
import { requireOpenAIKey } from '../middleware/auth';
import { runQuery, getQueryById } from '../services/query.service';
import { Message } from '../types';

export const queryRouter = Router();

queryRouter.post('/', requireOpenAIKey, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { question, connectionString, history } = req.body as {
      question?: string;
      connectionString?: string;
      history?: Message[];
    };
    if (!question || !connectionString) {
      res.status(400).json({ error: 'question and connectionString are required' });
      return;
    }
    const apiKey = req.headers['x-openai-key'] as string;
    const result = await runQuery(question, connectionString, history ?? [], apiKey);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

queryRouter.get('/:id', (req: Request, res: Response) => {
  const result = getQueryById(req.params.id);
  if (!result) {
    res.status(404).json({ error: 'Query not found' });
    return;
  }
  res.json(result);
});
```

- [ ] **Step 4: Add `GET /history` to `src/routes/query.ts` (BEFORE `/:id` to avoid Express swallowing it)**

Add this handler inside `query.ts`, between the `POST /` handler and the `GET /:id` handler:
```typescript
// GET /api/query/history — must be registered BEFORE /:id
queryRouter.get('/history', (_req: Request, res: Response) => {
  const items = getHistory(50).map(({ id, question, sql, createdAt }) => ({
    id, question, sql, createdAt,
  }));
  res.json(items);
});
```

Update the imports at the top of `query.ts` to add `getHistory`:
```typescript
import { runQuery, getQueryById, getHistory } from '../services/query.service';
```

> Note: There is NO separate `history.ts` route file. The history handler lives in `query.ts` to guarantee correct Express route ordering.

- [ ] **Step 5: Create `src/routes/dashboard.ts`**
```typescript
import { Router, Request, Response, NextFunction } from 'express';
import { create, getById, buildShareUrl } from '../services/dashboard.service';
import { Widget } from '../types';

export const dashboardRouter = Router();

dashboardRouter.post('/save', (req: Request, res: Response) => {
  const { name, widgets } = req.body as { name?: string; widgets?: Widget[] };
  if (!name || !widgets) {
    res.status(400).json({ error: 'name and widgets are required' });
    return;
  }
  const dashboard = create(name, widgets);
  res.json({ id: dashboard.id, shareToken: dashboard.shareToken });
});

dashboardRouter.get('/:id', (req: Request, res: Response) => {
  const dashboard = getById(req.params.id);
  if (!dashboard) {
    res.status(404).json({ error: 'Dashboard not found' });
    return;
  }
  res.json(dashboard);
});

dashboardRouter.post('/share', (req: Request, res: Response, next: NextFunction) => {
  try {
    const { dashboardId } = req.body as { dashboardId?: string };
    if (!dashboardId) {
      res.status(400).json({ error: 'dashboardId is required' });
      return;
    }
    const dashboard = getById(dashboardId);
    if (!dashboard) {
      res.status(404).json({ error: 'Dashboard not found' });
      return;
    }
    const publicUrl = process.env.PUBLIC_URL ?? 'http://localhost:3001';
    const shareUrl = buildShareUrl(dashboard.shareToken, publicUrl);
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    res.json({ shareUrl, expiresAt });
  } catch (err) {
    next(err);
  }
});
```

- [ ] **Step 6: Verify compilation**
Run: `cd backend && npx tsc --noEmit`
Expected: No errors.

- [ ] **Step 7: Commit**
```
git add . && git commit -m "feat: all API routes — db, schema, query, history, dashboard"
```

---

## Task 12: Express Server Entry

**Files:**
- Create: `src/index.ts`

- [ ] **Step 1: Create `src/index.ts`**
```typescript
import 'dotenv/config';
import express from 'express';
import { corsMiddleware } from './middleware/cors';
import { errorHandler } from './middleware/error';
import { dbRouter } from './routes/db';
import { schemaRouter } from './routes/schema';
import { queryRouter } from './routes/query';
import { dashboardRouter } from './routes/dashboard';

export const app = express();

app.use(corsMiddleware);
app.use(express.json({ limit: '1mb' }));

app.use('/api/db', dbRouter);
app.use('/api/schema', schemaRouter);
app.use('/api/query', queryRouter);   // /history and /:id both live here
app.use('/api/dashboard', dashboardRouter);

app.get('/health', (_req, res) => res.json({ status: 'ok' }));

app.use(errorHandler);

if (require.main === module) {
  const port = process.env.PORT ?? 3001;
  app.listen(port, () => console.log(`Server running on port ${port}`));
}
```

- [ ] **Step 2: Verify compilation**
Run: `cd backend && npx tsc --noEmit`
Expected: No errors.

- [ ] **Step 3: Verify server starts**
Run: `cd backend && DATABASE_URL=postgres://localhost:5432/test PORT=3001 npx ts-node src/index.ts &`
Run: `curl http://localhost:3001/health && kill %1`
Expected: `{"status":"ok"}`

- [ ] **Step 4: Commit**
```
git add . && git commit -m "feat: Express server entry point wiring all routes and middleware"
```

---

## Task 13: Integration Tests

**Files:**
- Create: `__tests__/api.test.ts`

- [ ] **Step 1: Write `__tests__/api.test.ts`**
```typescript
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
  default: jest.fn().mockImplementation(() => ({
    chat: { completions: { create: mockCreate } },
  })),
}));

beforeEach(() => {
  jest.clearAllMocks();
  clearPools(); // Reset connection pool + schema cache between tests
  mockConnect.mockResolvedValue({ query: mockQuery, release: mockRelease });
});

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
});

describe('POST /api/query', () => {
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

  it('returns 401 when x-openai-key header is missing', async () => {
    const res = await request(app)
      .post('/api/query')
      .send({ question: 'top orders', connectionString: 'postgres://localhost/test' });
    expect(res.status).toBe(401);
  });

  it('returns 400 when question requests DROP', async () => {
    const res = await request(app)
      .post('/api/query')
      .set('x-openai-key', 'sk-test123')
      .send({ question: 'drop all tables', connectionString: 'postgres://localhost/test' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/destructive/i);
  });

  it('returns 200 with sql, data, and chartType on valid query', async () => {
    SCHEMA_MOCKS();
    mockCreate.mockResolvedValueOnce({
      choices: [{ message: { content: 'SELECT id, total FROM orders LIMIT 5' } }],
    });
    mockQuery
      .mockResolvedValueOnce(undefined) // SET statement_timeout
      .mockResolvedValueOnce({
        rows: [{ id: 1, total: 99.99 }],
        fields: [{ name: 'id' }, { name: 'total' }],
      });

    const res = await request(app)
      .post('/api/query')
      .set('x-openai-key', 'sk-test123')
      .send({ question: 'top orders', connectionString: 'postgres://localhost/test' });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('sql');
    expect(res.body).toHaveProperty('data');
    expect(res.body).toHaveProperty('chartType');
  });
});

describe('Dashboard endpoints', () => {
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
});
```

- [ ] **Step 2: Run tests — verify they fail initially (before index.ts existed they would; now should pass)**
Run: `cd backend && npx jest __tests__/api.test.ts --no-coverage`
Expected: PASS — 6 tests pass.

- [ ] **Step 3: Run full test suite with coverage**
Run: `cd backend && npx jest --coverage`
Expected: All tests pass, coverage ≥ 90%.

- [ ] **Step 4: Commit**
```
git add . && git commit -m "test: Supertest integration tests for all API endpoints"
```

---

## Task 14: Demo Database Seed

**Files:**
- Create: `demo-db.sql`

- [ ] **Step 1: Create `demo-db.sql`**
```sql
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
```

- [ ] **Step 2: Verify SQL runs locally**
Run: `createdb bi_demo && psql bi_demo -f backend/demo-db.sql`
Expected: Tables created, no errors, `SELECT COUNT(*) FROM orders` returns ~10000.

- [ ] **Step 3: Commit**
```
git add . && git commit -m "feat: demo ecommerce database seed — 6 tables, 10K orders, 12 months data"
```

---

## Spec Coverage Check

| Spec Requirement | Task |
|------------------|------|
| Express/TS server | Task 12 |
| Connection pooling | Task 6 |
| Schema introspection | Task 6 |
| Safe query execution | Task 6 |
| Block DROP/DELETE/etc | Task 3 |
| Injection pattern blocking | Task 3 |
| LIMIT auto-append | Task 3 |
| OpenAI GPT-4o integration | Task 7 |
| Per-request API key | Task 7 |
| Retry on SQL error (3x) | Task 9 |
| Conversation history | Task 7 |
| Chart auto-detection | Task 4 |
| Dashboard CRUD | Task 8 + 11 |
| Share link generation | Task 8 + 11 |
| Query history (last 50) | Task 9 + 11 |
| `POST /api/db/test` | Task 11 |
| `POST /api/schema/analyze` | Task 11 |
| `POST /api/query` | Task 11 |
| `GET /api/query/history` | Task 11 |
| `GET /api/query/:id` | Task 11 |
| `POST /api/dashboard/save` | Task 11 |
| `GET /api/dashboard/:id` | Task 11 |
| `POST /api/dashboard/share` | Task 11 |
| Auth middleware | Task 10 |
| CORS middleware | Task 10 |
| Global error handler | Task 10 |
| Demo DB seed | Task 14 |
| safety.test.ts (15 cases) | Task 3 |
| chart.test.ts (6 cases) | Task 4 |
| db.test.ts (4 cases) | Task 6 |
| llm.test.ts (5 cases) | Task 7 |
| api.test.ts (6 cases) | Task 13 |
| 90%+ test coverage | Task 13 |
