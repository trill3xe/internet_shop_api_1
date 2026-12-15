# Развертывание

## Render

1. Подключить GitHub-репозиторий к Render.
2. Создать Blueprint из `render.yaml`.
3. Указать `CORS_ORIGIN` для frontend-доменов.
4. Дождаться создания PostgreSQL и Web Service.
5. Проверить build-команды и переменные окружения.
6. Выполнить smoke-тест:

```powershell
$env:BASE_URL="https://<render-service>.onrender.com"
npm run smoke
```

Render использует `npm run db:deploy` перед запуском приложения.

## Ubuntu VPS

### Подготовка

```bash
sudo apt update
sudo apt install -y curl nginx postgresql
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
```

### Установка проекта

```bash
sudo mkdir -p /var/www/internet_shop_api_Dimash
sudo chown -R www-data:www-data /var/www/internet_shop_api_Dimash
sudo -u www-data git clone <REPOSITORY_URL> /var/www/internet_shop_api_Dimash
cd /var/www/internet_shop_api_Dimash
sudo -u www-data npm ci
sudo -u www-data cp .env.example .env
sudo -u www-data npm run db:generate
sudo -u www-data npm run db:deploy
sudo -u www-data npm run db:seed
```

Заполнить `.env` реальными `DATABASE_URL`, `JWT_SECRET` и `CORS_ORIGIN`.

### systemd

```bash
sudo cp deploy/internet-shop-api.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable internet-shop-api
sudo systemctl start internet-shop-api
sudo systemctl status internet-shop-api
sudo journalctl -u internet-shop-api -f
```

### Nginx

```bash
sudo cp deploy/nginx.conf /etc/nginx/sites-available/internet-shop-api
sudo ln -s /etc/nginx/sites-available/internet-shop-api /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

Заменить `api.example.kz` на реальный домен. Для HTTPS установить Certbot:

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d api.example.kz
```

### Проверка

```powershell
$env:BASE_URL="https://api.example.kz"
npm run smoke
```
