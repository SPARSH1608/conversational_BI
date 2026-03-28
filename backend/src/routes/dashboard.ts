import { Router, Request, Response, NextFunction } from 'express';
import { create, getById, getByToken, buildShareUrl } from '../services/dashboard.service';
import { Widget } from '../types';

export const dashboardRouter = Router();

dashboardRouter.post('/save', (req: Request, res: Response) => {
  const { name, widgets } = req.body as { name?: string; widgets?: Widget[] };
  if (!name || !widgets) {
    res.status(400).json({ error: 'name and widgets are required' });
    return;
  }
  const dashboard = create(name, widgets);
  res.json({ id: dashboard.id, shareToken: dashboard.shareToken });
});

dashboardRouter.get('/share/:token', (req: Request, res: Response) => {
  const { token } = req.params;
  const dashboard = getByToken(token);
  if (!dashboard) return res.status(404).json({ error: 'Dashboard not found' });
  res.json(dashboard);
});

dashboardRouter.get('/:id', (req: Request, res: Response) => {
  const dashboard = getById(req.params.id);
  if (!dashboard) {
    res.status(404).json({ error: 'Dashboard not found' });
    return;
  }
  res.json(dashboard);
});

dashboardRouter.post('/share', (req: Request, res: Response, next: NextFunction) => {
  try {
    const { dashboardId } = req.body as { dashboardId?: string };
    if (!dashboardId) {
      res.status(400).json({ error: 'dashboardId is required' });
      return;
    }
    const dashboard = getById(dashboardId);
    if (!dashboard) {
      res.status(404).json({ error: 'Dashboard not found' });
      return;
    }
    const publicUrl = process.env.PUBLIC_URL ?? 'http://localhost:3001';
    const shareUrl = buildShareUrl(dashboard.shareToken, publicUrl);
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    res.json({ shareUrl, expiresAt });
  } catch (err) {
    next(err);
  }
});
