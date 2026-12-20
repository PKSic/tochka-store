import 'dotenv/config';
import { pool } from './db.js';
import { createApp } from './app.js';

if (!process.env.DATABASE_URL) {
  console.error('Ошибка: не задана переменная окружения DATABASE_URL');
  process.exit(1);
}
if (!process.env.JWT_SECRET) {
  console.error('Ошибка: не задана переменная окружения JWT_SECRET');
  process.exit(1);
}

const port = Number(process.env.PORT) || 4000;
const app = createApp(pool);

app.listen(port, () => {
  console.log(`Сервер Точка запущен: http://localhost:${port}`);
});
