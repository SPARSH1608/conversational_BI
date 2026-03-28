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
