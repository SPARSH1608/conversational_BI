'use client';
import React, { useState } from 'react';
import { Schema } from '@/lib/types';
import { testConnection, analyzeSchema } from '@/lib/api';
import { SchemaPanel } from './SchemaPanel';

interface ConnectionFormProps {
  onConnected: (schema: Schema, connectionString: string) => void;
}

export function ConnectionForm({ onConnected }: ConnectionFormProps) {
  const [connStr, setConnStr] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [schema, setSchema] = useState<Schema | null>(null);

  async function handleConnect(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await testConnection(connStr);
      const s = await analyzeSchema(connStr);
      setSchema(s);
      onConnected(s, connStr);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Connection failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <form onSubmit={handleConnect} className="space-y-3">
        <input
          type="text"
          value={connStr}
          onChange={(e) => setConnStr(e.target.value)}
          placeholder="postgres://user:pass@localhost:5432/mydb"
          className="w-full border rounded px-3 py-2 font-mono text-sm"
          required
        />
        {error && <p className="text-red-600 text-sm">{error}</p>}
        <button
          type="submit"
          disabled={loading || !connStr}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? 'Connecting…' : 'Connect'}
        </button>
      </form>
      {schema && <SchemaPanel schema={schema} />}
    </div>
  );
}
