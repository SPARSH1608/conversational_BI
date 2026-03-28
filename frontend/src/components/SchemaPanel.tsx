'use client';
import React, { useState } from 'react';
import { Schema } from '@/lib/types';

interface SchemaPanelProps {
  schema: Schema;
}

export function SchemaPanel({ schema }: SchemaPanelProps) {
  const [open, setOpen] = useState<Record<string, boolean>>({});

  function toggle(name: string) {
    setOpen((prev) => ({ ...prev, [name]: !prev[name] }));
  }

  return (
    <div className="border rounded p-3 bg-gray-50 text-sm">
      <p className="font-medium mb-2 text-gray-600">{schema.summary}</p>
      {schema.tables.map((t) => (
        <div key={t.name} className="mb-1">
          <button
            className="flex items-center gap-1 font-mono font-semibold text-blue-700 hover:underline"
            onClick={() => toggle(t.name)}
          >
            {open[t.name] ? '▼' : '▶'} {t.name}
            <span className="text-gray-400 font-normal ml-1">({t.rowCount} rows)</span>
          </button>
          {open[t.name] && (
            <ul className="ml-6 mt-1 space-y-0.5 text-gray-600">
              {t.columns.map((c) => (
                <li key={c.name}>
                  <span className="font-mono">{c.name}</span>
                  <span className="text-gray-400 ml-1">{c.type}</span>
                  {c.isPK && <span className="ml-1 text-yellow-600 text-xs">PK</span>}
                  {c.isFK && <span className="ml-1 text-purple-600 text-xs">FK</span>}
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </div>
  );
}
