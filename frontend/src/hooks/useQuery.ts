import { useState } from 'react';
import { QueryResult, QueryRecord, Message } from '@/lib/types';
import { runQuery, getQueryHistory } from '@/lib/api';

export function useQuery() {
  const [result, setResult] = useState<QueryResult | null>(null);
  const [history, setHistory] = useState<QueryRecord[]>([]);
  const [conversationHistory, setConversationHistory] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(question: string, connectionString: string) {
    setError(null);
    setIsLoading(true);
    try {
      const r = await runQuery(question, connectionString, conversationHistory.slice(-5));
      setResult(r);
      setConversationHistory((prev) => [
        ...prev,
        { role: 'user', content: question },
        { role: 'assistant', content: r.sql },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Query failed');
      throw err;
    } finally {
      setIsLoading(false);
    }
  }

  async function loadHistory() {
    try {
      const h = await getQueryHistory();
      setHistory(h);
    } catch {}
  }

  return { result, history, conversationHistory, isLoading, error, submit, loadHistory };
}
