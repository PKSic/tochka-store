import { Router } from 'express';

export function createCategoriesRouter(db) {
  const router = Router();

  router.get('/', async (_req, res, next) => {
    try {
      const result = await db.query('SELECT id, name, slug FROM categories ORDER BY id ASC');
      return res.json(result.rows);
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
