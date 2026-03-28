'use client';
import React, { useState, useEffect } from 'react';
import { getAuthStatus, setApiKey } from '@/lib/api';

export function KeyEntryModal() {
  const [visible, setVisible] = useState(false);
  const [key, setKey] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getAuthStatus()
      .then(({ hasKey }) => { if (!hasKey) setVisible(true); })
      .catch(() => setVisible(true));
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await setApiKey(key);
      setVisible(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save key');
    } finally {
      setLoading(false);
    }
  }

  if (!visible) return null;

  return (
    <div
      data-testid="key-modal"
      className="fixed inset-0 bg-black/60 flex items-center justify-center z-50"
    >
      <form
        onSubmit={handleSave}
        className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md space-y-4"
      >
        <h2 className="text-lg font-semibold">Enter OpenAI API Key</h2>
        <p className="text-sm text-gray-600">
          Your key is encrypted and stored server-side. It never appears in browser storage.
        </p>
        <input
          type="text"
          value={key}
          onChange={(e) => setKey(e.target.value)}
          placeholder="sk-..."
          className="w-full border rounded px-3 py-2 font-mono text-sm"
          required
        />
        {error && <p className="text-red-600 text-sm">{error}</p>}
        <button
          type="submit"
          disabled={loading || !key.startsWith('sk-')}
          className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? 'Saving…' : 'Save'}
        </button>
      </form>
    </div>
  );
}
