export interface ColumnInfo {
  name: string;
  type: string;
  isFK: boolean;
}

export interface TableInfo {
  name: string;
  columns: ColumnInfo[];
  rowCount: number;
  sampleRows: Record<string, unknown>[];
}

export interface Relationship {
  table1: string;
  column1: string;
  table2: string;
  column2: string;
}

export interface Schema {
  tables: TableInfo[];
  relationships: Relationship[];
  summary: string;
}

export type ChartType = 'gauge' | 'pie' | 'line' | 'bar' | 'table' | null;

export interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export interface QueryResult {
  id: string;
  question: string;
  sql: string;
  data: Record<string, unknown>[];
  columns: string[];
  rowCount: number;
  chartType: ChartType;
  createdAt: string;
}

export interface Widget {
  queryId: string;
  chartType: ChartType;
  position: { x: number; y: number };
}

export interface Dashboard {
  id: string;
  name: string;
  widgets: Widget[];
  shareToken: string;
  createdAt: string;
}

export interface SafetyResult {
  safe: boolean;
  reason?: string;
}

export interface ExecuteResult {
  rows: Record<string, unknown>[];
  columns: string[];
}
