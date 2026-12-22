import express from 'express';
import cors from 'cors';
import { createAuthRouter } from './routes/auth.js';
import { createCategoriesRouter } from './routes/categories.js';
import { createProductsRouter } from './routes/products.js';
import { createOrdersRouter } from './routes/orders.js';
import { createUsersRouter } from './routes/users.js';
import { createAdminLogsRouter } from './routes/adminLogs.js';

export function createApp(db) {
  const app = express();
  const origin = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

  app.use(cors({ origin, credentials: true }));
  app.use(express.json());

  app.get('/api/health', async (_req, res) => {
    try {
      await db.query('SELECT 1');
      return res.json({ status: 'ok', db: 'connected' });
    } catch (err) {
      return res.status(500).json({ status: 'error', message: err.message });
    }
  });

  app.use('/api/auth', createAuthRouter(db));
  app.use('/api/categories', createCategoriesRouter(db));
  app.use('/api/products', createProductsRouter(db));
  app.use('/api/orders', createOrdersRouter(db));
  app.use('/api/users', createUsersRouter(db));
  app.use('/api/admin-logs', createAdminLogsRouter(db));

  app.use((_req, res) => {
    res.status(404).json({ message: 'Маршрут не найден' });
  });

  app.use((err, _req, res, _next) => {
    console.error(err);
    res.status(500).json({ message: 'Внутренняя ошибка сервера' });
  });

  return app;
}
