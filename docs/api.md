# API reference

Base path: `/api/v1`. JSON endpoints use `Content-Type: application/json`, except multipart image upload and the raw Stripe webhook payload. This reference is derived from controller mappings; it does not imply that every endpoint has been exercised end to end.

## Authentication

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/auth/register` | Public | Create a customer account; returns a bearer token and user profile. |
| `POST` | `/auth/login` | Public | Authenticate with email and password; returns a bearer token. |
| `GET` | `/users/me` | Customer JWT | Return the current user's profile. |

Send customer/admin credentials as `Authorization: Bearer <token>`. JWT lifetime is configured with `JWT_EXPIRATION_MS`.

## Catalog and reviews

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/products` | Public | Search and paginate products. Supports `q`, `categoryId`, repeated `brand`, `minPrice`, `maxPrice`, `minimumRating`, `inStock`, `page`, `size`, `sortBy`, and `direction`. |
| `GET` | `/products/{id}` | Public | Product details. |
| `GET` | `/categories` | Public | Active categories. |
| `GET` | `/brands` | Public | Active brands. |
| `GET` | `/products/{productId}/reviews` | Public | Paginated product reviews (`page`, `size`). |
| `POST` | `/products/{productId}/reviews` | Customer JWT | Submit a review. A user can review a product once; verified-purchase status is determined by the backend. |
| `GET` | `/media/products/{filename}` | Public | Retrieve an uploaded product image. |

## Cart, addresses, and orders

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/cart` | Customer JWT | Get the current user's cart. |
| `POST` | `/cart/items` | Customer JWT | Add a product and quantity. |
| `PUT` | `/cart/items/{productId}` | Customer JWT | Update an item's quantity. |
| `DELETE` | `/cart/items/{productId}` | Customer JWT | Remove an item. |
| `DELETE` | `/cart` | Customer JWT | Clear the cart (`204`). |
| `GET` | `/addresses` | Customer JWT | List the current user's addresses. |
| `POST` | `/addresses` | Customer JWT | Create a delivery address. |
| `PUT` | `/addresses/{id}` | Customer JWT | Update an address owned by the current user. |
| `DELETE` | `/addresses/{id}` | Customer JWT | Delete an address when it is not protected by an existing order (`204`). |
| `POST` | `/orders` | Customer JWT | Create an order from the server-validated cart and address. |
| `GET` | `/orders` | Customer JWT | Paginated order history (`page`, `size`). |
| `GET` | `/orders/{id}` | Customer JWT | Get an order owned by the current user. |
| `POST` | `/orders/{id}/cancel` | Customer JWT | Cancel an eligible unpaid order. |

Order totals are calculated by the API using current product records. Checkout locks product rows while reserving or committing stock. Order history contains an immutable delivery-address snapshot.

## Payments

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/payments/orders/{orderId}` | Customer JWT | Retrieve payment status for an owned order; pending Stripe state may be reconciled with Stripe. |
| `POST` | `/payments/orders/{orderId}/intent` | Customer JWT | Create or retrieve the order's Stripe PaymentIntent. |
| `POST` | `/payments/webhooks/stripe` | Stripe signature | Process a Stripe webhook. Supply the raw event body and `Stripe-Signature`; duplicate event IDs are ignored. |

Configure Stripe test-mode secret, publishable, and webhook-signing keys in the backend environment. The API validates the Stripe event, payment/order association, amount, and currency before applying payment state. A browser-side confirmation alone does not confirm an order.

## Admin

All paths below require a JWT with the `ADMIN` role.

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/admin/dashboard` | Store dashboard metrics. |
| `GET` | `/admin/customers` | Search and paginate customer accounts (`search`, `page`, `size`). |
| `GET` | `/admin/products` | Search and paginate products. |
| `GET` | `/admin/products/{productId}` | Get an admin product record. |
| `POST` | `/admin/products` | Create a product. |
| `PUT` | `/admin/products/{productId}` | Update a product. |
| `DELETE` | `/admin/products/{productId}` | Archive a product (`204`). |
| `POST` | `/admin/products/images` | Upload a JPEG/PNG product image as multipart field `file`. |
| `GET` | `/admin/categories` | List categories, including inactive entries. |
| `POST` | `/admin/categories` | Create a category. |
| `PUT` | `/admin/categories/{categoryId}` | Update a category. |
| `DELETE` | `/admin/categories/{categoryId}` | Archive a category (`204`). |
| `GET` | `/admin/inventory` | Paginated inventory view (`page`, `size`). |
| `GET` | `/admin/inventory/low-stock` | List low-stock items; optional `threshold`. |
| `PATCH` | `/admin/inventory/products/{productId}` | Adjust stock and record an inventory movement. |
| `GET` | `/admin/orders` | Paginated order list (`page`, `size`). |
| `PATCH` | `/admin/orders/{orderId}/status` | Update fulfillment status. |

## Common responses

Successful create operations generally return `201`; reads and updates return `200`; successful deletes may return `204`. Invalid input is rejected with a client error, missing authentication returns `401`, and authenticated callers without the required role receive `403`. Exact response schemas and validation constraints are available in the OpenAPI document.
