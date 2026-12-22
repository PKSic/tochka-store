import { Router } from 'express';
import { authenticateToken, requireRole } from '../middleware/auth.js';
import { logAdminAction } from '../utils/adminLog.js';

export function createUsersRouter(db) {
  const router = Router();

  router.get('/', authenticateToken, requireRole('admin'), async (_req, res, next) => {
    try {
      const result = await db.query(
        `SELECT u.id, u.role_id, r.name AS role, u.username, u.email, u.is_blocked, u.created_at
         FROM users u
         JOIN roles r ON r.id = u.role_id
         WHERE u.deleted_at IS NULL
         ORDER BY u.id ASC`
      );
      return res.json(result.rows);
    } catch (err) {
      return next(err);
    }
  });

  router.get('/trash', authenticateToken, requireRole('admin'), async (_req, res, next) => {
    try {
      const result = await db.query(
        `SELECT u.id, u.role_id, r.name AS role, u.username, u.email, u.is_blocked, u.created_at, u.deleted_at, u.deleted_by
         FROM users u
         JOIN roles r ON r.id = u.role_id
         WHERE u.deleted_at IS NOT NULL
         ORDER BY u.deleted_at DESC, u.id DESC`
      );
      return res.json(result.rows);
    } catch (err) {
      return next(err);
    }
  });

  router.patch('/:id/role', authenticateToken, requireRole('admin'), async (req, res, next) => {
    try {
      const targetId = Number(req.params.id);
      const { role } = req.body || {};
      if (!Number.isInteger(targetId) || targetId <= 0) {
        return res.status(400).json({ message: 'Некорректный идентификатор пользователя' });
      }
      if (targetId === req.user.id) {
        return res.status(400).json({ message: 'Нельзя изменить роль собственной учётной записи' });
      }

      const roleRes = await db.query('SELECT id, name FROM roles WHERE name = $1', [String(role || '')]);
      if (roleRes.rows.length === 0) {
        return res.status(400).json({ message: 'Указанная роль не найдена' });
      }

      const updateRes = await db.query(
        `UPDATE users SET role_id = $1 WHERE id = $2
         RETURNING id, role_id, username, email, is_blocked, created_at`,
        [roleRes.rows[0].id, targetId]
      );
      if (updateRes.rows.length === 0) {
        return res.status(404).json({ message: 'Пользователь не найден' });
      }

      await logAdminAction(db, req.user, 'role', 'user', targetId, `Роль пользователя ${updateRes.rows[0].username} изменена на ${roleRes.rows[0].name}`);
      return res.json({
        ...updateRes.rows[0],
        role: roleRes.rows[0].name,
      });
    } catch (err) {
      return next(err);
    }
  });

  router.patch('/:id/block', authenticateToken, requireRole('admin'), async (req, res, next) => {
    try {
      const targetId = Number(req.params.id);
      const { is_blocked } = req.body || {};
      if (!Number.isInteger(targetId) || targetId <= 0) {
        return res.status(400).json({ message: 'Некорректный идентификатор пользователя' });
      }
      if (targetId === req.user.id) {
        return res.status(400).json({ message: 'Нельзя заблокировать собственную учётную запись' });
      }

      const updateRes = await db.query(
        `UPDATE users u
         SET is_blocked = $1
         FROM roles r
         WHERE u.id = $2 AND r.id = u.role_id
         RETURNING u.id, u.role_id, r.name AS role, u.username, u.email, u.is_blocked, u.created_at`,
        [Boolean(is_blocked), targetId]
      );
      if (updateRes.rows.length === 0) {
        return res.status(404).json({ message: 'Пользователь не найден' });
      }

      await logAdminAction(
        db,
        req.user,
        Boolean(is_blocked) ? 'block' : 'unblock',
        'user',
        targetId,
        Boolean(is_blocked)
          ? `Пользователь ${updateRes.rows[0].username} заблокирован`
          : `Пользователь ${updateRes.rows[0].username} разблокирован`
      );
      return res.json(updateRes.rows[0]);
    } catch (err) {
      return next(err);
    }
  });

  router.delete('/:id', authenticateToken, requireRole('admin'), async (req, res, next) => {
    try {
      const targetId = Number(req.params.id);
      if (!Number.isInteger(targetId) || targetId <= 0) {
        return res.status(400).json({ message: 'Некорректный идентификатор пользователя' });
      }
      if (targetId === req.user.id) {
        return res.status(400).json({ message: 'Нельзя удалить собственную учётную запись' });
      }
      const delRes = await db.query(
        'UPDATE users SET deleted_at = NOW(), deleted_by = $1 WHERE id = $2 AND deleted_at IS NULL RETURNING id, username',
        [req.user.id, targetId]
      );
      if (delRes.rows.length === 0) {
        return res.status(404).json({ message: 'Пользователь не найден' });
      }
      await logAdminAction(db, req.user, 'delete', 'user', targetId, `Пользователь ${delRes.rows[0].username} перемещён в корзину`);
      return res.json({ deleted: true, id: targetId });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/:id/restore', authenticateToken, requireRole('admin'), async (req, res, next) => {
    try {
      const targetId = Number(req.params.id);
      if (!Number.isInteger(targetId) || targetId <= 0) {
        return res.status(400).json({ message: 'Некорректный идентификатор пользователя' });
      }
      const resRow = await db.query(
        'UPDATE users SET deleted_at = NULL, deleted_by = NULL WHERE id = $1 AND deleted_at IS NOT NULL RETURNING id, username',
        [targetId]
      );
      if (resRow.rows.length === 0) {
        return res.status(404).json({ message: 'Пользователь не найден в корзине' });
      }
      await logAdminAction(db, req.user, 'restore', 'user', targetId, `Пользователь ${resRow.rows[0].username} восстановлен из корзины`);
      return res.json({ restored: true, id: targetId });
    } catch (err) {
      return next(err);
    }
  });

  router.delete('/:id/permanent', authenticateToken, requireRole('admin'), async (req, res, next) => {
    try {
      const targetId = Number(req.params.id);
      if (!Number.isInteger(targetId) || targetId <= 0) {
        return res.status(400).json({ message: 'Некорректный идентификатор пользователя' });
      }
      const delRes = await db.query('DELETE FROM users WHERE id = $1 AND deleted_at IS NOT NULL RETURNING id, username', [targetId]);
      if (delRes.rows.length === 0) {
        return res.status(404).json({ message: 'Пользователь не найден в корзине' });
      }
      await logAdminAction(db, req.user, 'permanent_delete', 'user', targetId, `Пользователь ${delRes.rows[0].username} удалён навсегда`);
      return res.json({ deleted: true, permanent: true, id: targetId });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
