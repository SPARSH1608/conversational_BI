import { Schema, QueryResult, QueryRecord, Dashboard, Widget, Message } from './types';

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(options?.headers ?? {}) },
    ...options,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `HTTP ${res.status}`);
  }
  return res.json();
}

export function testConnection(connStr: string) {
  return apiFetch<{ success: boolean; tables: string[] }>('/api/db/test', {
    method: 'POST',
    body: JSON.stringify({ connectionString: connStr }),
  });
}

export function analyzeSchema(connStr: string) {
  return apiFetch<Schema>('/api/schema/analyze', {
    method: 'POST',
    body: JSON.stringify({ connectionString: connStr }),
  });
}

export function runQuery(question: string, connStr: string, history: Message[]) {
  return apiFetch<QueryResult>('/api/query', {
    method: 'POST',
    body: JSON.stringify({ question, connectionString: connStr, history }),
  });
}

export function getQueryHistory() {
  return apiFetch<QueryRecord[]>('/api/query/history');
}

export function getQueryById(id: string) {
  return apiFetch<QueryResult>(`/api/query/${id}`);
}

export function saveDashboard(name: string, widgets: Widget[]) {
  return apiFetch<{ id: string; shareToken: string }>('/api/dashboard/save', {
    method: 'POST',
    body: JSON.stringify({ name, widgets }),
  });
}

export function getDashboard(id: string) {
  return apiFetch<Dashboard>(`/api/dashboard/${id}`);
}

export function getDashboardByToken(token: string) {
  return apiFetch<Dashboard>(`/api/dashboard/share/${token}`);
}

export function shareDashboard(dashboardId: string) {
  return apiFetch<{ shareUrl: string }>('/api/dashboard/share', {
    method: 'POST',
    body: JSON.stringify({ dashboardId }),
  });
}

export function setApiKey(key: string) {
  return apiFetch<void>('/api/auth/key', {
    method: 'POST',
    body: JSON.stringify({ key }),
  });
}

export function getAuthStatus() {
  return apiFetch<{ hasKey: boolean }>('/api/auth/status');
}

export function clearApiKey() {
  return apiFetch<void>('/api/auth/key', { method: 'DELETE' });
}
