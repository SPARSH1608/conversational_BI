'use client';
import React from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar, Line, Pie } from 'react-chartjs-2';
import { ChartType } from '@/lib/types';

ChartJS.register(
  CategoryScale, LinearScale, BarElement, LineElement,
  PointElement, ArcElement, Title, Tooltip, Legend
);

interface ChartWidgetProps {
  data: Record<string, unknown>[];
  columns: string[];
  chartType: ChartType;
  onTypeChange?: (type: ChartType) => void;
}

function TableFallback({ data, columns }: { data: Record<string, unknown>[]; columns: string[] }) {
  return (
    <div className="overflow-auto">
      <table className="min-w-full text-sm border-collapse">
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c} className="border px-3 py-1 bg-gray-100 text-left font-medium">{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, i) => (
            <tr key={i}>
              {columns.map((c) => (
                <td key={c} className="border px-3 py-1">{String(row[c] ?? '')}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ChartWidget({ data, columns, chartType, onTypeChange }: ChartWidgetProps) {
  if (!data.length || !chartType || chartType === 'table') {
    return <TableFallback data={data} columns={columns} />;
  }

  if (chartType === 'gauge') {
    const val = data[0]?.[columns[0]];
    return (
      <div className="flex flex-col items-center justify-center h-full py-8">
        <div data-testid="gauge-value" className="text-5xl font-bold text-blue-600">
          {String(val ?? '')}
        </div>
        <div className="text-gray-500 mt-2">{columns[0]}</div>
      </div>
    );
  }

  const labels = data.map((row) => String(row[columns[0]] ?? ''));
  const values = data.map((row) => Number(row[columns[1]] ?? row[columns[0]] ?? 0));
  const dataset = { label: columns[columns.length - 1], data: values, backgroundColor: 'rgba(59,130,246,0.6)' };

  if (chartType === 'bar') {
    return <Bar data={{ labels, datasets: [dataset] }} options={{ responsive: true }} />;
  }
  if (chartType === 'line') {
    return <Line data={{ labels, datasets: [{ ...dataset, borderColor: 'rgba(59,130,246,1)', tension: 0.3 }] }} options={{ responsive: true }} />;
  }
  if (chartType === 'pie') {
    return (
      <Pie
        data={{
          labels,
          datasets: [{ data: values, backgroundColor: ['#3b82f6','#10b981','#f59e0b','#ef4444','#8b5cf6'] }],
        }}
        options={{ responsive: true }}
      />
    );
  }

  return <TableFallback data={data} columns={columns} />;
}
