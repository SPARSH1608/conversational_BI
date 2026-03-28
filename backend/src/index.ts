import 'dotenv/config';
import express from 'express';
import session from 'express-session';
import { corsMiddleware } from './middleware/cors';
import { errorHandler } from './middleware/error';
import { dbRouter } from './routes/db';
import { schemaRouter } from './routes/schema';
import { queryRouter } from './routes/query';
import { dashboardRouter } from './routes/dashboard';
import { authRouter } from './routes/auth';

export const app = express();

app.use(corsMiddleware);
app.use(express.json({ limit: '1mb' }));

app.use(session({
  secret: process.env.SESSION_SECRET ?? 'dev-secret-32-chars-minimum!!!!!',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', maxAge: 7 * 24 * 60 * 60 * 1000 },
}));

app.use('/api/auth', authRouter);
app.use('/api/db', dbRouter);
app.use('/api/schema', schemaRouter);
app.use('/api/query', queryRouter); // /history and /:id both live here
app.use('/api/dashboard', dashboardRouter);

app.get('/health', (_req, res) => res.json({ status: 'ok' }));

app.use(errorHandler);

if (require.main === module) {
  const port = process.env.PORT ?? 3001;
  app.listen(port, () => console.log(`Server running on port ${port}`));
}
