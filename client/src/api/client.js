import {
  PREVIEW_CATEGORIES,
  PREVIEW_ORDERS,
  PREVIEW_PRODUCTS,
  PREVIEW_ROLES,
  PREVIEW_USERS,
} from '../data/previewCatalog';

const API_URL = import.meta.env.VITE_API_URL || '/api';
const IS_PREVIEW = import.meta.env.VITE_PREVIEW_MODE === 'true';

const STORE_KEY = 'tochka_preview_db_v5';
const TOKEN_KEY = 'tochka_token';

function loadPreviewDb() {
  try {
    const raw = sessionStorage.getItem(STORE_KEY) || localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      sessionStorage.setItem(STORE_KEY, raw);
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
    let list = db.products.filter((p) => (params.includeInactive ? true : p.is_active));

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
    const product = db.products.find((p) => p.id === Number(id));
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
    requirePreviewRole(db, ['admin', 'manager']);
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
    requirePreviewRole(db, ['admin', 'manager']);
    const idx = db.products.findIndex((p) => p.id === Number(id));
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
    savePreviewDb(db);
    return updated;
  },

  async deleteProduct(id) {
    if (!IS_PREVIEW) {
      return realFetch(`/products/${id}`, { method: 'DELETE' });
    }
    const db = loadPreviewDb();
    requirePreviewRole(db, ['admin']);
    const idx = db.products.findIndex((p) => p.id === Number(id));
    if (idx === -1) throw makePreviewError(404, 'Товар не найден');
    db.products.splice(idx, 1);
    savePreviewDb(db);
    return { deleted: true, id: Number(id) };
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

  async register({ username, email, password }) {
    if (!IS_PREVIEW) {
      return realFetch('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ username, email, password }),
      });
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
    return db.orders.filter((o) => o.user_id === user.id);
  },

  async getAllOrders() {
    if (!IS_PREVIEW) return realFetch('/orders');
    const db = loadPreviewDb();
    requirePreviewRole(db, ['admin', 'manager']);
    return db.orders.map((o) => {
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
    requirePreviewRole(db, ['admin', 'manager']);
    const allowed = ['new', 'processing', 'completed'];
    if (!allowed.includes(status)) {
      throw makePreviewError(400, 'Недопустимый статус заказа');
    }
    const idx = db.orders.findIndex((o) => o.id === Number(orderId));
    if (idx === -1) throw makePreviewError(404, 'Заказ не найден');
    db.orders[idx] = { ...db.orders[idx], status };
    savePreviewDb(db);
    return db.orders[idx];
  },

  async getUsers() {
    if (!IS_PREVIEW) return realFetch('/users');
    const db = loadPreviewDb();
    requirePreviewRole(db, ['admin']);
    return db.users.map((u) => {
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
};
