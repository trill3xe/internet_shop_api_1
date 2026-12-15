# Internet Shop API

Учебный проект - REST API интернет магазина по продаже пк комплектующих с клиентским приложением на HTML/CSS/JavaScript.
Проект использует Node.js, Express, PostgreSQL, Prisma, JWT/HttpOnly cookie,
Jest и Supertest.

## Возможности

- Каталог товаров с поиском, категориями и ценовым диапазоном.
- Карточка товара, галерея и отзывы.
- Регистрация, вход, выход и профиль пользователя.
- Корзина и оформление заказа.
- История заказов.
- Административное управление товарами.
- Загрузка до 10 изображений товара.
- Избранные товары в `localStorage`.
- Проверка состояния API и базы данных.

## Стек

- Node.js 22 LTS
- Express.js
- PostgreSQL
- Prisma ORM
- JWT в `HttpOnly` cookie
- Argon2 для хеширования паролей
- Jest и Supertest
- GitHub Actions
- Render, systemd и Nginx

## Быстрый запуск

```powershell
npm ci
Copy-Item .env.example .env
npm run db:generate
npm run db:migrate
npm run db:seed
npm start
```

Откройте `http://localhost:3000`.

Для нового проекта миграция создается командой `npm run db:migrate`.
Для применения уже существующих миграций используйте `npm run db:deploy`.

## Переменные окружения

| Переменная | Назначение |
|---|---|
| `PORT` | Порт сервера |
| `DATABASE_URL` | Строка подключения PostgreSQL |
| `JWT_SECRET` | Секрет подписи JWT |
| `JWT_EXPIRES_IN` | Срок жизни JWT |
| `NODE_ENV` | `development`, `test` или `production` |
| `CORS_ORIGIN` | Разрешенный frontend-origin |

Секреты хранятся только в `.env` или переменных окружения платформы.

## Команды

```powershell
npm start
npm test
npm run smoke
npm run db:generate
npm run db:migrate
npm run db:deploy
npm run db:seed
npx prisma validate
npx prisma migrate status
npx prisma studio
```

Для smoke-теста другого сервера:

```powershell
$env:BASE_URL="https://api.example.kz"
npm run smoke
```

## Маршруты API

| Метод | Маршрут | Доступ | Назначение |
|---|---|---|---|
| GET | `/api/health` | Публичный | Проверка API и базы |
| POST | `/api/auth/register` | Публичный | Регистрация |
| POST | `/api/auth/login` | Публичный | Вход |
| POST | `/api/auth/logout` | Публичный | Выход |
| GET | `/api/auth/me` | Авторизованный | Текущий пользователь |
| GET | `/api/products` | Публичный | Список товаров |
| GET | `/api/products/:id` | Публичный | Карточка товара |
| POST | `/api/products` | ADMIN | Создание товара |
| PUT | `/api/products/:id` | ADMIN | Редактирование товара |
| DELETE | `/api/products/:id` | ADMIN | Удаление товара |
| GET | `/api/products/:id/reviews` | Публичный | Отзывы товара |
| POST | `/api/products/:id/reviews` | Авторизованный | Создание отзыва |
| POST | `/api/orders` | Авторизованный | Оформление заказа |
| GET | `/api/orders/my` | Авторизованный | Заказы пользователя |

Параметры `GET /api/products`: `search`, `category`, `minPrice`, `maxPrice`.

## Тестирование

- Unit-тесты сервисов: Jest.
- Integration-тесты маршрутов: Supertest.
- Для тестов используется отдельная PostgreSQL-база.
- Integration-тесты очищают тестовую базу, поэтому их нельзя запускать на production-базе.

GitHub Actions запускается при `push` и `pull_request`, устанавливает зависимости,
генерирует Prisma Client, применяет миграции и запускает тесты.

## Развертывание

- Публичный Render-сервис: https://internet-shop-api-lzwh.onrender.com
- Проверка состояния: https://internet-shop-api-lzwh.onrender.com/api/health
- Render: [render.yaml](./render.yaml).
- Ubuntu/systemd: [deploy/internet-shop-api.service](./deploy/internet-shop-api.service).
- Nginx: [deploy/nginx.conf](./deploy/nginx.conf).
- Подробная инструкция: [docs/deployment.md](./docs/deployment.md).
- Контрольный список: [docs/deployment-checklist.md](./docs/deployment-checklist.md).

## Документация

- [Схема базы данных](./docs/database-schema.md).
- [Схема развертывания](./docs/deployment-schema.md).
- [Отчет по практике](./docs/practice-report.md).

## Публикация на GitHub

Проект опубликован в репозитории:
https://github.com/trill3xe/internet_shop_api_Dimash

Для обновления репозитория:

```powershell
git add .
git commit -m "Update project"
git push origin main
```

После push GitHub Actions автоматически запустит CI.

## Публикация приложения

Для Render:

1. Blueprint создан из `render.yaml`.
2. PostgreSQL и Web Service опубликованы.
3. Миграции и seed применяются при сборке.
4. Проверка состояния:

```text
https://internet-shop-api-lzwh.onrender.com/api/health
```

Ожидаемый ответ:

```json
{"status":"ok","database":"connected"}
```

Для VPS:

1. Установить Node.js 22, PostgreSQL и Nginx.
2. Скопировать проект в `/var/www/internet_shop_api_Dimash`.
3. Создать `.env`.
4. Установить unit-файл systemd.
5. Настроить Nginx.
6. Выполнить smoke-тест.

Адрес VPS ещё не опубликован, поэтому в README он не указан.
