'use client';
import { useState, useEffect } from 'react';
import { Dashboard } from '@/lib/types';
import { getDashboardByToken, getQueryById } from '@/lib/api';
import { ChartWidget } from '@/components/ChartWidget';
import { QueryResult } from '@/lib/types';

export default function SharePage({ params }: { params: { token: string } }) {
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [queryResults, setQueryResults] = useState<Record<string, QueryResult>>({});
  const [error, setError] = useState('');

  useEffect(() => {
    getDashboardByToken(params.token)
      .then(async (dash) => {
        setDashboard(dash);
        const results: Record<string, QueryResult> = {};
        await Promise.all(
          dash.widgets.map(async (w) => {
            try { results[w.queryId] = await getQueryById(w.queryId); } catch {}
          })
        );
        setQueryResults(results);
      })
      .catch((err) => setError(err.message));
  }, [params.token]);

  if (error) return <p className="text-red-600">{error}</p>;
  if (!dashboard) return <p className="text-gray-400">Loading…</p>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{dashboard.name}</h1>
      <p className="text-sm text-gray-500">Read-only shared dashboard</p>
      <div className="grid grid-cols-2 gap-4">
        {dashboard.widgets.map((w) => (
          <div key={w.queryId} className="border rounded p-3 bg-white shadow-sm min-h-[200px]">
            {queryResults[w.queryId] ? (
              <ChartWidget
                data={queryResults[w.queryId].data}
                columns={queryResults[w.queryId].columns}
                chartType={w.chartType}
              />
            ) : (
              <div className="flex items-center justify-center h-full text-gray-400 text-sm">
                Loading…
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
