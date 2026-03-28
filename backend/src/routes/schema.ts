import { Router, Request, Response, NextFunction } from 'express';
import { getSchema } from '../services/db.service';

export const schemaRouter = Router();

schemaRouter.post('/analyze', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { connectionString } = req.body as { connectionString?: string };
    if (!connectionString) {
      res.status(400).json({ error: 'connectionString is required' });
      return;
    }
    const schema = await getSchema(connectionString);
    res.json(schema);
  } catch (err) {
    next(err);
  }
});
