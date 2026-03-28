'use client';
import React, { useState, useEffect } from 'react';
import GridLayout, { Layout } from 'react-grid-layout';
import { Widget, QueryResult } from '@/lib/types';
import { saveDashboard, getDashboard, shareDashboard, getQueryById } from '@/lib/api';
import { DashboardWidget } from './DashboardWidget';
import { ShareModal } from './ShareModal';

interface DashboardBuilderProps {
  dashboardId?: string;
}

export function DashboardBuilder({ dashboardId }: DashboardBuilderProps) {
  const [widgets, setWidgets] = useState<Widget[]>([]);
  const [queryResults, setQueryResults] = useState<Record<string, QueryResult>>({});
  const [name, setName] = useState('My Dashboard');
  const [saving, setSaving] = useState(false);
  const [shareUrl, setShareUrl] = useState('');
  const [showShare, setShowShare] = useState(false);
  const [error, setError] = useState('');

  // Load pending widgets from sessionStorage on mount (new dashboard)
  useEffect(() => {
    if (dashboardId) return;
    const stored = sessionStorage.getItem('pendingWidgets');
    if (stored) {
      const pending: Array<{ result: QueryResult }> = JSON.parse(stored);
      const ws: Widget[] = pending.map((p, i) => ({
        queryId: p.result.id,
        chartType: p.result.chartType,
        position: { x: (i % 2) * 6, y: Math.floor(i / 2) * 3, w: 6, h: 3 },
      }));
      const qr: Record<string, QueryResult> = {};
      pending.forEach((p) => { qr[p.result.id] = p.result; });
      setWidgets(ws);
      setQueryResults(qr);
    }
  }, [dashboardId]);

  // Load existing dashboard
  useEffect(() => {
    if (!dashboardId) return;
    getDashboard(dashboardId).then(async (dash) => {
      setName(dash.name);
      setWidgets(dash.widgets);
      const results: Record<string, QueryResult> = {};
      await Promise.all(
        dash.widgets.map(async (w) => {
          try {
            results[w.queryId] = await getQueryById(w.queryId);
          } catch {}
        })
      );
      setQueryResults(results);
    }).catch((err) => setError(err.message));
  }, [dashboardId]);

  function handleLayoutChange(layouts: Layout[]) {
    setWidgets((prev) =>
      prev.map((w) => {
        const l = layouts.find((li) => li.i === w.queryId);
        if (!l) return w;
        return { ...w, position: { x: l.x, y: l.y, w: l.w, h: l.h } };
      })
    );
  }

  function removeWidget(queryId: string) {
    setWidgets((prev) => prev.filter((w) => w.queryId !== queryId));
  }

  async function handleSave() {
    setSaving(true);
    setError('');
    try {
      const { id } = await saveDashboard(name, widgets);
      sessionStorage.removeItem('pendingWidgets');
      window.location.href = `/dashboard/${id}`;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  async function handleShare() {
    if (!dashboardId) return;
    try {
      const { shareUrl: url } = await shareDashboard(dashboardId);
      setShareUrl(url);
      setShowShare(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Share failed');
    }
  }

  const layout: Layout[] = widgets.map((w) => ({
    i: w.queryId,
    x: w.position.x,
    y: w.position.y,
    w: w.position.w,
    h: w.position.h,
  }));

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 flex-wrap">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="border rounded px-3 py-1 text-sm font-medium"
        />
        <button
          onClick={handleSave}
          disabled={saving || widgets.length === 0}
          className="bg-blue-600 text-white px-4 py-2 rounded text-sm hover:bg-blue-700 disabled:opacity-50"
        >
          {saving ? 'Saving…' : 'Save Dashboard'}
        </button>
        {dashboardId && (
          <button
            onClick={handleShare}
            className="border px-4 py-2 rounded text-sm hover:bg-gray-50"
          >
            Share
          </button>
        )}
      </div>
      {error && <p className="text-red-600 text-sm">{error}</p>}
      {widgets.length === 0 ? (
        <p className="text-gray-400 text-sm">No widgets yet. Add charts from the Query page.</p>
      ) : (
        <GridLayout
          className="layout"
          layout={layout}
          cols={12}
          rowHeight={100}
          width={1200}
          draggableHandle=".drag-handle"
          onLayoutChange={handleLayoutChange}
        >
          {widgets.map((w) => (
            <div key={w.queryId}>
              {queryResults[w.queryId] ? (
                <DashboardWidget
                  widget={w}
                  queryResult={queryResults[w.queryId]}
                  onRemove={() => removeWidget(w.queryId)}
                />
              ) : (
                <div className="h-full flex items-center justify-center text-gray-400 text-sm border rounded">
                  Loading…
                </div>
              )}
            </div>
          ))}
        </GridLayout>
      )}
      {showShare && shareUrl && (
        <ShareModal shareUrl={shareUrl} onClose={() => setShowShare(false)} />
      )}
    </div>
  );
}
