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
- `GET /api/v1/payments/orders/{orderId}`, `POST /api/v1/payments/orders/{orderId}/intent`
- `POST /api/v1/payments/webhooks/stripe`, `POST /api/v1/orders/{id}/cancel`
- `GET /api/v1/admin/dashboard` (ADMIN)
- `GET|POST /api/v1/admin/products`, `GET|PUT|DELETE /api/v1/admin/products/{id}`, `POST /api/v1/admin/products/images` (ADMIN)
- `GET|POST /api/v1/admin/categories`, `PUT|DELETE /api/v1/admin/categories/{id}` (ADMIN)
- `GET /api/v1/admin/inventory`, `GET /api/v1/admin/inventory/low-stock`, `PATCH /api/v1/admin/inventory/products/{id}` (ADMIN)
- `GET /api/v1/admin/orders`, `PATCH /api/v1/admin/orders/{id}/status` (ADMIN)
- `GET /api/v1/admin/customers` (ADMIN)
- `GET|POST /api/v1/products/{productId}/reviews`

## Local setup

1. From the `backend` directory, copy `.env.example` to `.env` and replace `JWT_SECRET` with a randomly generated secret of at least 32 bytes. The example deliberately contains an invalid short secret so the application fails safely if it is used unchanged.
2. Start PostgreSQL with `docker compose up -d`. Flyway creates the schema and loads a small catalog seed.
3. Run `mvn spring-boot:run` from the same directory. Spring Boot imports the local `.env` file; operating-system environment variables override its values.
4. Open Swagger UI at `http://localhost:8080/swagger-ui.html`.
5. To provision the first administrator, set `ADMIN_BOOTSTRAP_EMAIL` and a unique `ADMIN_BOOTSTRAP_PASSWORD` (at least 12 characters) in the backend environment, then start the API. The bootstrap creates an admin only when the email is unused; it never promotes a customer account. Clear these variables after initial provisioning.

## Stripe test payments and inventory

- Replace the Stripe placeholders in `backend/.env` with Stripe **test-mode** `sk_test_`, `pk_test_`, and endpoint `whsec_` values from the Stripe dashboard, keep `STRIPE_CURRENCY=inr`, then restart the API. The secret and signing keys stay in the backend environment; the API returns only the publishable key and a per-order client secret.
- `POST /api/v1/orders` calculates prices on the server, locks products in ID order, reduces available stock, and creates a 30-minute inventory reservation for card and wallet orders. Cash-on-delivery orders commit the stock immediately.
- `POST /api/v1/payments/orders/{orderId}/intent` creates one Stripe PaymentIntent using the persisted order total and a stable Stripe idempotency key. A frontend confirmation is not proof of payment.
- `POST /api/v1/payments/webhooks/stripe` verifies the raw request body against `Stripe-Signature`, records unique event IDs, checks intent/order/amount/currency metadata, then atomically marks successful orders confirmed or failed payments retryable.
- Failed payment attempts retain the reservation so the same PaymentIntent can be retried. Cancellation, Stripe intent cancellation, or reservation expiry releases stock exactly once. A scheduled job attempts to cancel expired intents before restoring inventory.
- `POST /api/v1/orders/{id}/cancel` only cancels unpaid pending orders. Paid orders require a separately implemented refund workflow and cannot release inventory through this endpoint.
- `GET /api/v1/admin/inventory/low-stock` and `PATCH /api/v1/admin/inventory/products/{id}` are restricted to `ADMIN`; stock changes use row locks and are written to `inventory_movements`.
- Every `/api/v1/admin/**` controller requires the `ADMIN` role. Product image uploads are limited to JPEG/PNG files, 5 MB each, and are served from the configured product-image directory.
- Flyway V4 adds reservation tracking, webhook idempotency, and an inventory movement audit table. Product row locks and database transactions protect checkout and stock adjustments from overselling.
- Flyway V5 stores an immutable delivery-address snapshot on each order. Order history uses this snapshot, and addresses referenced by orders cannot be deleted.

Set `INVENTORY_RESERVATION_MINUTES` and `LOW_STOCK_THRESHOLD` to tune local test behavior. Do not use this test integration for live charges. Product tax remains zero until tax rules are configured; production checkout must calculate jurisdiction-specific tax on the server.
