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
  const sql = content
    .replace(/^```sql\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/, '')
    .trim();

  return { sql };
}
