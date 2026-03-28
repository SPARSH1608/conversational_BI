'use client';
import React from 'react';
import { Widget, QueryResult } from '@/lib/types';
import { ChartWidget } from './ChartWidget';

interface DashboardWidgetProps {
  widget: Widget;
  queryResult: QueryResult;
  onRemove: () => void;
}

export function DashboardWidget({ widget, queryResult, onRemove }: DashboardWidgetProps) {
  return (
    <div className="h-full bg-white border rounded shadow-sm p-2 flex flex-col">
      <div className="flex justify-end mb-1">
        <button
          onClick={onRemove}
          aria-label="Remove widget"
          className="text-gray-400 hover:text-red-500 text-xs px-1"
        >
          ×
        </button>
      </div>
      <div className="flex-1 min-h-0">
        <ChartWidget
          data={queryResult.data}
          columns={queryResult.columns}
          chartType={widget.chartType}
        />
      </div>
    </div>
  );
}
