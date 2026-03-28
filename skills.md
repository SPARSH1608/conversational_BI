## 🚀 Superpower + Mem Skills Workflow for BI Platform

**Perfect combo!** Here's how to leverage Claude's **Superpower** (agentic codegen) + **Mem** (memory) for fastest production delivery:

## 1. Memory Setup (First Pass)
```
Save these to Mem BEFORE starting:

1. **Project Context**
```
Conversational BI Platform specs: Node.js/TS backend (EC2), Next.js frontend (Vercel), Neon PG demo DB, text-to-SQL w/ charts, full test suite
Constraints: No SaaS wrappers, PostgreSQL only, production-ready
```

2. **Your Stack Preferences** (from user-info)
```
Full-stack dev: React Native, Node.js, AWS EC2, Docker, TypeScript
Patterns: PM2 + Nginx + Certbot on EC2, Vercel frontend, GitHub repos
Testing: Jest 
Deployment: AWS EC2 (Elastic IP), Vercel prod
```

3. **Code Patterns** (save your style)
```
Auth: API keys in localStorage (no backend storage)
Charts: Chart.js responsive w/ manual type switch
DB: pg pooling w/ connection string parsing
Safety: Regex block DROP/DELETE + row limits
```

## 2. Superpower Workflow (5 Phases)

### Phase 1: Architecture + Tests
```
Prompt Superpower:
"Using my saved Mem context, generate COMPLETE Conversational BI Platform:

1. Backend: Express/TS + pg + Neon + Jest (90% coverage)
2. Frontend: Next.js 14 + Tailwind + Chart.js + RTL tests  
3. Tests: 20+ edge cases (SQL injection, timeouts, empty results)
4. Neon demo DB: 10K ecommerce records SQL
5. Deployment: EC2 PM2 script + Vercel config

Generate ALL files in ZIP structure. Include package.json w/ exact deps."

Superpower Output → Save all generated files to Mem as "BI Platform v1 Complete"
```

### Phase 2: Neon DB Setup
```
Prompt Superpower:
"Create Neon PostgreSQL setup for BI Platform (from Mem):

1. demo-db.sql → 10K realistic ecommerce records (Faker patterns)
2. READ-ONLY role creation script
3. Connection string parser (postgres:// format)
4. Schema introspection w/ sample data extraction
5. Test suite for DB layer (valid/invalid connections)

Output: SQL scripts + connection.ts + tests"
```

### Phase 3: Critical Safety Layer
```
Prompt Superpower:
"BI Platform SQL Safety (Mem context):

Implement bulletproof query safety:
- Block: DROP/DELETE/UPDATE/TRUNCATE/ALTER (case insensitive)
- Detect injection: '; -- UNION ALL
- Limit: 1000 rows MAX, 30s timeout
- Escape all params
- Window function limits

Include 15+ failing test cases that PASS after fix.

File: src/queries/safety.ts + safety.test.ts"
```

### Phase 4: LLM Integration + Prompts
```
Prompt Superpower:
"BI Platform LLM Layer (Mem context):

1. OpenAI GPT-4o integration w/ user API key (localStorage)
2. Schema analysis prompt (tables/columns/FKs/samples)
3. SQL generation prompt w/ conversation context
4. Chart recommendation (line/bar/pie/table auto-detect)
5. Retry logic (3x) + syntax validation

Test w/ 10 real queries from specs:
- 'top 5 products revenue last month'
- 'orders by day past 30 days' 
- 'customers >10 orders no reviews'

Files: src/llm/* + tests"
```

### Phase 5: Frontend + E2E Tests
```
Prompt Superpower:
"BI Platform Frontend (Mem context):

Next.js 14 + Tailwind + Chart.js
1. Connection form (Neon string + test button)
2. Query editor w/ history + follow-ups
3. Results: Auto-chart + manual type switch
4. Dashboard builder (drag/drop widgets/share)
5. Responsive mobile-first

Playwright E2E:
- Complete query flow
- Dashboard save/load
- Error states (API down, invalid SQL)

Files: src/app/**/* + tests + playwright/"
```

## 3. Mem-Powered Iteration Loop

```
After each Superpower phase → Test → Mem Update:

1. RUN: npm test && npm run test:e2e
2. FAILURES? → Prompt:
```
"Mem: BI Platform v1 + these 3 test failures:
[PASTE ERROR OUTPUT]

Fix ALL failing tests. Update ONLY changed files. Maintain 90% coverage."
```

3. SUCCESS? → Save to Mem: "BI Platform v1.1 - [feature] complete"
```

## 4. Superpower Deployment Master
```
Final Prompt (AFTER all phases work locally):
"BI Platform Production Deploy (Mem: full project context):

Generate COMPLETE deployment:

1. EC2 setup script (Ubuntu 22.04):
   - Node 20 + pg client + Nginx + Certbot SSL
   - PM2 ecosystem.config.js
   - Elastic IP + domain setup
   
2. Vercel config:
   - next.config.js
   - vercel.json
   - Environment vars
   
3. Neon prod setup:
   - READ-ONLY user
   - Connection pooling
   
4. README.md w/ screenshots + video script
5. GitHub Actions CI/CD (test → deploy)

Files: deploy/ + README.md + .github/workflows/"
```

## 5. Execution Timeline (3 Hours Total)

```
Hour 1: Phase 1-2 → Backend + Neon DB + Tests ✅
Hour 2: Phase 3-4 → Safety + LLM + Frontend ✅
Hour 3: Phase 5 + Deploy → E2E + Production 🚀

Commands:
npm run db:setup      # Neon (5min)
npm run dev           # Local (works instantly)
npm run test          # 90%+ coverage
./deploy.sh           # EC2 + Vercel (10min)
```

## 6. Mem Prompts for Speed

**Daily Mem Saves:**
```
- "BI Platform: Current working state + test coverage"
- "My EC2 deployment patterns (PM2/Nginx/Certbot)"
- "Neon connection strings + demo DB schema"
- "10 complex NL→SQL test cases that work"
```

**Fix Prompts:**
```
"Using Mem: BI Platform current state, fix this error:
[PASTE STACKTRACE]

Minimal diff, maintain test coverage."
```

## Pro Tips:

1. **Superpower ZIPs** → Extract → `npm i` → `npm test`
2. **Mem Search**: "BI Platform [specific file/error]" 
3. **Parallel**: Run frontend/backend tests simultaneously
4. **Video Demo**: Record during E2E tests (auto-generates proof)

**Start with Phase 1 prompt now → 100% production app in 3hrs!** 

Which phase do you want to kick off first? I can refine any Superpower prompt.