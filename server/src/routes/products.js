import { Router } from 'express';
import { authenticateToken, requireRole } from '../middleware/auth.js';
import { logAdminAction } from '../utils/adminLog.js';

function withBwImage(row) {
  if (!row) return row;
  return {
    ...row,
    image_bw_url: row.image_url ? row.image_url.replace(/\.png$/, '-bw.png') : null,
  };
}

export function createProductsRouter(db) {
  const router = Router();

  router.get('/', async (req, res, next) => {
    try {
      const { q, category, version, core, minPrice, maxPrice, sort, includeInactive } = req.query;
      const conditions = ['p.deleted_at IS NULL'];
      const values = [];

      if (includeInactive !== 'true') {
        conditions.push('p.is_active = TRUE');
      }
      if (q) {
        values.push(`%${String(q).trim()}%`);
        conditions.push(`(p.title ILIKE $${values.length} OR p.short_desc ILIKE $${values.length})`);
      }
      if (category) {
        values.push(String(category).trim());
        conditions.push(`c.slug = $${values.length}`);
      }
      if (version) {
        values.push(`%${String(version).trim()}%`);
        conditions.push(`p.mc_versions ILIKE $${values.length}`);
      }
      if (core) {
        values.push(String(core).trim());
        conditions.push(`LOWER(p.server_core) = LOWER($${values.length})`);
      }
      if (minPrice !== undefined && minPrice !== '') {
        const min = Number(minPrice);
        if (!Number.isNaN(min)) {
          values.push(min);
          conditions.push(`p.price >= $${values.length}`);
        }
      }
      if (maxPrice !== undefined && maxPrice !== '') {
        const max = Number(maxPrice);
        if (!Number.isNaN(max)) {
          values.push(max);
          conditions.push(`p.price <= $${values.length}`);
        }
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

      let orderBy = 'ORDER BY p.id ASC';
      if (sort === 'price_asc') orderBy = 'ORDER BY p.price ASC, p.id ASC';
      else if (sort === 'price_desc') orderBy = 'ORDER BY p.price DESC, p.id ASC';
      else if (sort === 'newest') orderBy = 'ORDER BY p.created_at DESC, p.id DESC';

      const sql = `
        SELECT p.id, p.category_id, c.name AS category_name, c.slug AS category_slug,
               p.title, p.short_desc, p.full_desc, p.price::float AS price,
               p.mc_versions, p.server_core, p.image_url, p.keys_total, p.keys_left, p.is_active, p.created_at
        FROM products p
        JOIN categories c ON c.id = p.category_id
        ${whereClause}
        ${orderBy}
      `;

      const result = await db.query(sql, values);
      return res.json(result.rows.map(withBwImage));
    } catch (err) {
      return next(err);
    }
  });

  router.get('/trash', authenticateToken, requireRole('admin'), async (_req, res, next) => {
    try {
      const result = await db.query(
        `SELECT p.id, p.category_id, c.name AS category_name, c.slug AS category_slug,
                p.title, p.price::float AS price, p.image_url, p.is_active, p.deleted_at, p.deleted_by
         FROM products p
         JOIN categories c ON c.id = p.category_id
         WHERE p.deleted_at IS NOT NULL
         ORDER BY p.deleted_at DESC, p.id DESC`
      );
      return res.json(result.rows.map(withBwImage));
    } catch (err) {
      return next(err);
    }
  });

  router.get('/:id', async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ message: 'Некорректный идентификатор товара' });
      }

      const result = await db.query(
        `SELECT p.id, p.category_id, c.name AS category_name, c.slug AS category_slug,
                p.title, p.short_desc, p.full_desc, p.price::float AS price,
                p.mc_versions, p.server_core, p.image_url, p.keys_total, p.keys_left, p.is_active, p.created_at
         FROM products p
         JOIN categories c ON c.id = p.category_id
         WHERE p.id = $1`,
        [id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ message: 'Товар не найден' });
      }
      return res.json(withBwImage(result.rows[0]));
    } catch (err) {
      return next(err);
    }
  });

  router.post('/', authenticateToken, requireRole('admin', 'manager'), async (req, res, next) => {
    try {
      const {
        category_id,
        title,
        short_desc,
        full_desc,
        price,
        mc_versions,
        server_core,
        image_url,
        keys_total = null,
        keys_left = null,
        is_active = true,
      } = req.body || {};

      if (!title || !short_desc || !full_desc || !mc_versions || !server_core) {
        return res.status(400).json({ message: 'Заполните все обязательные поля товара' });
      }

      const numPrice = Number(price);
      if (Number.isNaN(numPrice) || numPrice <= 0) {
        return res.status(400).json({ message: 'Цена должна быть больше нуля' });
      }

      const catRes = await db.query('SELECT id, name, slug FROM categories WHERE id = $1', [
        Number(category_id),
      ]);
      if (catRes.rows.length === 0) {
        return res.status(400).json({ message: 'Указана несуществующая категория' });
      }

      const parsedKeysTotal = keys_total === '' || keys_total == null ? null : Math.max(0, Math.floor(Number(keys_total)));
      const parsedKeysLeft = keys_left === '' || keys_left == null ? null : Math.max(0, Math.floor(Number(keys_left)));

      const insertRes = await db.query(
        `INSERT INTO products
         (category_id, title, short_desc, full_desc, price, mc_versions, server_core, image_url, keys_total, keys_left, is_active)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
         RETURNING id, category_id, title, short_desc, full_desc, price::float AS price,
                   mc_versions, server_core, image_url, keys_total, keys_left, is_active, created_at`,
        [
          Number(category_id),
          String(title).trim(),
          String(short_desc).trim(),
          String(full_desc).trim(),
          numPrice,
          String(mc_versions).trim(),
          String(server_core).trim(),
          image_url ? String(image_url).trim() : '/images/anarchy-core.png',
          parsedKeysTotal,
          parsedKeysLeft,
          Boolean(is_active),
        ]
      );

      const created = withBwImage({
        ...insertRes.rows[0],
        category_name: catRes.rows[0].name,
        category_slug: catRes.rows[0].slug,
      });
      await logAdminAction(db, req.user, 'create', 'product', created.id, `Добавлен товар «${created.title}»`);
      return res.status(201).json(created);
    } catch (err) {
      return next(err);
    }
  });

  router.put('/:id', authenticateToken, requireRole('admin', 'manager'), async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ message: 'Некорректный идентификатор товара' });
      }

      const {
        category_id,
        title,
        short_desc,
        full_desc,
        price,
        mc_versions,
        server_core,
        image_url,
        keys_total = null,
        keys_left = null,
        is_active = true,
      } = req.body || {};

      if (!title || !short_desc || !full_desc || !mc_versions || !server_core) {
        return res.status(400).json({ message: 'Заполните все обязательные поля товара' });
      }

      const numPrice = Number(price);
      if (Number.isNaN(numPrice) || numPrice <= 0) {
        return res.status(400).json({ message: 'Цена должна быть больше нуля' });
      }

      const catRes = await db.query('SELECT id, name, slug FROM categories WHERE id = $1', [
        Number(category_id),
      ]);
      if (catRes.rows.length === 0) {
        return res.status(400).json({ message: 'Указана несуществующая категория' });
      }

      const parsedKeysTotal = keys_total === '' || keys_total == null ? null : Math.max(0, Math.floor(Number(keys_total)));
      const parsedKeysLeft = keys_left === '' || keys_left == null ? null : Math.max(0, Math.floor(Number(keys_left)));

      const updateRes = await db.query(
        `UPDATE products
         SET category_id = $1, title = $2, short_desc = $3, full_desc = $4,
             price = $5, mc_versions = $6, server_core = $7, image_url = $8,
             keys_total = $9, keys_left = $10, is_active = $11
         WHERE id = $12
         RETURNING id, category_id, title, short_desc, full_desc, price::float AS price,
                   mc_versions, server_core, image_url, keys_total, keys_left, is_active, created_at`,
        [
          Number(category_id),
          String(title).trim(),
          String(short_desc).trim(),
          String(full_desc).trim(),
          numPrice,
          String(mc_versions).trim(),
          String(server_core).trim(),
          image_url ? String(image_url).trim() : '/images/anarchy-core.png',
          parsedKeysTotal,
          parsedKeysLeft,
          Boolean(is_active),
          id,
        ]
      );

      if (updateRes.rows.length === 0) {
        return res.status(404).json({ message: 'Товар не найден' });
      }

      const updated = withBwImage({
        ...updateRes.rows[0],
        category_name: catRes.rows[0].name,
        category_slug: catRes.rows[0].slug,
      });
      await logAdminAction(db, req.user, 'update', 'product', updated.id, `Обновлён товар «${updated.title}»`);
      return res.json(updated);
    } catch (err) {
      return next(err);
    }
  });

  router.patch('/:id/visibility', authenticateToken, requireRole('admin', 'manager'), async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ message: 'Некорректный идентификатор товара' });
      }
      const nextActive = Boolean(req.body?.is_active);
      const upd = await db.query(
        `UPDATE products SET is_active = $1 WHERE id = $2 AND deleted_at IS NULL
         RETURNING id, title, is_active`,
        [nextActive, id]
      );
      if (upd.rows.length === 0) {
        return res.status(404).json({ message: 'Товар не найден' });
      }
      await logAdminAction(
        db,
        req.user,
        nextActive ? 'show' : 'hide',
        'product',
        id,
        nextActive ? `Товар «${upd.rows[0].title}» снова показан` : `Товар «${upd.rows[0].title}» скрыт из каталога`
      );
      return res.json(upd.rows[0]);
    } catch (err) {
      return next(err);
    }
  });

  router.delete('/:id', authenticateToken, requireRole('admin'), async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ message: 'Некорректный идентификатор товара' });
      }
      const delRes = await db.query(
        'UPDATE products SET deleted_at = NOW(), deleted_by = $1 WHERE id = $2 AND deleted_at IS NULL RETURNING id, title',
        [req.user.id, id]
      );
      if (delRes.rows.length === 0) {
        return res.status(404).json({ message: 'Товар не найден' });
      }
      await logAdminAction(db, req.user, 'delete', 'product', id, `Товар «${delRes.rows[0].title}» перемещён в корзину`);
      return res.json({ deleted: true, id });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/:id/restore', authenticateToken, requireRole('admin'), async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ message: 'Некорректный идентификатор товара' });
      }
      const restoreRes = await db.query(
        'UPDATE products SET deleted_at = NULL, deleted_by = NULL WHERE id = $1 AND deleted_at IS NOT NULL RETURNING id, title',
        [id]
      );
      if (restoreRes.rows.length === 0) {
        return res.status(404).json({ message: 'Товар не найден в корзине' });
      }
      await logAdminAction(db, req.user, 'restore', 'product', id, `Товар «${restoreRes.rows[0].title}» восстановлен из корзины`);
      return res.json({ restored: true, id });
    } catch (err) {
      return next(err);
    }
  });

  router.delete('/:id/permanent', authenticateToken, requireRole('admin'), async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ message: 'Некорректный идентификатор товара' });
      }
      const delRes = await db.query('DELETE FROM products WHERE id = $1 AND deleted_at IS NOT NULL RETURNING id, title', [id]);
      if (delRes.rows.length === 0) {
        return res.status(404).json({ message: 'Товар не найден в корзине' });
      }
      await logAdminAction(db, req.user, 'permanent_delete', 'product', id, `Товар «${delRes.rows[0].title}» удалён навсегда`);
      return res.json({ deleted: true, permanent: true, id });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
