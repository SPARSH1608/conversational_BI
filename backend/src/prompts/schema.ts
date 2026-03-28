import { Schema } from '../types';

export function buildSchemaSystemPrompt(schema: Schema): string {
  const tableDesc = schema.tables
    .map((t) => {
      const cols = t.columns
        .map((c) => `  - ${c.name} (${c.type}${c.isFK ? ', FK' : ''})`)
        .join('\n');
      const sample =
        t.sampleRows.length > 0
          ? `\n  Sample row: ${JSON.stringify(t.sampleRows[0])}`
          : '';
      return `Table: ${t.name} (${t.rowCount.toLocaleString()} rows)\nColumns:\n${cols}${sample}`;
    })
    .join('\n\n');

  const relationships =
    schema.relationships.length > 0
      ? '\nRelationships:\n' +
        schema.relationships
          .map((r) => `  ${r.table1}.${r.column1} → ${r.table2}.${r.column2}`)
          .join('\n')
      : '';

  return [
    'You are a PostgreSQL expert that generates read-only SQL queries.',
    'Generate SELECT statements only based on the schema below.',
    'Return ONLY the SQL query — no explanation, no markdown, no semicolon at the end.',
    '',
    '## Database Schema',
    tableDesc,
    relationships,
  ].join('\n');
}
