'use client';
import React, { useState } from 'react';
import { QueryResult, Message } from '@/lib/types';
import { runQuery } from '@/lib/api';

interface QueryEditorProps {
  connectionString: string;
  onResult: (result: QueryResult) => void;
  conversationHistory?: Message[];
  onHistoryUpdate?: (history: Message[]) => void;
}

export function QueryEditor({
  connectionString,
  onResult,
  conversationHistory = [],
  onHistoryUpdate,
}: QueryEditorProps) {
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!question.trim()) return;
    setError('');
    setLoading(true);
    try {
      const result = await runQuery(question, connectionString, conversationHistory.slice(-5));
      const newHistory: Message[] = [
        ...conversationHistory,
        { role: 'user', content: question },
        { role: 'assistant', content: result.sql },
      ];
      onHistoryUpdate?.(newHistory);
      onResult(result);
      setQuestion('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Query failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <textarea
        value={question}
        onChange={(e) => setQuestion(e.target.value)}
        placeholder="Ask a question about your data…"
        rows={3}
        className="w-full border rounded px-3 py-2 text-sm resize-none"
      />
      {error && <p className="text-red-600 text-sm">{error}</p>}
      <button
        type="submit"
        disabled={loading || !question.trim()}
        className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50"
      >
        {loading ? 'Asking…' : 'Ask'}
      </button>
    </form>
  );
}
