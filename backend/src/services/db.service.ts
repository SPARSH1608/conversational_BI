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
