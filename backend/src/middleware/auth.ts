import { Request, Response, NextFunction } from 'express';
import { decrypt } from '../routes/auth';

export function requireOpenAIKey(req: Request, res: Response, next: NextFunction): void {
  const encrypted = req.session?.openaiKey;
  if (!encrypted) {
    res.status(401).json({ error: 'OpenAI API key not set. POST /api/auth/key first.' });
    return;
  }
  try {
    (req as Request & { openaiKey: string }).openaiKey = decrypt(encrypted);
    next();
  } catch {
    res.status(401).json({ error: 'Failed to read API key from session' });
  }
}
