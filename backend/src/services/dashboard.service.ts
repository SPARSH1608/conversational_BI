import { v4 as uuidv4 } from 'uuid';
import { Dashboard, Widget } from '../types';

const store = new Map<string, Dashboard>();
const tokenIndex = new Map<string, string>(); // shareToken → id

export function create(name: string, widgets: Widget[]): Dashboard {
  const id = `d_${uuidv4().replace(/-/g, '').slice(0, 12)}`;
  const shareToken = `tok_${uuidv4().replace(/-/g, '').slice(0, 16)}`;
  const dashboard: Dashboard = {
    id,
    name,
    widgets,
    shareToken,
    createdAt: new Date().toISOString(),
  };
  store.set(id, dashboard);
  tokenIndex.set(shareToken, id);
  return dashboard;
}

export function getById(id: string): Dashboard | undefined {
  return store.get(id);
}

export function getByToken(token: string): Dashboard | undefined {
  const id = tokenIndex.get(token);
  return id ? store.get(id) : undefined;
}

export function buildShareUrl(shareToken: string, publicUrl: string): string {
  return `${publicUrl}/share/${shareToken}`;
}
