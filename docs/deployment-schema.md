# Схема развертывания

## Render

```mermaid
flowchart LR
    User[Пользователь] --> Render[Render Web Service]
    Render --> PostgreSQL[(Render PostgreSQL)]
    Render --> Static[HTML, CSS, JS и uploads]
```

Render выполняет `npm ci`, генерацию Prisma Client и применение миграций
перед запуском приложения.

## Ubuntu VPS

```mermaid
flowchart LR
    User[Пользователь] --> Nginx[Nginx :80/:443]
    Nginx --> Node[Node.js :3000]
    Node --> PostgreSQL[(PostgreSQL)]
    Node --> Files[uploads]
    Systemd[systemd] --> Node
```

Nginx принимает внешние запросы и проксирует их на Express.
systemd отвечает за запуск, перезапуск и журнал процесса.
