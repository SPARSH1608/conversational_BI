import { Router } from 'express';
import { encrypt, decrypt } from '../utils/crypto';

// Augment express-session types
declare module 'express-session' {
  interface SessionData {
    openaiKey?: string;
  }
}

const router = Router();

router.post('/key', (req, res) => {
  const { key } = req.body as { key?: string };
  if (!key || !key.startsWith('sk-')) {
    return res.status(400).json({ error: 'Invalid API key format' });
  }
  req.session.openaiKey = encrypt(key);
  res.json({ success: true });
});

router.get('/status', (req, res) => {
  res.json({ hasKey: !!req.session.openaiKey });
});

router.delete('/key', (req, res) => {
  delete req.session.openaiKey;
  res.json({ success: true });
});

export { router as authRouter, decrypt };
