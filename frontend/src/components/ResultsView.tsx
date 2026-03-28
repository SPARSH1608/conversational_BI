'use client';
import React, { useState } from 'react';
import { QueryResult, ChartType } from '@/lib/types';
import { ChartWidget } from './ChartWidget';

interface ResultsViewProps {
  result: QueryResult | null;
  onAddToDashboard: (result: QueryResult) => void;
}

const CHART_TYPES: ChartType[] = ['bar', 'line', 'pie', 'gauge', 'table'];

export function ResultsView({ result, onAddToDashboard }: ResultsViewProps) {
  const [chartType, setChartType] = useState<ChartType>(null);

  if (!result) return null;

  const effectiveType = chartType ?? result.chartType;

  return (
    <div className="space-y-4">
      <div className="bg-gray-900 text-green-400 rounded p-3 text-sm font-mono overflow-auto">
        <pre>{result.sql}</pre>
      </div>
      <div className="flex items-center gap-4">
        <span className="text-sm text-gray-500">{result.rowCount} rows</span>
        <select
          value={effectiveType ?? 'table'}
          onChange={(e) => setChartType(e.target.value as ChartType)}
          className="border rounded px-2 py-1 text-sm"
        >
          {CHART_TYPES.map((t) => (
            <option key={t} value={t ?? 'table'}>{t ?? 'table'}</option>
          ))}
        </select>
        <button
          onClick={() => onAddToDashboard({ ...result, chartType: effectiveType })}
          className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700"
        >
          Add to Dashboard
        </button>
      </div>
      <div className="border rounded p-3 min-h-[200px]">
        <ChartWidget
          data={result.data}
          columns={result.columns}
          chartType={effectiveType}
          onTypeChange={setChartType}
        />
      </div>
    </div>
  );
}
