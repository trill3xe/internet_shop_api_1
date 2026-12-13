# Схема базы данных

```mermaid
erDiagram
    USER ||--o{ ORDER : creates
    USER ||--o{ REVIEW : writes
    PRODUCT ||--o{ ORDER_ITEM : contains
    PRODUCT ||--o{ REVIEW : receives
    ORDER ||--|{ ORDER_ITEM : includes

    USER {
        int id PK
        string email UK
        string name
        string password
        enum role
        datetime createdAt
    }

    PRODUCT {
        int id PK
        string title
        string description
        float price
        int stock
        string category
        string imageUrl
        string[] gallery
        datetime createdAt
        datetime updatedAt
    }

    REVIEW {
        int id PK
        int productId FK
        int userId FK
        int rating
        string comment
        datetime createdAt
    }

    ORDER {
        int id PK
        int userId FK
        enum status
        float total
        datetime createdAt
    }

    ORDER_ITEM {
        int id PK
        int orderId FK
        int productId FK
        int quantity
        float price
    }
```

Связи:

- Пользователь может создать несколько заказов и отзывов.
- Заказ содержит одну или несколько позиций.
- Товар может входить в разные заказы и иметь отзывы.
- Комбинация `productId + userId` уникальна для отзывов.
