import { Router } from 'express';
import { authenticateToken, requireRole } from '../middleware/auth.js';

export function createAdminLogsRouter(db) {
  const router = Router();

  router.get('/', authenticateToken, requireRole('admin', 'manager'), async (req, res, next) => {
    try {
      const { entity_type, q } = req.query;
      const conditions = [];
      const values = [];

      if (entity_type && entity_type !== 'all') {
        values.push(String(entity_type));
        conditions.push(`entity_type = $${values.length}`);
      }
      if (q && String(q).trim()) {
        values.push(`%${String(q).trim()}%`);
        conditions.push(`(actor_name ILIKE $${values.length} OR action ILIKE $${values.length} OR details ILIKE $${values.length})`);
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
      const result = await db.query(
        `SELECT id, actor_id, actor_name, action, entity_type, entity_id, details, created_at
         FROM admin_logs
         ${whereClause}
         ORDER BY created_at DESC, id DESC
         LIMIT 200`,
        values
      );
      return res.json(result.rows);
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
