# Security and readiness notes

This is a code-based portfolio review, not a penetration test or a production certification. Findings below describe observed implementation and explicit gaps; they are not claims of exploitability.

## Implemented safeguards

- JWTs are signature-verified, expire, and require a secret of at least 32 bytes. Passwords use BCrypt with work factor 12.
- Routes require authentication by default; admin controllers enforce the `ADMIN` role. Customer order, cart, and address operations are scoped to the authenticated user.
- Checkout recalculates totals server-side and locks product rows before stock changes. Inventory changes are transactionally recorded.
- Stripe webhooks require signature verification and event IDs are persisted to prevent duplicate processing. PaymentIntent state is cross-checked against the stored order, amount, and currency.
- Database schema changes are versioned with Flyway. Admin image upload has JPEG/PNG type and 5 MB size constraints.
- CORS origins are explicitly configured; the example allows local development origins only.

## Known gaps and pre-launch work

| Priority | Finding | Impact / next step |
| --- | --- | --- |
| High | The frontend stores the JWT in `localStorage`. | Any successful script injection in the frontend origin could read the bearer token. Consider an `HttpOnly`, `Secure`, `SameSite` cookie design and review CSRF/CORS together before production. |
| High | Stripe is test-mode only; the paid-order refund workflow is not implemented. | Do not accept live payments or represent order cancellation as a refund. Build and test refund handling, reconciliation, and operational procedures before production. |
| High | Product price values were not converted when the display/payment currency changed to INR. | Audit and replace catalog prices, original prices, delivery fees, and thresholds; confirm Stripe minor-unit behavior and legal pricing before real sales. |
| Medium | No login/registration rate limiting was found in the application configuration. | Add edge or application-level throttling, monitoring, and abuse-response controls before public deployment. |
| Medium | Password recovery and email verification are not implemented. | Add verified identity and recovery flows before serving real customer accounts. |
| Medium | Tax is currently calculated as zero. | Implement jurisdiction-specific tax calculation and validate it server-side before real commerce use. |
| Medium | The sample JWT secret is intentionally invalid, and bootstrap-admin credentials must be removed after first provisioning. | Supply strong deployment secrets through a secret manager; never commit production `.env` files. |

## Verification status

- Backend unit tests use JUnit and Mockito. The current backend suite reported 22 passing tests, including registration/login unit cases and a controller-route smoke test that resolves every controller mapping but does not validate every handler's business behavior.
- Three Testcontainers PostgreSQL integration tests were added for customer/admin authorization, a customer order/payment/review workflow, and concurrent checkout inventory protection. They compiled but were skipped because Docker was unavailable; PostgreSQL behavior and role-based HTTP authorization are therefore not verified in this environment. These are focused workflow tests, not exhaustive endpoint-specific behavior coverage.
- Frontend `npm run build` is the production TypeScript/Vite check.
- Compose configuration can be parsed independently, but Docker image builds, service startup, migrations against a real PostgreSQL container, and browser-to-container behavior require a Docker-enabled environment.
- A responsive browser spot-check reported no horizontal overflow on the home, product listing, product detail, cart, and checkout routes at viewport widths of 320, 375, 600, 768, 1024, and 1440 CSS pixels. This is a focused check, not exhaustive cross-device coverage.
