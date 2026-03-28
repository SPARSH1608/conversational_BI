import { Router, Request, Response, NextFunction } from 'express';
import { testConnection } from '../services/db.service';

export const dbRouter = Router();

dbRouter.post('/test', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { connectionString } = req.body as { connectionString?: string };
    if (!connectionString) {
      res.status(400).json({ error: 'connectionString is required' });
      return;
    }
    const result = await testConnection(connectionString);
    res.status(result.success ? 200 : 400).json(result);
  } catch (err) {
    next(err);
  }
});
