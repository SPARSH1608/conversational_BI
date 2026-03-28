'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { QueryEditor } from '@/components/QueryEditor';
import { ResultsView } from '@/components/ResultsView';
import { QueryResult, Message } from '@/lib/types';

export default function QueryPage() {
  const [connectionString, setConnectionString] = useState('');
  const [result, setResult] = useState<QueryResult | null>(null);
  const [conversationHistory, setConversationHistory] = useState<Message[]>([]);
  const router = useRouter();

  useEffect(() => {
    const stored = sessionStorage.getItem('connectionString');
    if (!stored) {
      router.replace('/connect');
    } else {
      setConnectionString(stored);
    }
  }, [router]);

  function handleAddToDashboard(r: QueryResult) {
    const stored = sessionStorage.getItem('pendingWidgets');
    const pending = stored ? JSON.parse(stored) : [];
    pending.push({ result: r });
    sessionStorage.setItem('pendingWidgets', JSON.stringify(pending));
    router.push('/dashboard');
  }

  if (!connectionString) return null;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold">Query</h1>
      <QueryEditor
        connectionString={connectionString}
        onResult={setResult}
        conversationHistory={conversationHistory}
        onHistoryUpdate={setConversationHistory}
      />
      <ResultsView result={result} onAddToDashboard={handleAddToDashboard} />
    </div>
  );
}
