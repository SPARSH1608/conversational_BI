# Phase 1: Full Backend Design
**Date:** 2026-03-28
**Scope:** Express/TypeScript backend — DB layer, LLM integration, safety, charts, dashboards, full test suite

---

## Stack

| Layer | Technology |
|-------|-----------|
| Runtime | Node.js 20 |
| Framework | Express + TypeScript |
| Database | PostgreSQL (local dev → Neon for deploy) |
| PG Client | `pg` with connection pooling |
| LLM | OpenAI GPT-4o (user-provided API key, per-request) |
| Testing | Jest + Supertest |
| Storage | In-memory Maps (query history, dashboards) |

---

## Project Structure

```
backend/
├── src/
│   ├── index.ts                  # Express server entry
│   ├── routes/
│   │   ├── db.ts                 # POST /api/db/test
│   │   ├── schema.ts             # POST /api/schema/analyze
│   │   ├── query.ts              # POST /api/query, GET /api/query/:id
│   │   ├── dashboard.ts          # CRUD + share
│   │   └── history.ts            # GET /api/query/history
│   ├── services/
│   │   ├── db.service.ts         # Connection pooling, introspection
│   │   ├── llm.service.ts        # OpenAI calls + retry logic
│   │   ├── query.service.ts      # NL → SQL → execute pipeline
│   │   ├── safety.service.ts     # Block DROP/DELETE, row limits
│   │   ├── chart.service.ts      # Auto chart type detection
│   │   └── dashboard.service.ts  # CRUD + share link generation
│   ├── middleware/
│   │   ├── auth.ts               # Route-level: validates x-openai-key on /api/query only
│   │   ├── cors.ts
│   │   └── error.ts              # Global error handler
│   ├── prompts/
│   │   ├── schema.ts             # Schema analysis prompt builder
│   │   └── sql.ts                # SQL generation prompt builder
│   └── types/
│       └── index.ts              # All shared TypeScript types
├── __tests__/
│   ├── safety.test.ts
│   ├── chart.test.ts
│   ├── db.test.ts
│   ├── llm.test.ts
│   └── api.test.ts               # Supertest integration tests
├── demo-db.sql                   # Local PostgreSQL seed (10K ecommerce records)
├── jest.config.ts
├── tsconfig.json
├── .env.example
└── package.json
```

---

## API Endpoints

### `POST /api/db/test`
Test a user-supplied PostgreSQL connection string.

**Request:**
```json
{ "connectionString": "postgres://user:pass@localhost:5432/mydb" }
```

**Response:**
```json
{ "success": true, "tables": ["orders", "customers"], "error": null }
```

---

### `POST /api/schema/analyze`
Full schema introspection with sample data.

**Request:**
```json
{ "connectionString": "postgres://..." }
```

**Response:**
```json
{
  "tables": [
    {
      "name": "orders",
      "columns": [{ "name": "id", "type": "integer", "isFK": false }],
      "rowCount": 10000,
      "sampleRows": [{ "id": 1, "total": 99.99 }]
    }
  ],
  "relationships": [{ "table1": "orders", "column1": "customer_id", "table2": "customers", "column2": "id" }],
  "summary": "5 tables, 23 columns, 10K orders"
}
```

---

### `POST /api/query`
Core endpoint: NL → SQL → execute → chart recommendation.

**Headers:** `x-openai-key: sk-...`

**Request:**
```json
{
  "question": "top 5 products by revenue last month",
  "connectionString": "postgres://...",
  "history": [{ "role": "user", "content": "..." }, { "role": "assistant", "content": "..." }]
}
```

**Pipeline:**
1. `safety.service.validateQuestion(question)` — reject unsafe natural language intent
2. `db.service.getSchema(connectionString)` — cached per connection string
3. `llm.service.generateSQL(question, schema, history)` — GPT-4o call with retry
4. `safety.service.validateSQL(sql)` — block destructive SQL keywords
5. `db.service.execute(sql, { limit: 1000, timeout: 30000 })` — run query
6. `chart.service.recommend(columns, data)` — auto-detect chart type

**Response:**
```json
{
  "id": "q_abc123",
  "sql": "SELECT product_name, SUM(total) FROM orders ...",
  "data": [{ "product_name": "Widget A", "sum": 9999.00 }],
  "columns": ["product_name", "sum"],
  "rowCount": 5,
  "chartType": "bar"
}
```

---

### `GET /api/query/history`
Returns last 50 queries (in-memory, resets on server restart).

**Response:**
```json
[{ "id": "q_abc123", "question": "top products", "sql": "SELECT...", "createdAt": "..." }]
```

---

### `GET /api/query/:id`
Returns a single query result by ID.

---

### `POST /api/dashboard/save`
**Request:**
```json
{ "name": "Sales Overview", "widgets": [{ "queryId": "q_abc123", "chartType": "bar", "position": { "x": 0, "y": 0 } }] }
```

**Response:**
```json
{ "id": "d_xyz789", "shareToken": "tok_abc..." }
```

---

### `GET /api/dashboard/:id`
Returns dashboard with all widgets and their cached query results.

---

### `POST /api/dashboard/share`
**Request:** `{ "dashboardId": "d_xyz789" }`
**Response:** `{ "shareUrl": "${PUBLIC_URL}/share/tok_abc", "expiresAt": "2026-04-28T..." }`

---

## Safety Layer (`safety.service.ts`)

### Blocked SQL Keywords (case-insensitive)
`DROP`, `DELETE`, `UPDATE`, `INSERT`, `TRUNCATE`, `ALTER`, `CREATE`, `GRANT`, `REVOKE`

### Blocked Injection Patterns
`'; --`, `UNION ALL`, `/**/`, `xp_cmdshell`, `EXEC(`

### Hard Limits
| Limit | Value |
|-------|-------|
| Max rows returned | 1000 |
| Query timeout | 30,000ms |
| Max query length | 5,000 chars |

**Behavior:** If `LIMIT` is missing from a SELECT, append `LIMIT 1000` automatically.

---

## LLM Integration (`llm.service.ts`)

- **Model:** `gpt-4o`
- **API key:** passed via `x-openai-key` request header — never stored server-side
- **Retry logic:** 3 attempts on SQL syntax error; each retry includes previous bad SQL + pg error message in prompt
- **Failure:** After 3 failed retries, return `{ error: "Could not generate valid SQL after 3 attempts" }`
- **Context:** Last 5 conversation turns sent with each request
- **Schema cache:** `Map<connectionString, Schema>` in-memory — full schema (with 3 sample rows) fetched once per connection string, resets on server restart

---

## Chart Auto-Detection (`chart.service.ts`)

| Result shape | Chart type |
|---|---|
| 1 numeric column | `gauge` |
| 1 categorical column | `pie` |
| 2 cols: date + numeric | `line` |
| 2 cols: categorical + numeric | `bar` |
| 3+ columns | `table` |
| 0 rows | `null` (empty state) |

Manual override always available via frontend dropdown.

---

## In-Memory Storage

Both query history and dashboards are stored in-memory using `Map<string, T>` in Phase 1. No persistence across server restarts. Swap to Postgres in a later phase.

---

## Test Suite (Target: 90%+ coverage)

### `safety.test.ts` (15 cases)
- Blocks: DROP TABLE, DELETE FROM, UPDATE SET, TRUNCATE, ALTER TABLE
- Blocks: `'; DROP TABLE users; --`, UNION ALL injection, INSERT INTO
- Allows: SELECT with WHERE, GROUP BY + LIMIT, CTEs, window functions
- Auto-appends LIMIT 1000 when missing
- Rejects queries > 5000 chars
- Case-insensitive blocking (`dRoP TaBlE`)

### `chart.test.ts` (6 cases)
- Single numeric col → gauge
- Date + numeric → line
- Category + numeric → bar
- 3+ cols → table
- Empty results → null
- Single categorical col → pie

### `db.test.ts` (4 cases, mocked `pg`)
- Valid connection string → connects successfully
- Invalid connection string → throws with message
- Schema introspection → returns tables + columns
- Query timeout → throws after 30s

### `llm.test.ts` (5 cases, mocked OpenAI)
- Generates valid SQL for simple question
- Retries on syntax error (3 attempts)
- Returns error after 3 failed retries
- Includes conversation history in prompt
- Invalid API key → 401 response

### `api.test.ts` — Supertest integration (6 cases)
- `POST /api/query` → 200 with sql + data + chartType
- `POST /api/query` with DROP question → 400 blocked
- `POST /api/db/test` valid connection → 200
- `POST /api/db/test` bad connection → 400
- `POST /api/dashboard/save` → 200 with id + shareToken
- `GET /api/dashboard/:id` → 200 with widgets

---

## Demo Database (`demo-db.sql`)

Tables: `customers`, `products`, `categories`, `orders`, `order_items`, `reviews`
Records: ~10,000 orders, 12 months of data, realistic ecommerce patterns
Target DB: Local PostgreSQL for dev; Neon for production deploy

---

## Environment Variables

```env
PORT=3001
DATABASE_URL=postgres://localhost:5432/bi_demo   # local dev
NODE_ENV=development
PUBLIC_URL=http://localhost:3001                  # used in share link generation
```

---

## Out of Scope for Phase 1
- Frontend (Phase 5)
- Neon production DB setup (Phase 2)
- Playwright E2E tests (Phase 5)
- PM2 / Nginx / SSL deployment (final phase)
- Persistent storage for dashboards/history
