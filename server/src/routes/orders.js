import { Router } from 'express';
import { authenticateToken, requireRole } from '../middleware/auth.js';
import { logAdminAction } from '../utils/adminLog.js';

const ALLOWED_STATUSES = ['new', 'processing', 'completed'];

async function attachOrderItems(db, orders) {
  if (orders.length === 0) return [];
  const orderIds = orders.map((o) => o.id);
  const itemsRes = await db.query(
    `SELECT oi.id, oi.order_id, oi.product_id, p.title AS product_title,
            oi.quantity, oi.price_at_purchase::float AS price_at_purchase
     FROM order_items oi
     JOIN products p ON p.id = oi.product_id
     WHERE oi.order_id = ANY($1::int[])
     ORDER BY oi.id ASC`,
    [orderIds]
  );

  const byOrder = new Map();
  for (const item of itemsRes.rows) {
    if (!byOrder.has(item.order_id)) byOrder.set(item.order_id, []);
    byOrder.get(item.order_id).push(item);
  }

  return orders.map((order) => ({
    ...order,
    items: byOrder.get(order.id) || [],
  }));
}

export function createOrdersRouter(db) {
  const router = Router();

  router.post('/', authenticateToken, requireRole('admin', 'manager', 'user'), async (req, res, next) => {
    const { items } = req.body || {};
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Корзина пуста' });
    }

    const client = await db.connect();
    try {
      await client.query('BEGIN');

      const userCheck = await client.query('SELECT is_blocked FROM users WHERE id = $1', [req.user.id]);
      if (userCheck.rows[0]?.is_blocked) {
        await client.query('ROLLBACK');
        return res.status(403).json({ message: 'Ваш аккаунт заблокирован администратором' });
      }

      const productIds = items.map((i) => Number(i.product_id));
      const prodRes = await client.query(
        'SELECT id, title, price::float AS price, keys_left FROM products WHERE id = ANY($1::int[]) AND is_active = TRUE',
        [productIds]
      );
      const prodMap = new Map(prodRes.rows.map((p) => [p.id, p]));

      let totalPrice = 0;
      const preparedItems = [];
      for (const entry of items) {
        const pid = Number(entry.product_id);
        const qty = Math.max(1, Math.floor(Number(entry.quantity) || 1));
        const product = prodMap.get(pid);
        if (!product) {
          await client.query('ROLLBACK');
          return res.status(404).json({ message: `Товар #${pid} не найден или недоступен` });
        }
        if (product.keys_left !== null && product.keys_left !== undefined) {
          if (product.keys_left <= 0) {
            await client.query('ROLLBACK');
            return res.status(400).json({ message: `Ключи для товара «${product.title}» закончились` });
          }
          if (qty > product.keys_left) {
            await client.query('ROLLBACK');
            return res.status(400).json({ message: `Для товара «${product.title}» доступно только ${product.keys_left} ключей` });
          }
        }
        totalPrice += product.price * qty;
        preparedItems.push({
          product_id: product.id,
          product_title: product.title,
          quantity: qty,
          price_at_purchase: product.price,
          has_key_limit: product.keys_left !== null && product.keys_left !== undefined,
        });
      }

      const orderRes = await client.query(
        `INSERT INTO orders (user_id, total_price, status)
         VALUES ($1, $2, 'new')
         RETURNING id, user_id, total_price::float AS total_price, status, created_at`,
        [req.user.id, totalPrice]
      );
      const order = orderRes.rows[0];

      const insertedItems = [];
      for (const item of preparedItems) {
        const itemRes = await client.query(
          `INSERT INTO order_items (order_id, product_id, quantity, price_at_purchase)
           VALUES ($1, $2, $3, $4)
           RETURNING id, order_id, product_id, quantity, price_at_purchase::float AS price_at_purchase`,
          [order.id, item.product_id, item.quantity, item.price_at_purchase]
        );
        if (item.has_key_limit) {
          await client.query(
            'UPDATE products SET keys_left = GREATEST(0, keys_left - $1) WHERE id = $2 AND keys_left IS NOT NULL',
            [item.quantity, item.product_id]
          );
        }
        insertedItems.push({
          ...itemRes.rows[0],
          product_title: item.product_title,
        });
      }

      await client.query('COMMIT');
      return res.status(201).json({
        ...order,
        username: req.user.username,
        email: req.user.email,
        items: insertedItems,
      });
    } catch (err) {
      await client.query('ROLLBACK');
      return next(err);
    } finally {
      client.release();
    }
  });

  router.get('/my', authenticateToken, requireRole('admin', 'manager', 'user'), async (req, res, next) => {
    try {
      const ordersRes = await db.query(
        `SELECT o.id, o.user_id, u.username, u.email,
                o.total_price::float AS total_price, o.status, o.created_at
         FROM orders o
         JOIN users u ON u.id = o.user_id
         WHERE o.user_id = $1 AND o.deleted_at IS NULL
         ORDER BY o.created_at DESC, o.id DESC`,
        [req.user.id]
      );
      const enriched = await attachOrderItems(db, ordersRes.rows);
      return res.json(enriched);
    } catch (err) {
      return next(err);
    }
  });

  router.get('/', authenticateToken, requireRole('admin', 'manager'), async (_req, res, next) => {
    try {
      const ordersRes = await db.query(
        `SELECT o.id, o.user_id, u.username, u.email,
                o.total_price::float AS total_price, o.status, o.created_at
         FROM orders o
         JOIN users u ON u.id = o.user_id
         WHERE o.deleted_at IS NULL
         ORDER BY o.created_at DESC, o.id DESC`
      );
      const enriched = await attachOrderItems(db, ordersRes.rows);
      return res.json(enriched);
    } catch (err) {
      return next(err);
    }
  });

  router.get('/trash', authenticateToken, requireRole('admin'), async (_req, res, next) => {
    try {
      const ordersRes = await db.query(
        `SELECT o.id, o.user_id, u.username, u.email,
                o.total_price::float AS total_price, o.status, o.created_at, o.deleted_at, o.deleted_by
         FROM orders o
         JOIN users u ON u.id = o.user_id
         WHERE o.deleted_at IS NOT NULL
         ORDER BY o.deleted_at DESC, o.id DESC`
      );
      const enriched = await attachOrderItems(db, ordersRes.rows);
      return res.json(enriched);
    } catch (err) {
      return next(err);
    }
  });

  router.patch('/:id/status', authenticateToken, requireRole('admin', 'manager'), async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      const { status } = req.body || {};
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ message: 'Некорректный идентификатор заказа' });
      }
      if (!ALLOWED_STATUSES.includes(status)) {
        return res.status(400).json({ message: 'Недопустимый статус заказа' });
      }

      const updateRes = await db.query(
        `UPDATE orders SET status = $1 WHERE id = $2
         RETURNING id, user_id, total_price::float AS total_price, status, created_at`,
        [status, id]
      );
      if (updateRes.rows.length === 0) {
        return res.status(404).json({ message: 'Заказ не найден' });
      }
      await logAdminAction(db, req.user, 'status', 'order', id, `Статус заказа #${id} изменён на ${status}`);
      return res.json(updateRes.rows[0]);
    } catch (err) {
      return next(err);
    }
  });

  router.delete('/:id', authenticateToken, requireRole('admin'), async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ message: 'Некорректный идентификатор заказа' });
      }
      const delRes = await db.query(
        'UPDATE orders SET deleted_at = NOW(), deleted_by = $1 WHERE id = $2 AND deleted_at IS NULL RETURNING id',
        [req.user.id, id]
      );
      if (delRes.rows.length === 0) {
        return res.status(404).json({ message: 'Заказ не найден' });
      }
      await logAdminAction(db, req.user, 'delete', 'order', id, `Заказ #${id} перемещён в корзину`);
      return res.json({ deleted: true, id });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/:id/restore', authenticateToken, requireRole('admin'), async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ message: 'Некорректный идентификатор заказа' });
      }
      const resRow = await db.query(
        'UPDATE orders SET deleted_at = NULL, deleted_by = NULL WHERE id = $1 AND deleted_at IS NOT NULL RETURNING id',
        [id]
      );
      if (resRow.rows.length === 0) {
        return res.status(404).json({ message: 'Заказ не найден в корзине' });
      }
      await logAdminAction(db, req.user, 'restore', 'order', id, `Заказ #${id} восстановлен из корзины`);
      return res.json({ restored: true, id });
    } catch (err) {
      return next(err);
    }
  });

  router.delete('/:id/permanent', authenticateToken, requireRole('admin'), async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ message: 'Некорректный идентификатор заказа' });
      }
      const delRes = await db.query('DELETE FROM orders WHERE id = $1 AND deleted_at IS NOT NULL RETURNING id', [id]);
      if (delRes.rows.length === 0) {
        return res.status(404).json({ message: 'Заказ не найден в корзине' });
      }
      await logAdminAction(db, req.user, 'permanent_delete', 'order', id, `Заказ #${id} удалён навсегда`);
      return res.json({ deleted: true, permanent: true, id });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
