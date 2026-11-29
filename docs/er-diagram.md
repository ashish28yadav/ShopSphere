# Database ER diagram

The schema is managed by Flyway under `backend/src/main/resources/db/migration`. The diagram shows the main tables and foreign-key relationships; audit and snapshot columns are summarized.

```mermaid
erDiagram
    USERS ||--o{ USER_ROLES : has
    ROLES ||--o{ USER_ROLES : assigned
    USERS ||--o| CARTS : owns
    CARTS ||--o{ CART_ITEMS : contains
    PRODUCTS ||--o{ CART_ITEMS : referenced
    USERS ||--o{ ADDRESSES : saves
    USERS ||--o{ ORDERS : places
    ADDRESSES ||--o{ ORDERS : selected_for
    CATEGORIES ||--o{ PRODUCTS : classifies
    CATEGORIES o|--o{ CATEGORIES : parent_of
    PRODUCTS ||--o{ PRODUCT_IMAGES : displays
    ORDERS ||--|{ ORDER_ITEMS : contains
    PRODUCTS ||--o{ ORDER_ITEMS : snapshot_source
    ORDERS ||--o| PAYMENTS : paid_by
    USERS ||--o{ REVIEWS : writes
    PRODUCTS ||--o{ REVIEWS : receives
    PRODUCTS ||--o{ INVENTORY_MOVEMENTS : tracks
    ORDERS o|--o{ INVENTORY_MOVEMENTS : associated_with
    USERS o|--o{ INVENTORY_MOVEMENTS : actor

    USERS {
        bigint id PK
        string email UK
        string password_hash
        string full_name
        boolean enabled
    }
    ROLES {
        bigint id PK
        string name UK
    }
    USER_ROLES {
        bigint user_id PK, FK
        bigint role_id PK, FK
    }
    CATEGORIES {
        bigint id PK
        string slug UK
        bigint parent_id FK
        boolean active
    }
    PRODUCTS {
        bigint id PK
        string sku UK
        bigint category_id FK
        decimal price
        integer stock_quantity
        boolean active
    }
    PRODUCT_IMAGES {
        bigint id PK
        bigint product_id FK
        string url
        integer display_order
    }
    CARTS {
        bigint id PK
        bigint user_id FK, UK
    }
    CART_ITEMS {
        bigint id PK
        bigint cart_id FK
        bigint product_id FK
        integer quantity
    }
    ADDRESSES {
        bigint id PK
        bigint user_id FK
        string postal_code
        boolean is_default
    }
    ORDERS {
        bigint id PK
        bigint user_id FK
        bigint address_id FK
        decimal total_amount
        string status
        boolean inventory_reservation_active
        string delivery_address_snapshot
    }
    ORDER_ITEMS {
        bigint id PK
        bigint order_id FK
        bigint product_id FK
        decimal unit_price
        integer quantity
    }
    PAYMENTS {
        bigint id PK
        bigint order_id FK, UK
        string method
        string status
        string provider_reference
    }
    REVIEWS {
        bigint id PK
        bigint user_id FK
        bigint product_id FK
        integer rating
        boolean verified_purchase
    }
    INVENTORY_MOVEMENTS {
        bigint id PK
        bigint product_id FK
        bigint order_id FK
        bigint actor_user_id FK
        integer quantity_delta
    }
    STRIPE_WEBHOOK_EVENTS {
        string event_id PK
        string event_type
        datetime received_at
    }
```

`orders` also stores an immutable delivery snapshot so later address changes do not rewrite order history. `stripe_webhook_events` is keyed by Stripe event ID to support idempotent processing and is not otherwise related by a foreign key.
