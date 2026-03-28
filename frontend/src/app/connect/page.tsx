'use client';
import { useRouter } from 'next/navigation';
import { ConnectionForm } from '@/components/ConnectionForm';
import { Schema } from '@/lib/types';

export default function ConnectPage() {
  const router = useRouter();

  function handleConnected(_schema: Schema, connStr: string) {
    sessionStorage.setItem('connectionString', connStr);
    router.push('/query');
  }

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <h1 className="text-2xl font-bold">Connect to Database</h1>
      <p className="text-gray-600 text-sm">
        Enter your PostgreSQL connection string to get started.
      </p>
      <ConnectionForm onConnected={handleConnected} />
    </div>
  );
}
