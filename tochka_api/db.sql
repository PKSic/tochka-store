CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    login VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(100) NOT NULL
);

CREATE TABLE IF NOT EXISTS products (
    id SERIAL PRIMARY KEY,
    name VARCHAR(150) UNIQUE NOT NULL,
    category VARCHAR(100) NOT NULL,
    price NUMERIC(10, 2) NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(id),
    product_id INT NOT NULL REFERENCES products(id),
    status VARCHAR(50) NOT NULL DEFAULT 'Новый'
);

INSERT INTO users (name, login, password) VALUES
('Никита', 'nikito', 'qwerty123'),
('Тоня', 'itoly4', '12345'),
('Иван', 'ivan_ivanov', 'pass123'),
('Мария', 'masha', 'masha2024'),
('Алексей', 'alex', 'alex777')
ON CONFLICT (login) DO NOTHING;

INSERT INTO products (name, category, price) VALUES
('AnarchyCore v2.4', 'Сборки', 1490.00),
('SkyBlock Zenith', 'Сборки', 1290.00),
('Vanilla+ Create SMP', 'Сборки', 990.00),
('VaultAuction Pro', 'Плагины', 590.00),
('ClanWars Engine', 'Плагины', 690.00),
('AntiDupe Shield', 'Плагины', 490.00),
('Eldorado Spawn', 'Карты', 790.00),
('Obsidian Citadel', 'Карты', 450.00),
('Etheria Lobby', 'Карты', 550.00),
('Obsidian UI Pack', 'Ресурспаки', 390.00)
ON CONFLICT (name) DO NOTHING;

INSERT INTO orders (user_id, product_id, status) VALUES
(1, 1, 'Завершён'),
(2, 4, 'В обработке'),
(3, 7, 'Новый');
