INSERT INTO roles (name, description) VALUES
  ('admin', 'Полный доступ к магазину, заказам и ролям'),
  ('manager', 'Управление товарами и статусами заказов'),
  ('user', 'Покупатель: каталог, корзина и заказы')
ON CONFLICT (name) DO NOTHING;

INSERT INTO users (role_id, username, email, password_hash, is_blocked) VALUES
  ((SELECT id FROM roles WHERE name = 'admin'), 'TochkaAdmin', 'admin@tochka.local', '$2a$10$.9tRISpo9D0aW8NgnmJN7.0d36B2TAMt43ZvBZzkmajX2L/mMyBNu', FALSE),
  ((SELECT id FROM roles WHERE name = 'manager'), 'StoreManager', 'manager@tochka.local', '$2a$10$nLP/z9AOMcSosLgPd2UNDusUAwDQLLdlFguOnuTxaNEq3r62MMmWG', FALSE),
  ((SELECT id FROM roles WHERE name = 'user'), 'AlexMiner', 'player@tochka.local', '$2a$10$WrBZH0l2djvjdbSn4ljVkOfa3ylrFtZz8qZKQ0iM7lx56zDI972Ha', FALSE),
  ((SELECT id FROM roles WHERE name = 'user'), 'Дмитрий К.', 'dmitry.k@tochka.local', '$2a$10$WrBZH0l2djvjdbSn4ljVkOfa3ylrFtZz8qZKQ0iM7lx56zDI972Ha', FALSE),
  ((SELECT id FROM roles WHERE name = 'user'), 'Артём В.', 'artem.v@tochka.local', '$2a$10$WrBZH0l2djvjdbSn4ljVkOfa3ylrFtZz8qZKQ0iM7lx56zDI972Ha', FALSE),
  ((SELECT id FROM roles WHERE name = 'user'), 'Максим С.', 'maxim.s@tochka.local', '$2a$10$WrBZH0l2djvjdbSn4ljVkOfa3ylrFtZz8qZKQ0iM7lx56zDI972Ha', FALSE),
  ((SELECT id FROM roles WHERE name = 'user'), 'Никита Громов', 'nikita.g@tochka.local', '$2a$10$WrBZH0l2djvjdbSn4ljVkOfa3ylrFtZz8qZKQ0iM7lx56zDI972Ha', FALSE),
  ((SELECT id FROM roles WHERE name = 'user'), 'Даниил Орлов', 'daniil.o@tochka.local', '$2a$10$WrBZH0l2djvjdbSn4ljVkOfa3ylrFtZz8qZKQ0iM7lx56zDI972Ha', FALSE)
ON CONFLICT (email) DO NOTHING;

INSERT INTO categories (name, slug) VALUES
  ('Сборки', 'builds'),
  ('Плагины', 'plugins'),
  ('Карты', 'maps'),
  ('Ресурспаки', 'resourcepacks'),
  ('Моды', 'mods')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO products (category_id, title, short_desc, full_desc, price, mc_versions, server_core, image_url, is_active) VALUES
  ((SELECT id FROM categories WHERE slug = 'builds'), 'AnarchyCore v2.4 — Готовая сборка анархии', 'Оптимизированная PvP-сборка с кастомными ивентами, донат-кейсами и защитой от лагов.', 'Полноценная серверная сборка для режима Anarchy под высокие нагрузки (до 300+ игроков на ноду). Включает настроенные приваты на блоках, кастомные аирдропы, балансную экономику, меню аукциона и античит-пресет.', 1490.00, '1.20.4', 'Paper', '/images/anarchy-core.png', TRUE),
  ((SELECT id FROM categories WHERE slug = 'builds'), 'SkyBlock Zenith — Острова и квесты', 'Продуманный SkyBlock с 40+ квестами, улучшением генераторов и системой кооперативов.', 'Сбалансированная сборка SkyBlock для Paper 1.21. Содержит 6 стартовых схем островов, прогрессивные генераторы руды, меню заданий с наградами и магазин ресурсов.', 1290.00, '1.21', 'Paper', '/images/skyblock-zenith.png', TRUE),
  ((SELECT id FROM categories WHERE slug = 'builds'), 'Vanilla+ Create SMP — Инженерное выживание', 'Сборка под приватный сервер друзей с Create, оптимизацией чанков и голосовым чатом.', 'Готовый модпак и серверная конфигурация на базе Fabric 1.20.4. Собраны ключевые технические моды вокруг Create, настроены права доступа и бэкапы мира.', 990.00, '1.20.4', 'Fabric', '/images/vanilla-create-smp.png', TRUE),
  ((SELECT id FROM categories WHERE slug = 'plugins'), 'VaultAuction Pro — Аукцион и история сделок', 'Быстрый GUI-аукцион с фильтрами, поиском, комиссией и хранением логов в PostgreSQL.', 'Лёгкий и производительный плагин торговой площадки. Поддерживает асинхронные запросы к БД, защиту от дюпа при лагах и настраиваемые категории.', 590.00, '1.20.4', 'Paper', '/images/vault-auction-pro.png', TRUE),
  ((SELECT id FROM categories WHERE slug = 'plugins'), 'ClanWars Engine — Кланы, базы и захваты', 'Система кланов с уровнями, казной, клан-варами по расписанию и плейсхолдерами.', 'Полноценный клановый движок для серверов выживания и гриферских режимов. Включает систему рангов внутри клана, общий сундук и рейтинг сезонов.', 690.00, '1.16.5', 'Spigot', '/images/clanwars-engine.png', TRUE),
  ((SELECT id FROM categories WHERE slug = 'plugins'), 'AntiDupe Shield — Защита инвентарей и пакетов', 'Предотвращение известных эксплойтов с воронками, книгами, порталами и шалкерами.', 'Модуль серверной безопасности для Paper 1.21. Отслеживает аномальные пакеты и блокирует гонки состояний при одновременном открытии контейнеров.', 490.00, '1.21', 'Paper', '/images/antidupe-shield.png', TRUE),
  ((SELECT id FROM categories WHERE slug = 'maps'), 'Eldorado Spawn 400×400 — Главный спавн', 'Детализированная средневековая площадь с местами под NPC, кейсы, топы и портал.', 'Авторская карта спавна размером 400×400 блоков в формате .schem и готового мира. Спроектирована с удобной навигацией для новичков.', 790.00, '1.20.4', 'Paper', '/images/eldorado-spawn.png', TRUE),
  ((SELECT id FROM categories WHERE slug = 'maps'), 'Obsidian Citadel — PvP-арена 200×200', 'Многоуровневая арена в обсидиановой тематике с обзорными балконами и точками лута.', 'Боевая арена для турниров, ивентов и режима FFA с симметричными точками старта команд.', 450.00, '1.16.5', 'Spigot', '/images/obsidian-citadel.png', TRUE),
  ((SELECT id FROM categories WHERE slug = 'maps'), 'Etheria Lobby — Парящий архипелаг', 'Лобби авторизации и выбора режимов с паркуром, порталами и местами под голограммы.', 'Лёгкая и атмосферная карта хаба для BungeeCord/Velocity с паркур-трассой и 5 островами под порталы.', 550.00, '1.21', 'Paper', '/images/etheria-lobby.png', TRUE),
  ((SELECT id FROM categories WHERE slug = 'resourcepacks'), 'Obsidian UI Pack — Тёмный интерфейс и меню', 'Кастомные текстуры инвентарей, сундуков, иконок и шрифта для серверного меню.', 'Полный набор UI-текстур для создания премиального интерфейса на сервере без модов.', 390.00, '1.21', 'Paper', '/images/obsidian-ui-pack.png', TRUE),
  ((SELECT id FROM categories WHERE slug = 'resourcepacks'), 'Mythic Weapons 3D — 35 моделей оружия', 'Детализированные 3D-модели мечей, молотов, посохов и щитов через CustomModelData.', 'Коллекция из 35 уникальных 3D-моделей с готовыми JSON-конфигами и таблицей CustomModelData.', 640.00, '1.20.4', 'Fabric', '/images/mythic-weapons-3d.png', TRUE),
  ((SELECT id FROM categories WHERE slug = 'resourcepacks'), 'Classic Optimized 32x — Чёткие текстуры', 'Обновлённый ванильный стиль 32×32 с улучшенной читаемостью руд и высокой частотой кадров.', 'Лёгкий ресурспак, сохраняющий узнаваемую эстетику Minecraft и добавляющий детализацию 32×32.', 290.00, '1.16.5', 'Spigot', '/images/classic-optimized-32x.png', TRUE);

DO $$
DECLARE
  new_order_id INTEGER;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM orders) THEN
    INSERT INTO orders (user_id, total_price, status, created_at)
    VALUES ((SELECT id FROM users WHERE email = 'player@tochka.local'), 2080.00, 'completed', '2026-12-01 14:20:00')
    RETURNING id INTO new_order_id;
    INSERT INTO order_items (order_id, product_id, quantity, price_at_purchase) VALUES
      (new_order_id, (SELECT id FROM products WHERE title LIKE 'AnarchyCore%' LIMIT 1), 1, 1490.00),
      (new_order_id, (SELECT id FROM products WHERE title LIKE 'VaultAuction%' LIMIT 1), 1, 590.00);

    INSERT INTO orders (user_id, total_price, status, created_at)
    VALUES ((SELECT id FROM users WHERE email = 'admin@tochka.local'), 2080.00, 'completed', '2026-12-14 11:30:00')
    RETURNING id INTO new_order_id;
    INSERT INTO order_items (order_id, product_id, quantity, price_at_purchase) VALUES
      (new_order_id, (SELECT id FROM products WHERE title LIKE 'AnarchyCore%' LIMIT 1), 1, 1490.00),
      (new_order_id, (SELECT id FROM products WHERE title LIKE 'VaultAuction%' LIMIT 1), 1, 590.00);

    INSERT INTO orders (user_id, total_price, status, created_at)
    VALUES ((SELECT id FROM users WHERE email = 'dmitry.k@tochka.local'), 1490.00, 'completed', '2026-12-08 15:10:00')
    RETURNING id INTO new_order_id;
    INSERT INTO order_items (order_id, product_id, quantity, price_at_purchase) VALUES
      (new_order_id, (SELECT id FROM products WHERE title LIKE 'AnarchyCore%' LIMIT 1), 1, 1490.00);

    INSERT INTO orders (user_id, total_price, status, created_at)
    VALUES ((SELECT id FROM users WHERE email = 'artem.v@tochka.local'), 1380.00, 'processing', '2026-12-11 10:40:00')
    RETURNING id INTO new_order_id;
    INSERT INTO order_items (order_id, product_id, quantity, price_at_purchase) VALUES
      (new_order_id, (SELECT id FROM products WHERE title LIKE 'VaultAuction%' LIMIT 1), 1, 590.00),
      (new_order_id, (SELECT id FROM products WHERE title LIKE 'Eldorado%' LIMIT 1), 1, 790.00);

    INSERT INTO orders (user_id, total_price, status, created_at)
    VALUES ((SELECT id FROM users WHERE email = 'maxim.s@tochka.local'), 990.00, 'new', '2026-12-14 19:25:00')
    RETURNING id INTO new_order_id;
    INSERT INTO order_items (order_id, product_id, quantity, price_at_purchase) VALUES
      (new_order_id, (SELECT id FROM products WHERE title LIKE 'Vanilla+%' LIMIT 1), 1, 990.00);
  END IF;
END $$;
