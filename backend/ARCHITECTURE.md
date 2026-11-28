# ShopSphere API

The backend is a Java 21 / Spring Boot 3 REST application, kept separate from the Vite frontend.

## Layers

Each feature owns its API and business logic:

- `controller`: HTTP routes, request DTO validation, and response DTOs
- `service`: transaction boundaries and business rules
- `repository`: Spring Data persistence
- `model`: JPA entities for the feature
- `dto`: immutable request and response records

Shared concerns live in `common` (auditing, errors, pagination and security). Controllers never serialize entities directly. Checkout reads product prices and stock from PostgreSQL; browser-supplied totals are not accepted.

## Features

`auth`, `user`, `catalog`, `cart`, `address`, `order`, `payment`, and `review`.
PostgreSQL schema changes are managed with Flyway. Hibernate validates the migrated schema and does not create or mutate tables automatically.

## API routes

- `POST /api/v1/auth/register`, `POST /api/v1/auth/login`
- `GET /api/v1/users/me`
- `GET /api/v1/products`, `GET /api/v1/products/{id}`, `GET /api/v1/categories`
- `GET /api/v1/cart`, `POST /api/v1/cart/items`, `PUT|DELETE /api/v1/cart/items/{productId}`, `DELETE /api/v1/cart`
- `GET|POST /api/v1/addresses`, `PUT|DELETE /api/v1/addresses/{id}`
- `POST /api/v1/orders`, `GET /api/v1/orders`, `GET /api/v1/orders/{id}`
- `GET /api/v1/payments/orders/{orderId}`
- `GET|POST /api/v1/products/{productId}/reviews`

## Local setup

1. Copy `.env.example` to `.env` and set a random `JWT_SECRET` of at least 32 bytes.
2. Start PostgreSQL with `docker compose up -d` from this directory. Flyway creates the schema and loads a small catalog seed.
3. Export the environment values in `.env`, then run `mvn spring-boot:run`.
4. Open Swagger UI at `http://localhost:8080/swagger-ui.html`.

The provided `CARD`, `DIGITAL_WALLET`, and `CASH_ON_DELIVERY` payment methods are mock intents only. A real payment provider and server-side provider verification are required before accepting live payments. Product tax is currently zero because no tax rules are configured; production checkout must calculate jurisdiction-specific tax on the server.
