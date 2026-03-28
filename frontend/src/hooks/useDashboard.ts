import { useState } from 'react';
import { Dashboard, Widget } from '@/lib/types';
import { saveDashboard, getDashboard, shareDashboard } from '@/lib/api';

export function useDashboard() {
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);

  async function save(name: string, widgets: Widget[]) {
    setIsSaving(true);
    try {
      const { id, shareToken } = await saveDashboard(name, widgets);
      setDashboard({ id, name, widgets, shareToken, createdAt: new Date().toISOString() });
    } finally {
      setIsSaving(false);
    }
  }

  async function load(id: string) {
    const d = await getDashboard(id);
    setDashboard(d);
  }

  async function share(dashboardId: string): Promise<string> {
    const { shareUrl: url } = await shareDashboard(dashboardId);
    setShareUrl(url);
    return url;
  }

  return { dashboard, isSaving, shareUrl, save, load, share };
}
