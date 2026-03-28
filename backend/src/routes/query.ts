import { Router, Request, Response, NextFunction } from 'express';
import { requireOpenAIKey } from '../middleware/auth';
import { runQuery, getQueryById, getHistory } from '../services/query.service';
import { Message } from '../types';

export const queryRouter = Router();

queryRouter.post('/', requireOpenAIKey, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { question, connectionString, history } = req.body as {
      question?: string;
      connectionString?: string;
      history?: Message[];
    };
    if (!question || !connectionString) {
      res.status(400).json({ error: 'question and connectionString are required' });
      return;
    }
    const apiKey = (req as any).openaiKey as string;
    const result = await runQuery(question, connectionString, history ?? [], apiKey);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// GET /api/query/history — must be registered BEFORE /:id
queryRouter.get('/history', (_req: Request, res: Response) => {
  const items = getHistory(50).map(({ id, question, sql, createdAt }) => ({
    id, question, sql, createdAt,
  }));
  res.json(items);
});

queryRouter.get('/:id', (req: Request, res: Response) => {
  const result = getQueryById(req.params.id);
  if (!result) {
    res.status(404).json({ error: 'Query not found' });
    return;
  }
  res.json(result);
});
