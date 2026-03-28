import { useState } from 'react';
import { Schema } from '@/lib/types';
import { testConnection, analyzeSchema } from '@/lib/api';

export function useConnection() {
  const [schema, setSchema] = useState<Schema | null>(null);
  const [connectionString, setConnectionString] = useState<string | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function connect(connStr: string) {
    setError(null);
    setIsConnecting(true);
    try {
      await testConnection(connStr);
      const s = await analyzeSchema(connStr);
      setSchema(s);
      setConnectionString(connStr);
      sessionStorage.setItem('connectionString', connStr);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Connection failed');
      throw err;
    } finally {
      setIsConnecting(false);
    }
  }

  function disconnect() {
    setSchema(null);
    setConnectionString(null);
    sessionStorage.removeItem('connectionString');
  }

  return { schema, connectionString, isConnecting, error, connect, disconnect };
}
