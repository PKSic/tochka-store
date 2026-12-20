# Точка. — Учебная практика УП.02 по ПМ.02 (09.02.09 Веб-разработка)

Полнофункциональный интернет-магазин цифровых товаров для Minecraft (сборки, плагины, карты, ресурспаки): адаптивный интерфейс (390 / 1024 / 1440 px) с GSAP-анимациями и 3D-каруселью, корзина, демо-оформление заказов (СБП QR, Банковская карта, Долями), система отзывов через раздел «Мои заказы», авторизация по JWT и панель управления с ролями (`admin`, `manager`, `user`) и блокировкой пользователей.

- **Макеты, UI Kit, КТ 1–8 и интерактивный прототип в Figma:** https://www.figma.com/design/FWXOTm8ZSmmDowvDgwmMob/Untitled
- **Отчёт по учебной практике:** `Ананьев_ВЕБ-32к_Отчет_УП.02_Точка.docx`

## 1. Состав полного комплекта практики

```text
├── client/                 # Frontend: React 19 (Vite 6) + Tailwind CSS 4 + GSAP 3
│   ├── dist/               # Готовая собранная production-версия клиентской части
│   ├── public/images/      # Локальные цветные и ЧБ (-bw.png) обложки + QR СБП + фон
│   ├── src/                # Исходный код страниц, компонентов, контекстов и API-слоя
│   ├── .env.development    # Автономный режим (VITE_PREVIEW_MODE=true, работает без БД)
│   ├── .env.example        # Пример настроек для подключения к серверу
│   └── package.json
├── server/                 # Основной Backend: Node.js + Express + PostgreSQL + JWT + bcryptjs
│   ├── src/                # Маршруты auth, categories, products, orders, users + middleware
│   ├── .env.example
│   └── package.json
├── db/
│   ├── init.sql            # Нормализованная схема PostgreSQL (6 таблиц)
│   └── seed.sql            # Начальные роли, 8 пользователей, категории, товары и заказы
├── tochka_api/             # Учебный модуль FastAPI + PostgreSQL (GET/POST, psycopg2)
│   ├── main.py
│   ├── db.sql
│   ├── requirements.txt
│   └── .env.example
├── Ананьев_ВЕБ-32к_Отчет_УП.02_Точка.docx
└── README.md
```

## 2. Настройка PostgreSQL

Создайте базу данных и выполните SQL-скрипты:

```powershell
createdb -U postgres tochka_db
psql -U postgres -d tochka_db -f db/init.sql
psql -U postgres -d tochka_db -f db/seed.sql
```

## 3. Настройка `.env` и запуск

### Backend (`server/`)

```powershell
cd server
copy .env.example .env
# Отредактируйте DATABASE_URL и JWT_SECRET в server/.env
npm install
npm start
```

Сервер запустится на `http://localhost:4000` (проверка: `GET /api/health`).

### Frontend (`client/`)

По умолчанию в `client/.env.development` включён автономный демонстрационный режим (`VITE_PREVIEW_MODE=true`), поэтому сайт сразу работает без запущенного PostgreSQL:

```powershell
cd client
npm install
npm run dev
```

Для работы с реальным Express-сервером установите `VITE_PREVIEW_MODE=false` в `client/.env`:

```powershell
cd client
copy .env.example .env
npm install
npm run dev
```

Приложение откроется на `http://localhost:5173`. Запросы `/api/*` автоматически проксируются на `http://localhost:4000`.

### Учебный модуль FastAPI + PostgreSQL (`tochka_api/`)

```powershell
createdb -U postgres tochka
psql -U postgres -d tochka -f tochka_api/db.sql
cd tochka_api
pip install -r requirements.txt
uvicorn main:app --reload
```

API и документация Swagger откроются на `http://127.0.0.1:8000/docs`.

## 4. Резервное копирование и восстановление БД

Создание резервной копии:

```powershell
pg_dump -U postgres -d tochka_db -F c -f tochka_backup.dump
```

Восстановление из резервной копии:

```powershell
createdb -U postgres tochka_db_restored
pg_restore -U postgres -d tochka_db_restored tochka_backup.dump
```

Или через SQL-дамп и `psql`:

```powershell
pg_dump -U postgres -d tochka_db > tochka_backup.sql
psql -U postgres -d tochka_db < tochka_backup.sql
```

## 5. Тестовые аккаунты

| Роль | Email | Пароль | Права |
| :--- | :--- | :--- | :--- |
| `admin` | `admin@tochka.local` | `admin123` | Полный доступ, удаление товаров, управление ролями |
| `manager` | `manager@tochka.local` | `manager123` | Добавление/редактирование товаров, смена статусов заказов |
| `user` | `player@tochka.local` | `player123` | Каталог, оформление заказов, просмотр своих заказов |
