import {
  PREVIEW_CATEGORIES,
  PREVIEW_ORDERS,
  PREVIEW_PRODUCTS,
  PREVIEW_ROLES,
  PREVIEW_USERS,
} from '../data/previewCatalog';

const API_URL = import.meta.env.VITE_API_URL || '/api';
const IS_PREVIEW = import.meta.env.VITE_PREVIEW_MODE === 'true';

const STORE_KEY = 'tochka_preview_db_v6';
const TOKEN_KEY = 'tochka_token';

function createInitialLogs() {
  const now = Date.now();
  return [
    {
      id: 3,
      actor_id: 1,
      actor_name: 'admin',
      action: 'status',
      entity_type: 'order',
      entity_id: 1002,
      details: 'Статус заказа #1002 изменён на «В обработке»',
      created_at: new Date(now - 1000 * 60 * 45).toISOString(),
    },
    {
      id: 2,
      actor_id: 1,
      actor_name: 'admin',
      action: 'update',
      entity_type: 'product',
      entity_id: 61,
      details: 'Установлен лимит ключей для «Opt» (5 / 10)',
      created_at: new Date(now - 1000 * 60 * 180).toISOString(),
    },
    {
      id: 1,
      actor_id: 1,
      actor_name: 'admin',
      action: 'update',
      entity_type: 'product',
      entity_id: 68,
      details: 'Установлен лимит ключей для «PKSicSuite» (3 / 5)',
      created_at: new Date(now - 1000 * 60 * 320).toISOString(),
    },
  ];
}

function appendPreviewLog(db, actor, action, entityType, entityId, details) {
  if (!Array.isArray(db.admin_logs)) db.admin_logs = [];
  const nextId = db.admin_logs.reduce((max, item) => Math.max(max, item.id || 0), 0) + 1;
  db.admin_logs.unshift({
    id: nextId,
    actor_id: actor?.id || null,
    actor_name: actor?.username || 'admin',
    action,
    entity_type: entityType,
    entity_id: entityId || null,
    details,
    created_at: new Date().toISOString(),
  });
  if (db.admin_logs.length > 200) db.admin_logs.length = 200;
}

function loadPreviewDb() {
  try {
    const raw = sessionStorage.getItem(STORE_KEY) || localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed.admin_logs)) parsed.admin_logs = createInitialLogs();
      sessionStorage.setItem(STORE_KEY, JSON.stringify(parsed));
      return parsed;
    }
  } catch {
  }
  const initial = {
    roles: PREVIEW_ROLES,
    users: PREVIEW_USERS,
    categories: PREVIEW_CATEGORIES,
    products: PREVIEW_PRODUCTS,
    orders: PREVIEW_ORDERS,
    admin_logs: createInitialLogs(),
  };
  savePreviewDb(initial);
  return initial;
}

function savePreviewDb(db) {
  try {
    const serialized = JSON.stringify(db);
    sessionStorage.setItem(STORE_KEY, serialized);
    localStorage.setItem(STORE_KEY, serialized);
  } catch {
  }
}

function makePreviewError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function getAuthToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function decodePreviewUser(db) {
  const token = getAuthToken();
  if (!token || !token.startsWith('preview.')) return null;
  const userId = Number(token.split('.')[1]);
  const user = db.users.find((u) => u.id === userId);
  if (!user) return null;
  const roleObj = db.roles.find((r) => r.id === user.role_id);
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    role_id: user.role_id,
    role: roleObj ? roleObj.name : user.role,
    is_blocked: Boolean(user.is_blocked),
    created_at: user.created_at,
  };
}

function requirePreviewRole(db, allowedRoles) {
  const user = decodePreviewUser(db);
  if (!user) throw makePreviewError(401, 'Требуется авторизация');
  if (user.is_blocked) throw makePreviewError(403, 'Ваш аккаунт заблокирован администратором');
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    throw makePreviewError(403, 'Недостаточно прав для выполнения операции');
  }
  return user;
}

async function realFetch(path, options = {}) {
  const token = getAuthToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 204) return null;
  const data = await response.json().catch(() => undefined);
  if (!response.ok) {
    const err = new Error(data?.message || `Ошибка запроса (${response.status})`);
    err.status = response.status;
    throw err;
  }
  if (data === undefined) throw new Error('Сервер вернул ответ в неподдерживаемом формате');
  return data;
}

export const api = {
  isPreviewMode: IS_PREVIEW,

  async getCategories() {
    if (!IS_PREVIEW) return realFetch('/categories');
    const db = loadPreviewDb();
    return db.categories;
  },

  async getProducts(params = {}) {
    if (!IS_PREVIEW) {
      const qs = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') qs.set(k, v);
      });
      const query = qs.toString();
      return realFetch(`/products${query ? `?${query}` : ''}`);
    }

    const db = loadPreviewDb();
    let list = db.products.filter(
      (p) => !p.deleted_at && (params.includeInactive ? true : p.is_active)
    );

    if (params.q) {
      const needle = params.q.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(needle) ||
          p.short_desc.toLowerCase().includes(needle)
      );
    }
    if (params.category) {
      list = list.filter((p) => p.category_slug === params.category);
    }
    if (params.version) {
      list = list.filter((p) => p.mc_versions.includes(params.version));
    }
    if (params.core) {
      list = list.filter(
        (p) => p.server_core.toLowerCase() === params.core.toLowerCase()
      );
    }
    if (params.minPrice !== undefined && params.minPrice !== '') {
      const min = Number(params.minPrice);
      if (!Number.isNaN(min)) list = list.filter((p) => Number(p.price) >= min);
    }
    if (params.maxPrice !== undefined && params.maxPrice !== '') {
      const max = Number(params.maxPrice);
      if (!Number.isNaN(max)) list = list.filter((p) => Number(p.price) <= max);
    }

    if (params.sort === 'price_asc') {
      list = [...list].sort((a, b) => Number(a.price) - Number(b.price));
    } else if (params.sort === 'price_desc') {
      list = [...list].sort((a, b) => Number(b.price) - Number(a.price));
    } else if (params.sort === 'newest') {
      list = [...list].sort(
        (a, b) => new Date(b.created_at) - new Date(a.created_at)
      );
    }

    return list;
  },

  async getProductById(id) {
    if (!IS_PREVIEW) return realFetch(`/products/${id}`);
    const db = loadPreviewDb();
    const product = db.products.find((p) => p.id === Number(id) && !p.deleted_at);
    if (!product) throw makePreviewError(404, 'Товар не найден');
    return product;
  },

  async createProduct(payload) {
    if (!IS_PREVIEW) {
      return realFetch('/products', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    }
    const db = loadPreviewDb();
    const actor = requirePreviewRole(db, ['admin', 'manager']);
    const category = db.categories.find((c) => c.id === Number(payload.category_id));
    if (!category) throw makePreviewError(400, 'Указана неверная категория');

    const nextId = db.products.reduce((max, p) => Math.max(max, p.id), 0) + 1;
    const created = {
      id: nextId,
      category_id: category.id,
      category_name: category.name,
      category_slug: category.slug,
      title: payload.title.trim(),
      short_desc: payload.short_desc.trim(),
      full_desc: payload.full_desc.trim(),
      price: Number(payload.price),
      mc_versions: payload.mc_versions.trim(),
      server_core: payload.server_core.trim(),
      image_url: payload.image_url || '/images/anarchy-core.png',
      image_bw_url: (payload.image_url || '/images/anarchy-core.png').replace(/\.png$/, '-bw.png'),
      keys_total: payload.keys_total === '' || payload.keys_total == null ? null : Math.max(0, Math.floor(Number(payload.keys_total))),
      keys_left: payload.keys_left === '' || payload.keys_left == null ? null : Math.max(0, Math.floor(Number(payload.keys_left))),
      is_active: payload.is_active !== false,
      created_at: new Date().toISOString(),
    };
    db.products.unshift(created);
    appendPreviewLog(db, actor, 'create', 'product', created.id, `Добавлен товар «${created.title}»`);
    savePreviewDb(db);
    return created;
  },

  async updateProduct(id, payload) {
    if (!IS_PREVIEW) {
      return realFetch(`/products/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
    }
    const db = loadPreviewDb();
    const actor = requirePreviewRole(db, ['admin', 'manager']);
    const idx = db.products.findIndex((p) => p.id === Number(id) && !p.deleted_at);
    if (idx === -1) throw makePreviewError(404, 'Товар не найден');

    const category = db.categories.find((c) => c.id === Number(payload.category_id));
    if (!category) throw makePreviewError(400, 'Указана неверная категория');

    const updated = {
      ...db.products[idx],
      category_id: category.id,
      category_name: category.name,
      category_slug: category.slug,
      title: payload.title.trim(),
      short_desc: payload.short_desc.trim(),
      full_desc: payload.full_desc.trim(),
      price: Number(payload.price),
      mc_versions: payload.mc_versions.trim(),
      server_core: payload.server_core.trim(),
      image_url: payload.image_url || db.products[idx].image_url,
      image_bw_url: (payload.image_url || db.products[idx].image_url).replace(/\.png$/, '-bw.png'),
      keys_total: payload.keys_total === '' || payload.keys_total == null ? null : Math.max(0, Math.floor(Number(payload.keys_total))),
      keys_left: payload.keys_left === '' || payload.keys_left == null ? null : Math.max(0, Math.floor(Number(payload.keys_left))),
      is_active: payload.is_active !== false,
    };
    db.products[idx] = updated;
    appendPreviewLog(db, actor, 'update', 'product', updated.id, `Обновлён товар «${updated.title}»`);
    savePreviewDb(db);
    return updated;
  },

  async toggleProductVisibility(id, isActive) {
    if (!IS_PREVIEW) {
      return realFetch(`/products/${id}/visibility`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: Boolean(isActive) }),
      });
    }
    const db = loadPreviewDb();
    const actor = requirePreviewRole(db, ['admin', 'manager']);
    const idx = db.products.findIndex((p) => p.id === Number(id) && !p.deleted_at);
    if (idx === -1) throw makePreviewError(404, 'Товар не найден');
    db.products[idx] = { ...db.products[idx], is_active: Boolean(isActive) };
    appendPreviewLog(
      db,
      actor,
      isActive ? 'show' : 'hide',
      'product',
      Number(id),
      isActive
        ? `Товар «${db.products[idx].title}» снова показан`
        : `Товар «${db.products[idx].title}» скрыт из каталога`
    );
    savePreviewDb(db);
    return db.products[idx];
  },

  async deleteProduct(id) {
    if (!IS_PREVIEW) {
      return realFetch(`/products/${id}`, { method: 'DELETE' });
    }
    const db = loadPreviewDb();
    const actor = requirePreviewRole(db, ['admin']);
    const idx = db.products.findIndex((p) => p.id === Number(id) && !p.deleted_at);
    if (idx === -1) throw makePreviewError(404, 'Товар не найден');
    db.products[idx] = {
      ...db.products[idx],
      deleted_at: new Date().toISOString(),
      deleted_by: actor.id,
    };
    appendPreviewLog(db, actor, 'delete', 'product', Number(id), `Товар «${db.products[idx].title}» перемещён в корзину`);
    savePreviewDb(db);
    return { deleted: true, id: Number(id) };
  },

  async restoreProduct(id) {
    if (!IS_PREVIEW) {
      return realFetch(`/products/${id}/restore`, { method: 'POST' });
    }
    const db = loadPreviewDb();
    const actor = requirePreviewRole(db, ['admin']);
    const idx = db.products.findIndex((p) => p.id === Number(id) && p.deleted_at);
    if (idx === -1) throw makePreviewError(404, 'Товар не найден в корзине');
    db.products[idx] = { ...db.products[idx], deleted_at: null, deleted_by: null };
    appendPreviewLog(db, actor, 'restore', 'product', Number(id), `Товар «${db.products[idx].title}» восстановлен из корзины`);
    savePreviewDb(db);
    return { restored: true, id: Number(id) };
  },

  async permanentDeleteProduct(id) {
    if (!IS_PREVIEW) {
      return realFetch(`/products/${id}/permanent`, { method: 'DELETE' });
    }
    const db = loadPreviewDb();
    const actor = requirePreviewRole(db, ['admin']);
    const idx = db.products.findIndex((p) => p.id === Number(id) && p.deleted_at);
    if (idx === -1) throw makePreviewError(404, 'Товар не найден в корзине');
    const title = db.products[idx].title;
    db.products.splice(idx, 1);
    appendPreviewLog(db, actor, 'permanent_delete', 'product', Number(id), `Товар «${title}» удалён навсегда`);
    savePreviewDb(db);
    return { deleted: true, permanent: true, id: Number(id) };
  },

  async login({ email, password }) {
    if (!IS_PREVIEW) {
      return realFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
    }
    const db = loadPreviewDb();
    const user = db.users.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase()
    );
    if (!user || user.password_plain !== password) {
      throw makePreviewError(401, 'Неверный email или пароль');
    }
    if (user.is_blocked) {
      throw makePreviewError(403, 'Аккаунт заблокирован администратором');
    }
    const roleObj = db.roles.find((r) => r.id === user.role_id);
    return {
      token: `preview.${user.id}`,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role_id: user.role_id,
        role: roleObj ? roleObj.name : user.role,
        is_blocked: Boolean(user.is_blocked),
        created_at: user.created_at,
      },
    };
  },

  async register({ username, email, password, privacy_consent }) {
    if (!IS_PREVIEW) {
      return realFetch('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ username, email, password, privacy_consent }),
      });
    }
    if (privacy_consent !== true) {
      throw makePreviewError(400, 'Необходимо согласие на хранение и обработку персональных данных');
    }
    const db = loadPreviewDb();
    const normalizedEmail = email.trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      throw makePreviewError(409, 'Пользователь с таким email уже существует');
    }
    const nextId = db.users.reduce((max, u) => Math.max(max, u.id), 0) + 1;
    const newUser = {
      id: nextId,
      role_id: 3,
      role: 'user',
      username: username.trim(),
      email: normalizedEmail,
      password_plain: password,
      is_blocked: false,
      privacy_consent: true,
      created_at: new Date().toISOString(),
    };
    db.users.push(newUser);
    savePreviewDb(db);
    return {
      token: `preview.${newUser.id}`,
      user: {
        id: newUser.id,
        username: newUser.username,
        email: newUser.email,
        role_id: 3,
        role: 'user',
        created_at: newUser.created_at,
      },
    };
  },

  async getMe() {
    if (!IS_PREVIEW) return realFetch('/auth/me');
    const db = loadPreviewDb();
    const user = decodePreviewUser(db);
    if (!user) throw makePreviewError(401, 'Сессия недействительна');
    return user;
  },

  async updateProfile({ username, email }) {
    if (!IS_PREVIEW) {
      return realFetch('/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({ username, email }),
      });
    }
    const db = loadPreviewDb();
    const current = requirePreviewRole(db, ['admin', 'manager', 'user']);
    const cleanName = String(username || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (cleanName.length < 3) throw makePreviewError(400, 'Никнейм должен содержать минимум 3 символа');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) throw makePreviewError(400, 'Введите корректный email');
    if (db.users.some((u) => u.email.toLowerCase() === cleanEmail && u.id !== current.id)) {
      throw makePreviewError(409, 'Этот email уже используется другим аккаунтом');
    }
    const idx = db.users.findIndex((u) => u.id === current.id);
    db.users[idx] = { ...db.users[idx], username: cleanName, email: cleanEmail };
    savePreviewDb(db);
    const roleObj = db.roles.find((r) => r.id === db.users[idx].role_id);
    return {
      token: `preview.${current.id}`,
      user: {
        id: db.users[idx].id,
        username: db.users[idx].username,
        email: db.users[idx].email,
        role_id: db.users[idx].role_id,
        role: roleObj ? roleObj.name : db.users[idx].role,
        is_blocked: Boolean(db.users[idx].is_blocked),
        created_at: db.users[idx].created_at,
      },
    };
  },

  async createOrder(items) {
    if (!IS_PREVIEW) {
      return realFetch('/orders', {
        method: 'POST',
        body: JSON.stringify({ items }),
      });
    }
    const db = loadPreviewDb();
    const user = requirePreviewRole(db, ['admin', 'manager', 'user']);
    if (!Array.isArray(items) || items.length === 0) {
      throw makePreviewError(400, 'Корзина пуста');
    }

    let total = 0;
    const keyUpdates = [];
    const orderItems = items.map((entry, idx) => {
      const product = db.products.find((p) => p.id === Number(entry.product_id));
      if (!product) throw makePreviewError(404, 'Товар не найден');
      const qty = Math.max(1, Number(entry.quantity) || 1);
      if (product.keys_left !== null && product.keys_left !== undefined) {
        if (product.keys_left <= 0) {
          throw makePreviewError(400, `Ключи для товара «${product.title}» закончились`);
        }
        if (qty > product.keys_left) {
          throw makePreviewError(400, `Для товара «${product.title}» доступно только ${product.keys_left} ключей`);
        }
        keyUpdates.push({ product, qty });
      }
      const price = Number(product.price);
      total += price * qty;
      return {
        id: Date.now() + idx,
        product_id: product.id,
        product_title: product.title,
        quantity: qty,
        price_at_purchase: price,
      };
    });

    keyUpdates.forEach(({ product, qty }) => {
      product.keys_left = Math.max(0, Number(product.keys_left) - qty);
    });

    const nextId = db.orders.reduce((max, o) => Math.max(max, o.id), 1000) + 1;
    const created = {
      id: nextId,
      user_id: user.id,
      username: user.username,
      email: user.email,
      total_price: total,
      status: 'new',
      created_at: new Date().toISOString(),
      items: orderItems,
    };
    db.orders.unshift(created);
    savePreviewDb(db);
    return created;
  },

  async getMyOrders() {
    if (!IS_PREVIEW) return realFetch('/orders/my');
    const db = loadPreviewDb();
    const user = requirePreviewRole(db, ['admin', 'manager', 'user']);
    return db.orders.filter((o) => o.user_id === user.id && !o.deleted_at);
  },

  async getAllOrders() {
    if (!IS_PREVIEW) return realFetch('/orders');
    const db = loadPreviewDb();
    requirePreviewRole(db, ['admin', 'manager']);
    return db.orders
      .filter((o) => !o.deleted_at)
      .map((o) => {
        const owner = db.users.find((u) => u.id === o.user_id);
        return {
          ...o,
          username: owner ? owner.username : o.username,
          email: owner ? owner.email : o.email,
        };
      });
  },

  async updateOrderStatus(orderId, status) {
    if (!IS_PREVIEW) {
      return realFetch(`/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
    }
    const db = loadPreviewDb();
    const actor = requirePreviewRole(db, ['admin', 'manager']);
    const allowed = ['new', 'processing', 'completed'];
    if (!allowed.includes(status)) {
      throw makePreviewError(400, 'Недопустимый статус заказа');
    }
    const idx = db.orders.findIndex((o) => o.id === Number(orderId) && !o.deleted_at);
    if (idx === -1) throw makePreviewError(404, 'Заказ не найден');
    const statusLabels = { new: 'Новый', processing: 'В обработке', completed: 'Завершён' };
    db.orders[idx] = { ...db.orders[idx], status };
    appendPreviewLog(
      db,
      actor,
      'status',
      'order',
      Number(orderId),
      `Статус заказа #${orderId} изменён на «${statusLabels[status] || status}»`
    );
    savePreviewDb(db);
    return db.orders[idx];
  },

  async deleteOrder(orderId) {
    if (!IS_PREVIEW) {
      return realFetch(`/orders/${orderId}`, { method: 'DELETE' });
    }
    const db = loadPreviewDb();
    const actor = requirePreviewRole(db, ['admin']);
    const idx = db.orders.findIndex((o) => o.id === Number(orderId) && !o.deleted_at);
    if (idx === -1) throw makePreviewError(404, 'Заказ не найден');
    db.orders[idx] = {
      ...db.orders[idx],
      deleted_at: new Date().toISOString(),
      deleted_by: actor.id,
    };
    appendPreviewLog(db, actor, 'delete', 'order', Number(orderId), `Заказ #${orderId} перемещён в корзину`);
    savePreviewDb(db);
    return { deleted: true, id: Number(orderId) };
  },

  async restoreOrder(orderId) {
    if (!IS_PREVIEW) {
      return realFetch(`/orders/${orderId}/restore`, { method: 'POST' });
    }
    const db = loadPreviewDb();
    const actor = requirePreviewRole(db, ['admin']);
    const idx = db.orders.findIndex((o) => o.id === Number(orderId) && o.deleted_at);
    if (idx === -1) throw makePreviewError(404, 'Заказ не найден в корзине');
    db.orders[idx] = { ...db.orders[idx], deleted_at: null, deleted_by: null };
    appendPreviewLog(db, actor, 'restore', 'order', Number(orderId), `Заказ #${orderId} восстановлен из корзины`);
    savePreviewDb(db);
    return { restored: true, id: Number(orderId) };
  },

  async permanentDeleteOrder(orderId) {
    if (!IS_PREVIEW) {
      return realFetch(`/orders/${orderId}/permanent`, { method: 'DELETE' });
    }
    const db = loadPreviewDb();
    const actor = requirePreviewRole(db, ['admin']);
    const idx = db.orders.findIndex((o) => o.id === Number(orderId) && o.deleted_at);
    if (idx === -1) throw makePreviewError(404, 'Заказ не найден в корзине');
    db.orders.splice(idx, 1);
    appendPreviewLog(db, actor, 'permanent_delete', 'order', Number(orderId), `Заказ #${orderId} удалён навсегда`);
    savePreviewDb(db);
    return { deleted: true, permanent: true, id: Number(orderId) };
  },

  async getUsers() {
    if (!IS_PREVIEW) return realFetch('/users');
    const db = loadPreviewDb();
    requirePreviewRole(db, ['admin']);
    return db.users
      .filter((u) => !u.deleted_at)
      .map((u) => {
        const roleObj = db.roles.find((r) => r.id === u.role_id);
        return {
          id: u.id,
          username: u.username,
          email: u.email,
          role_id: u.role_id,
          role: roleObj ? roleObj.name : u.role,
          is_blocked: Boolean(u.is_blocked),
          created_at: u.created_at,
        };
      });
  },

  async updateUserRole(userId, roleName) {
    if (!IS_PREVIEW) {
      return realFetch(`/users/${userId}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role: roleName }),
      });
    }
    const db = loadPreviewDb();
    const current = requirePreviewRole(db, ['admin']);
    if (current.id === Number(userId)) {
      throw makePreviewError(400, 'Нельзя изменить роль собственной учётной записи');
    }
    const roleObj = db.roles.find((r) => r.name === roleName);
    if (!roleObj) throw makePreviewError(400, 'Роль не найдена');
    const idx = db.users.findIndex((u) => u.id === Number(userId));
    if (idx === -1) throw makePreviewError(404, 'Пользователь не найден');
    db.users[idx] = {
      ...db.users[idx],
      role_id: roleObj.id,
      role: roleObj.name,
    };
    appendPreviewLog(db, current, 'role', 'user', Number(userId), `Роль пользователя ${db.users[idx].username} изменена на ${roleObj.name}`);
    savePreviewDb(db);
    return {
      id: db.users[idx].id,
      username: db.users[idx].username,
      email: db.users[idx].email,
      role_id: roleObj.id,
      role: roleObj.name,
      is_blocked: Boolean(db.users[idx].is_blocked),
      created_at: db.users[idx].created_at,
    };
  },

  async toggleUserBlock(userId, isBlocked) {
    if (!IS_PREVIEW) {
      return realFetch(`/users/${userId}/block`, {
        method: 'PATCH',
        body: JSON.stringify({ is_blocked: Boolean(isBlocked) }),
      });
    }
    const db = loadPreviewDb();
    const current = requirePreviewRole(db, ['admin']);
    if (current.id === Number(userId)) {
      throw makePreviewError(400, 'Нельзя заблокировать собственную учётную запись');
    }
    const idx = db.users.findIndex((u) => u.id === Number(userId));
    if (idx === -1) throw makePreviewError(404, 'Пользователь не найден');
    db.users[idx] = {
      ...db.users[idx],
      is_blocked: Boolean(isBlocked),
    };
    appendPreviewLog(
      db,
      current,
      isBlocked ? 'block' : 'unblock',
      'user',
      Number(userId),
      isBlocked
        ? `Пользователь ${db.users[idx].username} заблокирован`
        : `Пользователь ${db.users[idx].username} разблокирован`
    );
    savePreviewDb(db);
    const roleObj = db.roles.find((r) => r.id === db.users[idx].role_id);
    return {
      id: db.users[idx].id,
      username: db.users[idx].username,
      email: db.users[idx].email,
      role_id: db.users[idx].role_id,
      role: roleObj ? roleObj.name : db.users[idx].role,
      is_blocked: Boolean(db.users[idx].is_blocked),
      created_at: db.users[idx].created_at,
    };
  },

  async deleteUser(userId) {
    if (!IS_PREVIEW) {
      return realFetch(`/users/${userId}`, { method: 'DELETE' });
    }
    const db = loadPreviewDb();
    const current = requirePreviewRole(db, ['admin']);
    if (current.id === Number(userId)) {
      throw makePreviewError(400, 'Нельзя удалить собственную учётную запись');
    }
    const idx = db.users.findIndex((u) => u.id === Number(userId) && !u.deleted_at);
    if (idx === -1) throw makePreviewError(404, 'Пользователь не найден');
    db.users[idx] = {
      ...db.users[idx],
      deleted_at: new Date().toISOString(),
      deleted_by: current.id,
    };
    appendPreviewLog(db, current, 'delete', 'user', Number(userId), `Пользователь ${db.users[idx].username} перемещён в корзину`);
    savePreviewDb(db);
    return { deleted: true, id: Number(userId) };
  },

  async restoreUser(userId) {
    if (!IS_PREVIEW) {
      return realFetch(`/users/${userId}/restore`, { method: 'POST' });
    }
    const db = loadPreviewDb();
    const current = requirePreviewRole(db, ['admin']);
    const idx = db.users.findIndex((u) => u.id === Number(userId) && u.deleted_at);
    if (idx === -1) throw makePreviewError(404, 'Пользователь не найден в корзине');
    db.users[idx] = { ...db.users[idx], deleted_at: null, deleted_by: null };
    appendPreviewLog(db, current, 'restore', 'user', Number(userId), `Пользователь ${db.users[idx].username} восстановлен из корзины`);
    savePreviewDb(db);
    return { restored: true, id: Number(userId) };
  },

  async permanentDeleteUser(userId) {
    if (!IS_PREVIEW) {
      return realFetch(`/users/${userId}/permanent`, { method: 'DELETE' });
    }
    const db = loadPreviewDb();
    const current = requirePreviewRole(db, ['admin']);
    const idx = db.users.findIndex((u) => u.id === Number(userId) && u.deleted_at);
    if (idx === -1) throw makePreviewError(404, 'Пользователь не найден в корзине');
    const name = db.users[idx].username;
    db.users.splice(idx, 1);
    appendPreviewLog(db, current, 'permanent_delete', 'user', Number(userId), `Пользователь ${name} удалён навсегда`);
    savePreviewDb(db);
    return { deleted: true, permanent: true, id: Number(userId) };
  },

  async getAdminLogs(params = {}) {
    if (!IS_PREVIEW) {
      const qs = new URLSearchParams();
      if (params.entity_type && params.entity_type !== 'all') qs.set('entity_type', params.entity_type);
      if (params.q) qs.set('q', params.q);
      const query = qs.toString();
      return realFetch(`/admin-logs${query ? `?${query}` : ''}`);
    }
    const db = loadPreviewDb();
    requirePreviewRole(db, ['admin', 'manager']);
    let logs = Array.isArray(db.admin_logs) ? [...db.admin_logs] : [];
    if (params.entity_type && params.entity_type !== 'all') {
      logs = logs.filter((item) => item.entity_type === params.entity_type);
    }
    if (params.q && params.q.trim()) {
      const needle = params.q.trim().toLowerCase();
      logs = logs.filter(
        (item) =>
          (item.actor_name || '').toLowerCase().includes(needle) ||
          (item.action || '').toLowerCase().includes(needle) ||
          (item.details || '').toLowerCase().includes(needle)
      );
    }
    return logs;
  },

  async getTrash() {
    if (!IS_PREVIEW) {
      const [products, orders, users] = await Promise.all([
        realFetch('/products/trash'),
        realFetch('/orders/trash'),
        realFetch('/users/trash'),
      ]);
      return { products, orders, users };
    }
    const db = loadPreviewDb();
    requirePreviewRole(db, ['admin']);
    return {
      products: db.products.filter((p) => p.deleted_at),
      orders: db.orders.filter((o) => o.deleted_at),
      users: db.users
        .filter((u) => u.deleted_at)
        .map((u) => {
          const roleObj = db.roles.find((r) => r.id === u.role_id);
          return {
            id: u.id,
            username: u.username,
            email: u.email,
            role_id: u.role_id,
            role: roleObj ? roleObj.name : u.role,
            is_blocked: Boolean(u.is_blocked),
            created_at: u.created_at,
            deleted_at: u.deleted_at,
          };
        }),
    };
  },
};
