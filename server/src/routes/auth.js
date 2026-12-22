import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { authenticateToken, getJwtSecret } from '../middleware/auth.js';

export function createAuthRouter(db) {
  const router = Router();

  router.post('/register', async (req, res, next) => {
    try {
      const { username, email, password, privacy_consent } = req.body || {};
      if (!username || String(username).trim().length < 3) {
        return res.status(400).json({ message: 'Никнейм должен содержать минимум 3 символа' });
      }
      const cleanEmail = String(email || '').trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return res.status(400).json({ message: 'Введите корректный email' });
      }
      if (!password || String(password).length < 6) {
        return res.status(400).json({ message: 'Пароль должен содержать минимум 6 символов' });
      }
      if (privacy_consent !== true) {
        return res.status(400).json({ message: 'Необходимо согласие на хранение и обработку персональных данных' });
      }

      const existing = await db.query('SELECT id FROM users WHERE email = $1', [cleanEmail]);
      if (existing.rows.length > 0) {
        return res.status(409).json({ message: 'Пользователь с таким email уже существует' });
      }

      const roleRes = await db.query("SELECT id, name FROM roles WHERE name = 'user'");
      if (roleRes.rows.length === 0) {
        return res.status(500).json({ message: 'Роль user не найдена в базе данных' });
      }

      const passwordHash = await bcrypt.hash(String(password), 10);
      const insertRes = await db.query(
        `INSERT INTO users (role_id, username, email, password_hash, privacy_consent)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, role_id, username, email, is_blocked, privacy_consent, created_at`,
        [roleRes.rows[0].id, String(username).trim(), cleanEmail, passwordHash, true]
      );

      const user = { ...insertRes.rows[0], role: roleRes.rows[0].name };
      const token = jwt.sign(
        { id: user.id, username: user.username, email: user.email, role: user.role },
        getJwtSecret(),
        { expiresIn: '7d' }
      );

      return res.status(201).json({ token, user });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/login', async (req, res, next) => {
    try {
      const { email, password } = req.body || {};
      const cleanEmail = String(email || '').trim().toLowerCase();
      if (!cleanEmail || !password) {
        return res.status(400).json({ message: 'Введите email и пароль' });
      }

      const result = await db.query(
        `SELECT u.id, u.role_id, u.username, u.email, u.password_hash, u.is_blocked, u.created_at, r.name AS role
         FROM users u
         JOIN roles r ON r.id = u.role_id
         WHERE u.email = $1`,
        [cleanEmail]
      );

      if (result.rows.length === 0) {
        return res.status(401).json({ message: 'Неверный email или пароль' });
      }

      const row = result.rows[0];
      const valid = await bcrypt.compare(String(password), row.password_hash);
      if (!valid) {
        return res.status(401).json({ message: 'Неверный email или пароль' });
      }
      if (row.is_blocked) {
        return res.status(403).json({ message: 'Аккаунт заблокирован администратором' });
      }

      const user = {
        id: row.id,
        role_id: row.role_id,
        username: row.username,
        email: row.email,
        role: row.role,
        is_blocked: Boolean(row.is_blocked),
        created_at: row.created_at,
      };

      const token = jwt.sign(
        { id: user.id, username: user.username, email: user.email, role: user.role },
        getJwtSecret(),
        { expiresIn: '7d' }
      );

      return res.json({ token, user });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/me', authenticateToken, async (req, res, next) => {
    try {
      const result = await db.query(
        `SELECT u.id, u.role_id, u.username, u.email, u.is_blocked, u.created_at, r.name AS role
         FROM users u
         JOIN roles r ON r.id = u.role_id
         WHERE u.id = $1`,
        [req.user.id]
      );
      if (result.rows.length === 0) {
        return res.status(401).json({ message: 'Пользователь не найден' });
      }
      if (result.rows[0].is_blocked) {
        return res.status(403).json({ message: 'Аккаунт заблокирован администратором' });
      }
      return res.json(result.rows[0]);
    } catch (err) {
      return next(err);
    }
  });

  router.patch('/me', authenticateToken, async (req, res, next) => {
    try {
      const { username, email } = req.body || {};
      const cleanName = String(username || '').trim();
      const cleanEmail = String(email || '').trim().toLowerCase();
      if (cleanName.length < 3) {
        return res.status(400).json({ message: 'Никнейм должен содержать минимум 3 символа' });
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return res.status(400).json({ message: 'Введите корректный email' });
      }
      const dup = await db.query(
        'SELECT id FROM users WHERE email = $1 AND id <> $2',
        [cleanEmail, req.user.id]
      );
      if (dup.rows.length > 0) {
        return res.status(409).json({ message: 'Этот email уже используется другим аккаунтом' });
      }
      const updateRes = await db.query(
        `UPDATE users u
         SET username = $1, email = $2
         FROM roles r
         WHERE u.id = $3 AND r.id = u.role_id
         RETURNING u.id, u.role_id, u.username, u.email, u.is_blocked, u.created_at, r.name AS role`,
        [cleanName, cleanEmail, req.user.id]
      );
      if (updateRes.rows.length === 0) {
        return res.status(404).json({ message: 'Пользователь не найден' });
      }
      const user = updateRes.rows[0];
      const token = jwt.sign(
        { id: user.id, username: user.username, email: user.email, role: user.role },
        getJwtSecret(),
        { expiresIn: '7d' }
      );
      return res.json({ token, user });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
