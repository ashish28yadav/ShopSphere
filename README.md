# ShopSphere

ShopSphere is a full-stack commerce portfolio project with a React storefront, a Spring Boot REST API, and PostgreSQL persistence. It includes a product catalog, customer accounts, carts, delivery addresses, order and inventory workflows, an admin workspace, and Stripe test-mode payments.

> **Portfolio/demo status:** Stripe is configured for test mode. Existing product amounts are displayed and charged as INR without currency conversion; review and replace the catalog amounts before any real commerce use. This project is not represented as production-ready.

## Screenshots

Desktop captures are resized to 1280 px wide and optimized as JPEGs for a compact README gallery. Account and order details visible in the supplied captures have been anonymized.

<table>
  <tr>
    <td align="center"><strong>Storefront</strong><br><img src="docs/screenshots/home-desktop.jpg" alt="ShopSphere desktop storefront" width="520"></td>
    <td align="center"><strong>Product listing</strong><br><img src="docs/screenshots/products-desktop.jpg" alt="ShopSphere desktop product listing" width="520"></td>
  </tr>
  <tr>
    <td align="center"><strong>Featured collections</strong><br><img src="docs/screenshots/featured-products-desktop.jpg" alt="Featured products and customer favorites" width="520"></td>
    <td align="center"><strong>Shopping cart</strong><br><img src="docs/screenshots/cart-desktop.jpg" alt="ShopSphere cart and order summary" width="520"></td>
  </tr>
  <tr>
    <td align="center"><strong>Order history</strong><br><img src="docs/screenshots/orders-desktop.jpg" alt="ShopSphere order history with personal details redacted" width="520"></td>
    <td></td>
  </tr>
</table>

## Stack

- Frontend: React 18, TypeScript, Vite
- Backend: Java 21, Spring Boot 3.5, Spring Security, Spring Data JPA
- Database: PostgreSQL 17, Flyway migrations
- Payments: Stripe Java SDK, signed webhook verification
- API docs: Springdoc OpenAPI / Swagger UI
- Tests: JUnit 5, Mockito, Spring MockMvc, Testcontainers PostgreSQL
- Containers: Docker Compose

## Implemented scope

- Browse, search, sort, and filter products; manage categories, images, and stock through admin routes.
- Register and authenticate with JWT; customer routes are scoped to the authenticated user and admin routes require the `ADMIN` role.
- Maintain a cart and saved addresses; checkout calculates totals from database prices rather than trusting browser-supplied totals.
- Checkout uses database row locks to protect stock updates and creates reservations for online-payment orders.
- Stripe test-mode PaymentIntents and signed, idempotent webhook processing.
- OpenAPI documentation, backend unit tests, controller-route smoke tests, and PostgreSQL integration tests.

The list describes implemented code, not a claim that every end-to-end workflow has been verified in this environment. See [Tests and verification](#tests-and-verification) and the [readiness notes](docs/security-and-readiness.md).

## Run locally with Docker Compose

Docker and Docker Compose are required. The sample environment contains placeholders only and intentionally has an invalid JWT secret until replaced.

```powershell
Set-Location backend
Copy-Item .env.example .env
```

Edit `backend/.env` before starting:

1. Replace `JWT_SECRET` with at least 32 cryptographically random bytes. The application rejects shorter values.
2. Set `DB_PASSWORD` to a unique local database password.
3. Add Stripe **test** keys if you want to exercise online checkout. Keep secret and webhook keys private.
4. Optionally set `ADMIN_BOOTSTRAP_EMAIL` and a unique `ADMIN_BOOTSTRAP_PASSWORD` (at least 12 characters) to provision the first admin. Clear these variables after provisioning.

Then, from `backend/`:

```powershell
docker compose up --build
```

The Compose file starts PostgreSQL, the API, and the Nginx-served frontend. Flyway applies the schema migrations on API startup.

| Service | Local URL |
| --- | --- |
| Storefront | http://localhost:5173 |
| Backend API | http://localhost:8080/api/v1 |
| Swagger UI | http://localhost:8080/swagger-ui.html |
| OpenAPI JSON | http://localhost:8080/v3/api-docs |

Stop with `docker compose down`; add `-v` only when you intentionally want to delete the persisted database and uploaded-image volumes.

## Run without Docker

1. Install Java 21, Maven, Node.js, and PostgreSQL.
2. Create `backend/.env` from `backend/.env.example`, set local PostgreSQL connection values, and replace the JWT secret.
3. In a backend terminal, run `Set-Location backend; mvn spring-boot:run` so Spring Boot loads `backend/.env`.
4. In a repository-root terminal, install frontend dependencies with `npm ci`, then run `npm run dev`.
5. Open http://localhost:5173. Configure `VITE_API_BASE_URL` if the API is not at `http://localhost:8080/api/v1`.

For a local admin account, set the bootstrap environment variables before starting the API. Bootstrap creates an admin only if the configured email is unused; it does not promote an existing customer.

## Configuration

The example file is [`backend/.env.example`](backend/.env.example). Important values:

| Variable | Purpose |
| --- | --- |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USERNAME`, `DB_PASSWORD` | PostgreSQL connection |
| `JWT_SECRET`, `JWT_EXPIRATION_MS` | JWT signing key and token lifetime |
| `FRONTEND_ORIGIN` | Comma-separated allowed browser origins |
| `VITE_API_BASE_URL` | Frontend API base URL, injected at image build time |
| `ADMIN_BOOTSTRAP_EMAIL`, `ADMIN_BOOTSTRAP_PASSWORD` | Optional first-admin bootstrap |
| `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET` | Stripe test-mode credentials |
| `STRIPE_CURRENCY` | Payment currency; configured as `inr` |
| `PRODUCT_IMAGE_DIRECTORY` | Persistent product image storage |
| `INVENTORY_RESERVATION_MINUTES`, `INVENTORY_RESERVATION_SWEEP_MS` | Online order stock reservation behavior |

Never commit a real `.env`, JWT signing key, Stripe key, or webhook secret.

## API and data model

- [API endpoint reference](docs/api.md)
- [Database ER diagram](docs/er-diagram.md)
- Swagger UI: `http://localhost:8080/swagger-ui.html`

All API routes use the `/api/v1` prefix. Public catalog reads and authentication routes do not need a bearer token. Customer operations require a JWT; admin operations additionally require `ROLE_ADMIN`. The Stripe webhook is public at the HTTP security layer and authenticates events using `Stripe-Signature`.

## Tests and verification

Run the backend tests:

```powershell
mvn -f backend/pom.xml test
```

The latest backend run reported 22 passing tests and 3 PostgreSQL integration tests skipped because Docker is unavailable. A successful Maven exit in that environment is **not** evidence that PostgreSQL integration behavior ran. The controller smoke test resolves each controller route but does not replace endpoint-specific business or database tests. Frontend type-check and production build:

```powershell
npm run build
```

Compose configuration can be checked without starting containers:

```powershell
docker compose --env-file backend/.env.example -f backend/compose.yaml config --quiet
```

See [Security and readiness notes](docs/security-and-readiness.md) for what is implemented, what was tested, and known gaps. Docker image builds and runtime remain unverified in environments without a Docker daemon.

## License and assets

This repository is a portfolio/demo application. Review third-party image, font, and payment-provider terms before production or commercial use.
