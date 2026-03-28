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
