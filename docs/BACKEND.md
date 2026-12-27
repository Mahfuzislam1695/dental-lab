# DentalLab backend specification

This document specifies the server that replaces the browser-side mock data layer of the DentalLab frontend (`src/lib/mock/*` and the bodies of `src/features/*/api.ts`). It is written for a backend developer who has not seen the project. Everything stated about current behaviour was read from the frontend source; file references point to it.

|                                            |                                                                                                                                                                                                                                              |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Stack (decided)                            | NestJS + Prisma + PostgreSQL, Redis + BullMQ, S3-compatible object storage, Stripe, a transactional email provider (vendor open), WebSocket gateway                                                                                          |
| Language                                   | TypeScript, `strict`, ES modules                                                                                                                                                                                                             |
| Validation                                 | zod schemas through NestJS's `StandardSchemaValidationPipe` (see 2.3)                                                                                                                                                                        |
| Library facts checked against current docs | NestJS 12 (ESM packages, Node.js 20.19+ or 22.12+), Prisma ORM 7 (`prisma-client` generator, `prisma.config.ts`, driver adapters), BullMQ, Stripe API, `argon2` (node-argon2). Anything not checked is marked "verify against current docs". |

Conventions used below: role names (`admin`, `employee`, `clientAdmin`, `clientEmployee`, `serviceAdmin`, `serviceEmployee`) and error codes (`UNAUTHORIZED`, `PLAN_LIMIT`, ...) are the exact strings of the frontend. "Wire" means the JSON the API sends and receives. "Mock" means the current browser data layer.

## Contents

1. [Purpose and scope](#1-purpose-and-scope)
2. [Architecture](#2-architecture)
3. [Domain model](#3-domain-model)
4. [Database](#4-database)
5. [Authentication and sessions](#5-authentication-and-sessions)
6. [Authorization](#6-authorization)
7. [REST API reference](#7-rest-api-reference)
8. [Error contract](#8-error-contract)
9. [Business rules](#9-business-rules)
10. [Payments](#10-payments)
11. [Files](#11-files)
12. [Notifications, email and real-time](#12-notifications-email-and-real-time)
13. [Background jobs](#13-background-jobs)
14. [Security and compliance checklist](#14-security-and-compliance-checklist)
15. [Testing, CI/CD, deployment, observability](#15-testing-cicd-deployment-observability)
16. [Frontend integration guide](#16-frontend-integration-guide)
17. [Open questions for the product owner](#17-open-questions-for-the-product-owner)
18. [Frontend additions after this specification](#18-frontend-additions-after-this-specification)

---

## 1. Purpose and scope

### 1.1 What the product does

DentalLab is an order-management SaaS for dental laboratories. A **client lab** places an order (a prescription for one patient: services per tooth or arch, files, due date) and pays for it by card. The platform assigns the order to a **service lab** with free capacity. Both labs and the platform staff follow the order through a status workflow, talk in a per-order chat, exchange files, and the platform records whether the service lab has been paid. Labs are on subscription plans that limit employee accounts and orders per month.

### 1.2 What the frontend expects

The frontend is a Next.js 16 application (App Router, React 19, TanStack Query 5, zod 4). All data access goes through one function per operation in `src/features/<feature>/api.ts`; React components only call the hooks in `queries.ts`, which wrap those functions. The functions:

- take and return the types of `src/types/*.ts`;
- validate their input with the zod schemas in `schemas.ts`;
- throw `ApiError` (`src/lib/api-error.ts`) with a stable `code` the UI switches on;
- enforce every permission and business rule themselves, so the rules already exist in executable form.

The server must offer the same operations with the same inputs, outputs, error codes and rules. Section 7.20 maps every exported function to an endpoint.

**Wire contract decision.** The API speaks the JSON shapes of `src/types` unchanged (`_id`, `orderId`, `teethName`, `brand_type`, `crownAndBridged`, `paymentInfo`, status `"IN PROCESS"` with a space, ...). The database is normalised and named properly (section 4); a serializer per resource converts between the two (4.2 lists the field mapping). This keeps the frontend change to "replace function bodies" and lets the wire format be cleaned up later behind an `/api/v2` without touching the database.

### 1.3 What moves to the server

| Concern                           | In the mock                                                                                                                               | On the server                                                                                |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Data                              | One JSON document in `localStorage` (`dental-lab:db:v3`), re-seeded when unreadable                                                       | PostgreSQL through Prisma                                                                    |
| Passwords                         | Stored and compared in plain text                                                                                                         | argon2id hashes; never returned, never logged                                                |
| Session                           | Random string `mock.<id>` plus user id in `localStorage`, 12 h                                                                            | Opaque server-side session in an `HttpOnly` cookie, 12 h, revocable                          |
| Password reset                    | Token stored in plain text; the "mail" is returned to the UI and shown on screen (`DemoInbox`)                                            | Token hashed at rest, sent by email only, uniform response                                   |
| Accounts created by an admin      | Temporary password generated in the browser and shown once (`CreatedAccount.temporaryPassword`)                                           | Emailed invitation link; the invitee chooses the password                                    |
| Card payments                     | Card number, expiry and CVC typed into our form, validated with Luhn, "charged" by `chargeCard()`; card `4000 0000 0000 0002` is declined | Stripe Payment Element; card data never reaches our API                                      |
| Saved card                        | `getSavedCard()` returns a full test card for autofill                                                                                    | Brand and last 4 digits of the Stripe payment method only                                    |
| Files                             | Blobs in IndexedDB (`dental-lab:files`), `STORAGE_FULL` when the browser quota is hit                                                     | Object storage, presigned multipart upload, malware scan, signed downloads                   |
| Notifications                     | Rows per user, list polled every 15 s, plus a `storage` event between tabs                                                                | Rows per user, pushed over WebSocket; REST list for initial load                             |
| Auto-complete of delivered orders | Swept whenever orders are read and before every order write (`completeDueOrders`)                                                         | Delayed BullMQ job per order, a periodic sweeper, and a guard inside every order write (9.4) |
| Users and labs                    | One `users` collection; a lab _is_ the account of its admin                                                                               | `Organization` + `User` (section 3.4)                                                        |
| Authorisation                     | Checked inside each function against the browser's own data                                                                               | Guards and services on the server; the UI checks stay as a courtesy                          |
| Service-lab redaction             | `toVisibleOrder()` blanks fields before returning                                                                                         | Same rule in the serializer; hidden fields are never selected for service roles              |
| Ids                               | 24-character hex strings                                                                                                                  | UUID strings (opaque to the frontend)                                                        |
| Sequential numbers                | Counters in the JSON document (`orderId` from 1001, `userId`, `patientNo`, `invoiceNo` from 5001)                                         | PostgreSQL sequences                                                                         |
| Time                              | Browser clock and browser time zone                                                                                                       | Server clock (UTC); calendar rules use an explicit IANA time zone (9.5)                      |
| Demo reset                        | `resetDemoData()` wipes storage                                                                                                           | Not available in production (seed script for non-production only)                            |

### 1.4 Mock simplifications that are deliberately not carried over

The mock enforces the same access rules as the server must; its `api.test.ts` files assert them. One behaviour is deliberately different on the server:

| Mock behaviour                                                                           | Server behaviour                |
| ---------------------------------------------------------------------------------------- | ------------------------------- |
| Login tells unknown email (`USER_NOT_FOUND`) and wrong password (`WRONG_PASSWORD`) apart | Uniform answer by default (5.2) |

Rules the mock enforces in its data layer and the server must keep, because the pages alone do not guarantee them:

| Rule                                                                                                                                  | Mock function                                   |
| ------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| Payout report, summary, export and status change are for the platform `admin` only (7.14)                                             | `listPayoutOrders()`, `setPayoutStatus()`       |
| Only admin roles edit their own lab record                                                                                            | `updateOwnLab()`                                |
| Specifications are for the `client` group only; service roles are refused                                                             | `specifications/api.ts`                         |
| The platform admin may switch an account only between `admin` and `employee`; lab admins cannot change roles                          | `updateEmployee()`                              |
| An inactive lab blocks the lab account and all of its employees, at sign-in and for sessions already open                             | `isAccountActive()` in `src/lib/mock/guards.ts` |
| Each detail entry (`crownAndBridged`, `dentalImplant`) must name an ordered tooth or arch, one entry per list and tooth at most (9.9) | `assertDetailsMatchServices()`                  |
| Quotes are for roles that may place orders                                                                                            | `getQuote()`                                    |

---

## 2. Architecture

### 2.1 Components

```mermaid
flowchart LR
  subgraph Client
    B["Browser: Next.js frontend"]
  end
  subgraph Edge
    P["Reverse proxy / load balancer<br/>TLS, security headers, IP rate limit"]
  end
  subgraph Application
    A["NestJS API<br/>REST /api/v1 + WebSocket gateway"]
    W["NestJS worker<br/>BullMQ processors"]
  end
  subgraph Data
    PG[("PostgreSQL")]
    R[("Redis<br/>queues, rate limits, socket adapter")]
    S3[("Object storage<br/>S3-compatible")]
  end
  subgraph External
    ST["Stripe"]
    M["Email provider"]
    AV["Malware scanner"]
  end

  B -- "HTTPS, cookie session" --> P
  B -- "WSS" --> P
  B -- "presigned PUT / GET" --> S3
  B -- "Stripe.js: card data" --> ST
  P --> A
  ST -- "signed webhooks" --> P
  A --> PG
  A --> R
  A -- "presign, head" --> S3
  A -- "PaymentIntents, refunds, billing" --> ST
  W --> PG
  W --> R
  W --> S3
  W --> M
  W --> AV
  W --> ST
```

The API and the worker are the same codebase started with different entry points (`main.ts`, `worker.ts`), so that queue processors never compete with request handling and can be scaled separately. Both are stateless; all state is in PostgreSQL, Redis and object storage.

### 2.2 Modules

| Module                                                     | Responsibility                                                                                                                                            |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ConfigModule`                                             | Reads `process.env` once, validates it with a zod schema at startup, exposes a typed config object. The process exits on invalid configuration.           |
| `PrismaModule`                                             | One `PrismaClient` (driver adapter `@prisma/adapter-pg`), the tenant-scope extension (4.6), transaction helper, graceful shutdown.                        |
| `RedisModule`                                              | Shared Redis connections for BullMQ, throttling and the socket adapter.                                                                                   |
| `AuthModule`                                               | Login, logout, sign-up, email verification, password reset, invitations, sessions, CSRF, optional TOTP. Global `SessionGuard`, `RolesGuard`, `CsrfGuard`. |
| `UsersModule`                                              | Own profile, password change, employees of an organisation.                                                                                               |
| `OrganizationsModule`                                      | Labs: list, read, create, update, own lab details, capacity calculation, service-lab assignment (`pickServiceLab`).                                       |
| `CatalogueModule`                                          | Products (services and prices).                                                                                                                           |
| `PatientsModule`, `DentistsModule`, `SpecificationsModule` | Master data of an ordering organisation.                                                                                                                  |
| `OrdersModule`                                             | Order read models, redaction, status state machine, detail edits, cancel, activity log, auto-complete.                                                    |
| `MessagesModule`                                           | Per-order chat.                                                                                                                                           |
| `CheckoutModule`                                           | Quote, checkout sessions, order creation after payment.                                                                                                   |
| `PaymentsModule`                                           | Stripe client, webhook endpoint and processing, refunds, reconciliation.                                                                                  |
| `PayoutsModule`                                            | Payout ledger and payout report.                                                                                                                          |
| `BillingModule`                                            | Plans, subscriptions, invoices, plan limits (`assertSeatAvailable`, `assertOrderAllowed`).                                                                |
| `FilesModule`                                              | Presigned uploads and downloads, scan status, cleanup.                                                                                                    |
| `NotificationsModule`                                      | Notification rows, fan-out rules, unread counts.                                                                                                          |
| `RealtimeModule`                                           | WebSocket gateway, rooms, tickets.                                                                                                                        |
| `MailModule`                                               | Template rendering and the provider adapter.                                                                                                              |
| `SettingsModule`                                           | Platform settings singleton.                                                                                                                              |
| `NewsletterModule`                                         | Landing-page newsletter sign-up.                                                                                                                          |
| `AuditModule`                                              | Audit log writer (interceptor + explicit calls) and reader.                                                                                               |
| `JobsModule`                                               | Queue registration, schedulers, outbox relay.                                                                                                             |
| `HealthModule`                                             | Liveness and readiness probes.                                                                                                                            |

Modules depend on each other through exported services only (`OrdersModule` uses `BillingModule.assertOrderAllowed`, `OrganizationsModule.pickServiceLab`, `NotificationsModule.notifyOrderParties`); no module reads another module's tables directly.

### 2.3 Request lifecycle

NestJS runs middleware, then guards, then interceptors, then pipes, then the handler; exception filters catch whatever is thrown. Authentication therefore happens _before_ body validation, which is intended: an anonymous caller learns nothing about a route's schema.

| #   | Stage                                   | What happens                                                                                                                                                                                                                        |
| --- | --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Middleware                              | Request id (`X-Request-Id`, generated when absent), security headers, cookie parsing, JSON body limit (100 kB; the Stripe webhook route needs the raw body, see 10.6).                                                              |
| 2   | `ThrottlerGuard` (global)               | Per-IP limit on every route, stricter named limits on auth routes (5.2, 14.3).                                                                                                                                                      |
| 3   | `SessionGuard` (global)                 | Resolves the session cookie to a user and organisation. Routes marked `@Public()` skip it. Rejects with `401 UNAUTHORIZED`; inactive user or organisation is treated as no session.                                                 |
| 4   | `CsrfGuard` (global)                    | For `POST`, `PUT`, `PATCH`, `DELETE`: checks `Origin` and the `X-CSRF-Token` header (5.4).                                                                                                                                          |
| 5   | `RolesGuard` (global)                   | Compares the user's role with the route's `@Roles([...])` metadata (decorator made with `Reflector.createDecorator`). Rejects with `403 UNAUTHORIZED`.                                                                              |
| 6   | Interceptors (pre)                      | Starts the audit record and the request timer; opens the idempotency record for routes that require a key.                                                                                                                          |
| 7   | `StandardSchemaValidationPipe` (global) | Validates `@Body({ schema })`, `@Query({ schema })`, `@Param({ schema })` against zod schemas. An `exceptionFactory` converts issues into the validation error of 8.3.                                                              |
| 8   | Controller                              | No logic: passes the validated DTO and the request context `{ userId, role, organizationId, organizationType }` to a service.                                                                                                       |
| 9   | Service                                 | Tenant scope and ownership (4.6, 6.4), business rules (9), writes inside `$transaction`, outbox events for side effects.                                                                                                            |
| 10  | Prisma                                  | Parameterised queries only. `select` only what the serializer needs. Raw SQL only through tagged templates (`$queryRaw`), never string concatenation.                                                                               |
| 11  | Serializer                              | Maps database rows to the wire types and applies field redaction for the caller's role (6.3).                                                                                                                                       |
| 12  | Interceptors (post)                     | Writes the audit record, stores the idempotent response, sets `Cache-Control: no-store`.                                                                                                                                            |
| 13  | Exception filter (global, `APP_FILTER`) | Maps `ApiException`, Prisma errors and unknown errors to the error contract of section 8. Unknown errors are logged with the request id and answered with a generic `500`; no stack trace, SQL or Prisma message leaves the server. |

Global guards, the pipe and the filter are registered as providers in `AppModule` (`APP_GUARD`, `APP_PIPE`, `APP_FILTER`) so they can inject dependencies.

**Why zod and not class-validator.** The frontend's `schemas.ts` files are zod 4 schemas, and their messages are shown to users. NestJS ships `StandardSchemaValidationPipe`, which accepts any Standard Schema library, so the server can validate with the _same schema objects_. Move the schemas and `src/types` into a shared package (`packages/contracts`) consumed by both applications; the request bodies in section 7 are those schemas. class-validator would mean re-implementing every rule and message a second time.

### 2.4 Repository layout

A single repository with two applications and a shared contract package (Yarn workspaces; the frontend already uses Yarn):

```text
dental-lab/
  apps/
    web/                      # the existing Next.js frontend (this repository's current content)
    api/
      prisma/
        schema.prisma         # section 4.3
        migrations/
        seed.ts               # section 4.10
      prisma.config.ts        # schema path, migrations path, seed command, datasource url
      src/
        main.ts               # HTTP + WebSocket entry point
        worker.ts             # BullMQ worker entry point
        app.module.ts
        config/               # env schema, typed config
        common/               # guards, decorators, filters, interceptors, pagination, errors
        prisma/               # PrismaService, tenant extension, transaction helper
        generated/prisma/     # Prisma Client output (git-ignored)
        modules/
          auth/               # controller, service, guards, dto (re-exports of contract schemas)
          users/
          organizations/
          catalogue/
          patients/
          dentists/
          specifications/
          orders/             # orders.controller, orders.service, order-status.ts, order.serializer
          messages/
          checkout/
          payments/           # stripe.client, webhook.controller, refunds.service
          payouts/
          billing/
          files/
          notifications/
          realtime/
          mail/               # templates/
          settings/
          newsletter/
          audit/
          jobs/               # queues, processors, schedulers, outbox relay
          health/
      test/                   # integration and e2e tests
      Dockerfile
  packages/
    contracts/                # zod schemas, wire types, error codes, pure rules shared with the frontend
  docker-compose.yml          # Postgres, Redis, MinIO, mail catcher for local development
```

`packages/contracts` receives, unchanged, the pure modules that already encode the rules, so that client and server cannot drift: `src/types/*`, every `schemas.ts`, `src/lib/validation.ts`, `src/lib/roles.ts`, `src/lib/api-error.ts` (codes), `src/lib/teeth.ts`, `src/features/order-details/status/order-status.ts`, `src/features/orders/pricing.ts`, `src/features/orders/due-date.ts`, and the accepted file types and size limit from `src/lib/files.ts`.

### 2.5 Environment variables

All configuration comes from `process.env`, validated at startup. No value below is real. Secrets are injected by the platform's secret store, never committed, never logged.

| Name                                       | Purpose                                                                                              | Example shape                                                  |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| `NODE_ENV`                                 | `development`, `test` or `production`                                                                | `production`                                                   |
| `PORT`                                     | HTTP port of the API                                                                                 | `4000`                                                         |
| `APP_URL`                                  | Public origin of the frontend; used for CORS, the `Origin` check and links in emails                 | `https://app.example.com`                                      |
| `API_PUBLIC_URL`                           | Public base URL of the API                                                                           | `https://app.example.com/api/v1`                               |
| `TRUST_PROXY`                              | Number of proxy hops whose `X-Forwarded-*` headers are trusted                                       | `1`                                                            |
| `DATABASE_URL`                             | PostgreSQL connection string of the application role                                                 | `postgresql://USER:PASSWORD@HOST:5432/dentallab?schema=public` |
| `DATABASE_MIGRATION_URL`                   | Connection string of the role that owns the schema; used only by `prisma migrate` in the deploy step | `postgresql://OWNER:PASSWORD@HOST:5432/dentallab`              |
| `REDIS_URL`                                | Redis for BullMQ, throttling, socket adapter                                                         | `rediss://:PASSWORD@HOST:6379/0`                               |
| `SESSION_COOKIE_NAME`                      | Name of the session cookie                                                                           | `__Host-dl_session`                                            |
| `SESSION_TTL_HOURS`                        | Absolute session lifetime                                                                            | `12`                                                           |
| `PASSWORD_PEPPER`                          | Secret mixed into argon2 hashes (`secret` option), base64, 32 bytes                                  | `<base64>`                                                     |
| `FIELD_ENCRYPTION_KEY`                     | AES-256-GCM key for TOTP secrets, base64, 32 bytes                                                   | `<base64>`                                                     |
| `CSRF_SECRET`                              | HMAC key that binds CSRF tokens to sessions                                                          | `<base64>`                                                     |
| `S3_ENDPOINT`                              | Object storage endpoint (empty for AWS)                                                              | `http://localhost:9000`                                        |
| `S3_REGION`                                | Region                                                                                               | `us-east-1`                                                    |
| `S3_BUCKET`                                | Bucket for order files                                                                               | `dentallab-files`                                              |
| `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | Credentials limited to that bucket                                                                   | `<key>`, `<secret>`                                            |
| `S3_FORCE_PATH_STYLE`                      | `true` for MinIO                                                                                     | `true`                                                         |
| `STRIPE_SECRET_KEY`                        | Stripe secret key (restricted key in production)                                                     | `sk_live_...`                                                  |
| `STRIPE_WEBHOOK_SECRET`                    | Signing secret of the webhook endpoint                                                               | `whsec_...`                                                    |
| `MAIL_TRANSPORT`                           | `smtp` or the provider adapter name                                                                  | `smtp`                                                         |
| `MAIL_URL`                                 | SMTP URL or provider API key                                                                         | `smtp://USER:PASSWORD@HOST:587`                                |
| `MAIL_FROM`                                | Sender address                                                                                       | `DentalLab <no-reply@example.com>`                             |
| `SCANNER_HOST`, `SCANNER_PORT`             | Malware scanner (clamd protocol or vendor endpoint)                                                  | `clamav`, `3310`                                               |
| `DEFAULT_TIME_ZONE`                        | IANA zone for organisations that have none and for platform reports                                  | `America/Toronto`                                              |
| `AUTH_REVEAL_UNKNOWN_EMAIL`                | `true` restores the mock's `USER_NOT_FOUND` answer; keep `false` in production                       | `false`                                                        |
| `LOG_LEVEL`                                | `debug`, `info`, `warn`, `error`                                                                     | `info`                                                         |
| `SENTRY_DSN`                               | Error tracking (optional)                                                                            | `https://...`                                                  |
| `ENABLE_DEMO_SEED`                         | Allows `prisma db seed` to load the demo data set; must be `false` in production                     | `false`                                                        |

The frontend needs `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_API_URL` (both already in `src/config/env.ts`) and, new, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`.

### 2.6 Local development

`docker-compose.yml` provides PostgreSQL, Redis, MinIO (object storage) and a mail catcher (for example Mailpit). If a PostgreSQL server already runs on the machine on port 5432, either map the container to another host port or point `DATABASE_URL` at the local server and drop the service from the compose file.

```powershell
# 1. Infrastructure
docker compose up -d

# 2. Configuration
Copy-Item apps/api/.env.example apps/api/.env   # then fill in local values

# 3. Dependencies and Prisma Client
yarn install
yarn workspace api prisma generate

# 4. Schema: create and apply a migration (run again with a new name after every schema change)
yarn workspace api prisma migrate dev --name init

# 5. Demo data (section 4.10); requires ENABLE_DEMO_SEED=true
yarn workspace api prisma db seed

# 6. Run API and worker with reload
yarn workspace api start:dev
yarn workspace api start:worker:dev

# 7. Forward Stripe test webhooks to the local API
stripe listen --forward-to http://localhost:4000/api/v1/webhooks/stripe
```

Outside a workspace the Prisma commands are `npx prisma generate`, `npx prisma migrate dev --name <change>` and `npx prisma db seed`. `stripe listen` prints the `whsec_...` secret to put into `STRIPE_WEBHOOK_SECRET`.

Prisma ORM 7 specifics that differ from older tutorials: the generator is `prisma-client` with a required `output` path, and the client is imported from that path (`./generated/prisma/client`), not from `@prisma/client`; the connection URL for the CLI lives in `prisma.config.ts` (`datasource.url`), not in the `datasource` block; the application passes its connection string to the driver adapter (`new PrismaPg({ connectionString })`). The schema in 4.3 was validated with Prisma CLI 7.10.1. Check the upgrade guide if a newer major has been released when work starts.

---

## 3. Domain model

### 3.1 Glossary

| Term              | Meaning                                                                                                                                                                                                                                                                    |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Platform          | The operator of DentalLab. Its staff see every order, manage labs, the catalogue, settings and payouts. The platform can also place orders itself, in which case it is the ordering organisation.                                                                          |
| Client lab        | A lab (or clinic) that places orders for its patients and pays for them.                                                                                                                                                                                                   |
| Service lab       | A lab that manufactures the ordered work. Has a **capacity**: the number of orders it can work on at once. Never sees patient, dentist or price data.                                                                                                                      |
| Organisation      | The platform, a client lab or a service lab. The tenant boundary.                                                                                                                                                                                                          |
| Admin             | The account that runs an organisation: `admin` (platform), `clientAdmin`, `serviceAdmin`.                                                                                                                                                                                  |
| Employee          | An account created by an admin inside the admin's organisation: `employee`, `clientEmployee`, `serviceEmployee`.                                                                                                                                                           |
| Patient           | A person the client lab orders work for. First name, last name, optional date of birth, gender and notes. Protected health information.                                                                                                                                    |
| Dentist           | The prescribing dentist of an order, kept as an address-book entry of the ordering organisation. Dentists have no login.                                                                                                                                                   |
| Product           | A service the platform sells (crown, bridge, implant, night guard, ...): price per **unit** (`tooth` or `arch`), turnaround in working days, category, which detail form it offers, active flag. The frontend calls the list "Services & Prices".                          |
| Order             | One prescription for one patient: items, files, due date, priority, shipping method, payment, status, chat, activity log. Identified in the UI by a sequential **order number** (wire `orderId`, starting at 1001).                                                        |
| Order item        | One product ordered for one tooth or one arch (wire `serviceDetails[]`), with restoration type, brand or material and a note. Name, key, unit price and detail form of the product are copied onto the item when the order is placed.                                      |
| Tooth / arch code | ISO 3950 (FDI) designation stored on an item (wire `teethName`): a tooth is 11-18, 21-28, 31-38 or 41-48; a whole arch is `1` (upper) or `2` (lower). Orders always store FDI codes; a user preference (`fdi`, `universal`, `palmer`) only changes how they are displayed. |
| Detail form       | Optional structured answers for an item: **crown and bridge** details (wire `crownAndBridged[]`) and **implant** details (wire `dentalImplant[]`).                                                                                                                         |
| Specification     | A reusable instruction text of an ordering organisation ("lab specification"): title and description. An order copies the chosen specification's title and description.                                                                                                    |
| Priority          | `standard` or `rush`. Rush halves the turnaround and adds a surcharge (`rushFeePercent`).                                                                                                                                                                                  |
| Shipping method   | How finished work travels: `courier` (carrier and tracking number required at delivery), `pickup`, `digital`.                                                                                                                                                              |
| Event             | One entry of an order's append-only activity log (`created`, `status_changed`, `details_updated`, `shipped`, `cancelled`, `auto_completed`, `payout_updated`).                                                                                                             |
| Notification      | A message to one user about an order (`order_created`, `status_changed`, `message`, `order_cancelled`).                                                                                                                                                                    |
| Payout            | The record of whether the service lab has been paid for a completed order (`unpaid` / `paid`).                                                                                                                                                                             |
| Plan              | A subscription tier (`starter`, `pro`, `enterprise`) with a monthly price, a seat limit and an orders-per-month limit.                                                                                                                                                     |
| Subscription      | The plan an organisation of type client lab or service lab is on. Exactly one per lab.                                                                                                                                                                                     |
| Seat              | One employee account of a lab. The lab's admin account does not use a seat.                                                                                                                                                                                                |
| Settings          | Platform-wide rules: `autoCompleteHours`, `rushFeePercent`, `currency`.                                                                                                                                                                                                    |

### 3.2 Roles

Defined in `src/types/user.ts` and `src/lib/roles.ts`.

| Role              | UI label             | Organisation type | May do (summary; the full matrix is in 6.2)                                                                                                                                  |
| ----------------- | -------------------- | ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `admin`           | Super Admin          | Platform          | Everything platform staff may do, plus: manage labs, manage platform employees, manage products, edit settings, read the payout report and mark payouts, read the audit log. |
| `employee`        | Super Employee       | Platform          | See and edit every order, change any working status, cancel orders, place orders for the platform, list labs, manage the platform's patients, dentists and specifications.   |
| `clientAdmin`     | Client Lab           | Client lab        | Place and edit own orders, accept or decline deliveries, chat, manage own patients, dentists, specifications, employees, lab details, subscription and billing.              |
| `clientEmployee`  | Client Lab Employee  | Client lab        | As `clientAdmin` without employees, lab details and billing.                                                                                                                 |
| `serviceAdmin`    | Service Lab          | Service lab       | See assigned orders (redacted), start work, ask questions, deliver, chat, manage employees, lab details, subscription and billing.                                           |
| `serviceEmployee` | Service Lab Employee | Service lab       | As `serviceAdmin` without employees, lab details and billing.                                                                                                                |

Role groups used by guards (`ACCESS_GROUPS` in `src/lib/roles.ts`):

| Group                                | Roles                                                | Meaning                                          |
| ------------------------------------ | ---------------------------------------------------- | ------------------------------------------------ |
| `admin`                              | `admin`, `serviceAdmin`, `clientAdmin`               | Any admin                                        |
| `client`                             | `admin`, `employee`, `clientAdmin`, `clientEmployee` | Everyone who may place orders (`canPlaceOrders`) |
| `superAdmin`                         | `admin`                                              | Platform admin only                              |
| `labAdmin`                           | `clientAdmin`, `serviceAdmin`                        | The account that owns a lab's subscription       |
| platform (helper `isPlatformRole`)   | `admin`, `employee`                                  | Platform staff                                   |
| client lab (helper `isClientRole`)   | `clientAdmin`, `clientEmployee`                      |                                                  |
| service lab (helper `isServiceRole`) | `serviceAdmin`, `serviceEmployee`                    |                                                  |

Which employee role an admin may create (`getCreatableEmployeeRole`): `admin` → `employee`, `clientAdmin` → `clientEmployee`, `serviceAdmin` → `serviceEmployee`.

### 3.3 Tenancy model

- The tenant is the **organisation**. Every user belongs to exactly one organisation, and the role must fit the organisation's type (enforced in the service layer and by a database check, 4.7).
- There is exactly one organisation of type `PLATFORM`.
- An order has two organisations: the one that placed it (`clientOrgId`, wire `labId`) and the service lab it is assigned to (`serviceOrgId`, wire `serviceId`). When platform staff place an order, the platform organisation is the ordering organisation.
- Visibility of orders (`visibleOrders` in `src/features/orders/api.ts`): platform roles see all orders; client roles see orders whose `clientOrgId` is their organisation; service roles see orders whose `serviceOrgId` is their organisation.
- Patients, dentists and specifications belong to the ordering organisation. Platform staff may additionally read and edit the patients and dentists of any organisation (needed to edit that organisation's orders).
- Users, subscriptions, invoices and files are private to their organisation; platform admins manage labs through dedicated endpoints.

### 3.4 Normalising "labs are users"

In the mock a lab is the user record of its admin (`lab: true`), employees point to that record with `createId`, and every "lab id" (`labId`, `serviceId`) is a user id. This cannot represent a lab with two admins, an admin who changes, or a person who leaves while the lab stays. The server separates the two:

- `Organization` with `type` `PLATFORM | CLIENT_LAB | SERVICE_LAB` holds what belongs to the lab: name, address, time zone, capacity, status, Stripe ids, subscription.
- `User` holds what belongs to a person: login email, password hash, name, phone, role, preferences, status, and `organizationId`.
- `Organization.ownerId` points to the lab's admin user. A lab has exactly one admin today; the model allows more later (open question 12).

Mapping from the mock fields:

| Mock field                                                                                     | Meaning in the mock                                                                  | Normalised model                                                                                | Wire value the API returns                                                                           |
| ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `User._id` of an employee or platform admin                                                    | The account                                                                          | `User.id`                                                                                       | `_id` = user id                                                                                      |
| `User._id` of a lab account (`lab: true`)                                                      | Both the lab and its admin account                                                   | `Organization.id` for the lab, `User.id` for its admin                                          | In lab resources (`Lab`, 7.5): `_id` = organisation id. In the admin's own profile: `_id` = user id. |
| `userId` (number)                                                                              | Sequential display number                                                            | `User.displayNo`; `Organization.displayNo` for labs                                             | `userId`                                                                                             |
| `firstName`                                                                                    | Person's name, or the lab's name on a lab account                                    | `User.name`; `Organization.name`                                                                | `firstName` (lab resources: organisation name)                                                       |
| `emailAddress`                                                                                 | Login email; on a lab account also the lab's contact email                           | `User.email` (unique). A lab's contact email is its owner's email; there is no second column.   | `emailAddress`                                                                                       |
| `contactNumber`                                                                                | Phone                                                                                | `User.contactNumber`. A lab's phone is its owner's.                                             | `contactNumber`                                                                                      |
| `userRole`                                                                                     | One of six roles; for a lab account it also says the lab type                        | `User.role`; `Organization.type` (`clientAdmin` ⇔ `CLIENT_LAB`, `serviceAdmin` ⇔ `SERVICE_LAB`) | `userRole`; lab resources carry `clientAdmin` or `serviceAdmin` derived from the type                |
| `lab` (boolean)                                                                                | True on lab accounts                                                                 | The row is an `Organization`                                                                    | `lab: true` on lab resources and on the profile of `clientAdmin` / `serviceAdmin`                    |
| `labCapacity`                                                                                  | Orders a service lab can hold                                                        | `Organization.capacity` (service labs only)                                                     | `labCapacity`                                                                                        |
| `availableCapacity`                                                                            | Computed: capacity minus open orders                                                 | Computed per request (9.3), never stored                                                        | `availableCapacity`                                                                                  |
| `createId`                                                                                     | `_id` of the admin account that created the employee; doubles as "which lab am I in" | `User.createdById` (audit only) and `User.organizationId` (membership)                          | `createId` = creating admin's user id (absent for organisation owners)                               |
| `country`, `stateName`, `city`, `zipCode`                                                      | Address of an admin or lab account                                                   | `Organization.*`                                                                                | Present on lab resources and on the profile of admin roles                                           |
| `status` on a lab account                                                                      | Lab can sign in and receive orders                                                   | `Organization.status` (and the owner's `User.status` follows it)                                | `status`                                                                                             |
| `Order.labId`                                                                                  | `_id` of the ordering lab account                                                    | `Order.clientOrgId`                                                                             | `labId` = organisation id                                                                            |
| `Order.serviceId`                                                                              | `_id` of the service lab account                                                     | `Order.serviceOrgId`                                                                            | `serviceId` = organisation id                                                                        |
| `Order.userId`, `Order.userName`                                                               | Creator and creator's role at that time                                              | `Order.createdById`, `Order.createdByRole`                                                      | unchanged                                                                                            |
| `Patient.labId`, `Dentist.labId`, `Specification.labId`, `Subscription.labId`, `Invoice.labId` | Owning lab account                                                                   | `organizationId`                                                                                | `labId` = organisation id                                                                            |
| `getLabId(user)` = `createId ?? _id`                                                           | The lab a user acts for                                                              | `User.organizationId`                                                                           | New wire field `labId` on `PublicUser` (the one addition to that type; 16.4)                         |
| `password`, `failedLogins`, `lockedUntil`                                                      | Credentials and lockout state                                                        | `User.passwordHash`, `failedLoginCount`, `lockedUntil`                                          | Never returned (`PublicUser` omits them)                                                             |
| `mustChangePassword`                                                                           | Account still uses a password somebody else chose                                    | `User.mustChangePassword` (5.6)                                                                 | `mustChangePassword`                                                                                 |
| `preferences.toothNumbering`                                                                   | Display preference                                                                   | `User.toothNumbering`                                                                           | `preferences: { toothNumbering }`                                                                    |

Consequences to keep in mind:

1. **One name, two places.** In the mock the admin's `firstName` _is_ the lab name, and three screens edit it ("My profile", "Lab details", platform "Manage Lab"). Phase 1 keeps that behaviour: for the owner of a lab, `User.name` and `Organization.name` are written together in one transaction by a single service method, and the profile of a lab admin returns the organisation name as `firstName`. This is the only duplicated attribute; it exists so the two can diverge later without a migration (open question 12).
2. **Employees have no address.** The mock ignores address fields for accounts with a `createId`. The server writes address fields to the organisation and accepts them only from admin roles.
3. **Seats** are the users of the organisation with an employee role (mock: users whose `createId` is the lab). Inactive employees still count, as in the mock (`countSeats`).
4. **Sign-in of a deactivated lab.** `Organization.status = INACTIVE` blocks every user of the organisation and excludes a service lab from assignment.

---

## 4. Database

PostgreSQL, accessed only through Prisma. One database, one schema (`public`).

### 4.1 Conventions

| Topic              | Rule                                                                                                                                                                                                                                    |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Identifiers        | Models in PascalCase, columns in camelCase (Prisma defaults, no `@map`). Raw SQL must quote identifiers (`"Order"."orderNumber"`).                                                                                                      |
| Primary keys       | `String @id @default(uuid(7)) @db.Uuid`: time-ordered UUIDs generated by Prisma Client. The frontend treats ids as opaque strings.                                                                                                      |
| Display numbers    | `orderNumber`, `patientNo`, `invoiceNo`, `User.displayNo`, `Organization.displayNo` are `Int @unique @default(autoincrement())`, i.e. PostgreSQL sequences. Gaps are possible after a rolled-back transaction and are acceptable.       |
| Money              | `Int` minor units (cents) in columns ending in `Cents`, plus a `Currency` column. No floats, no `Decimal`.                                                                                                                              |
| Timestamps         | `DateTime @db.Timestamptz(3)`, UTC. Calendar days (`dueDate`, `dateOfBirth`) are `@db.Date`.                                                                                                                                            |
| Enums              | Enum values equal the wire strings wherever those are valid identifiers (`clientAdmin`, `rush`, `status_changed`). The one exception is `OrderStatus.IN_PROCESS`, sent as `"IN PROCESS"`. No `@map` on enum values.                     |
| Optional text      | Wire types use `""` for "empty"; text columns are `NOT NULL DEFAULT ''` to match. Optional dates and enums are nullable and serialised as `""` (`Patient.dateOfBirth`, `Patient.gender`) or `null` (timestamps), as the wire types say. |
| Soft delete        | `deletedAt` on `Organization`, `User`, `Patient`, `Dentist`, `OrderFile`. Everything else is either immutable (events, audit), cascades with its parent, or is hard-deleted (`Specification`, tokens).                                  |
| Foreign keys       | Every foreign key has an index. `onDelete` is `Restrict` wherever history must survive (orders, payments), `Cascade` for owned children, `SetNull` for optional actor references.                                                       |
| Updated timestamps | `@updatedAt` everywhere except `Order.updatedAt`, which the service sets explicitly (see the comment in the schema and 9.1).                                                                                                            |

### 4.2 Wire mapping

Field-level mapping is given as `Wire:` comments in the schema. The order is the only resource whose wire shape differs structurally:

| Wire field (`Order` in `src/types/order.ts`)                                                      | Source                                                                                                                                                                                                                                                                                                                                              |
| ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `_id`                                                                                             | `Order.id`                                                                                                                                                                                                                                                                                                                                          |
| `orderId`                                                                                         | `Order.orderNumber`                                                                                                                                                                                                                                                                                                                                 |
| `status`                                                                                          | `Order.status`, with `IN_PROCESS` written as `"IN PROCESS"`                                                                                                                                                                                                                                                                                         |
| `createdAt`, `updatedAt`, `priority`, `deliveredAt`, `completedAt`, `cancelledAt`, `cancelReason` | Columns of the same name                                                                                                                                                                                                                                                                                                                            |
| `userId`, `userName`                                                                              | `createdById`, `createdByRole`                                                                                                                                                                                                                                                                                                                      |
| `labId`, `serviceId`                                                                              | `clientOrgId`, `serviceOrgId`                                                                                                                                                                                                                                                                                                                       |
| `patientId`, `dentistId`                                                                          | Same columns; `""` for service roles                                                                                                                                                                                                                                                                                                                |
| `prescriptionDetails`                                                                             | `{ doctorName: dentist.name, patientFirstName: patient.firstName, patientLastName: patient.lastName }`, read through the relations. The mock stores copies and rewrites them when a patient or dentist is renamed; joining gives the same result without the copies.                                                                                |
| `prescriptionComments`                                                                            | `prescriptionComments`                                                                                                                                                                                                                                                                                                                              |
| `labSpecification`, `labDescription`                                                              | `specificationTitle`, `specificationDescription` (copies)                                                                                                                                                                                                                                                                                           |
| `files[]`                                                                                         | `OrderFile` rows of the order that are not deleted: `{ id, name, size: sizeBytes, type: mimeType, kind }`                                                                                                                                                                                                                                           |
| `dueDate`                                                                                         | `dueDate` formatted `yyyy-MM-dd`                                                                                                                                                                                                                                                                                                                    |
| `shipping`                                                                                        | `{ method: shippingMethod, carrier: shippingCarrier, trackingNumber, shippedAt }`                                                                                                                                                                                                                                                                   |
| `paymentInfo`                                                                                     | `{ subtotal: subtotalCents, rushFee: rushFeeCents, amount: totalCents, currency }` from the order; `{ email: payerEmail, last4: cardLast4, transactionId: stripePaymentIntentId, paidAt }` from `Payment`; `{ refundId, refundedAt }` from the newest `Refund` (`stripeRefundId` once known, else the refund's id; `createdAt`), `null` without one |
| `payout`                                                                                          | `{ status, paidAt }` of the `Payout` row; `{ status: "unpaid", paidAt: null }` when there is none                                                                                                                                                                                                                                                   |
| `serviceDetails[]`                                                                                | `OrderItem` rows ordered by `position`: `{ teethName: targetCode, productId, serviceName: productKey, productName, unitPrice: unitPriceCents, detailForm, serviceType, brand_type: brandType, note }`                                                                                                                                               |
| `crownAndBridged[]`                                                                               | For each item with a `CrownBridgeDetail`: `{ index: position, teethName: targetCode, ...data }`                                                                                                                                                                                                                                                     |
| `dentalImplant[]`                                                                                 | For each item with an `ImplantDetail`: `{ index: position, teethName: targetCode, ...data }`                                                                                                                                                                                                                                                        |

Other resources: `Message.orderId`, `OrderEvent.orderId` and `Notification.orderId` on the wire are the order **number**; the rows reference `Order.id`, so the list queries select `order: { select: { orderNumber: true } }` in the same query.

### 4.3 `schema.prisma`

```prisma
// DentalLab API - database schema.
// Naming: models PascalCase, columns camelCase (Prisma defaults, no @map), so raw SQL must quote identifiers.
// Money: integer minor units (cents). Timestamps: timestamptz(3), always UTC. Calendar days: date.

generator client {
  provider = "prisma-client"
  output   = "../src/generated/prisma"
}

datasource db {
  provider = "postgresql"
}

// ───────────────────────────── Enums ─────────────────────────────

enum OrganizationType {
  PLATFORM
  CLIENT_LAB
  SERVICE_LAB
}

/// Values are the exact strings of `USER_ROLES` in the frontend.
enum UserRole {
  admin
  employee
  clientAdmin
  clientEmployee
  serviceAdmin
  serviceEmployee
}

enum AccountStatus {
  ACTIVE
  INACTIVE
}

enum ToothNumbering {
  fdi
  universal
  palmer
}

/// `IN_PROCESS` is serialised as "IN PROCESS" (with a space) on the wire.
enum OrderStatus {
  ASSIGNED
  IN_PROCESS
  PENDING
  DELIVERED
  COMPLETED
  CANCELLED
}

enum OrderPriority {
  standard
  rush
}

enum ShippingMethod {
  courier
  pickup
  digital
}

enum ProductCategory {
  fixed
  implant
  removable
  appliance
}

enum ProductUnit {
  tooth
  arch
}

enum DetailForm {
  crownBridge
  implant
  none
}

enum Gender {
  female
  male
  other
}

enum FileKind {
  prescription
  scan
  photo
  other
}

enum FileStatus {
  PENDING
  UPLOADED
  CLEAN
  INFECTED
  DELETED
}

enum OrderEventType {
  created
  status_changed
  details_updated
  shipped
  cancelled
  auto_completed
  payout_updated
}

enum NotificationType {
  order_created
  status_changed
  message
  order_cancelled
}

enum PayoutStatus {
  unpaid
  paid
}

enum PayoutMethod {
  MANUAL
  STRIPE_CONNECT
}

enum Currency {
  USD
  CAD
  EUR
  GBP
}

enum CheckoutStatus {
  PENDING
  COMPLETED
  FAILED
  EXPIRED
}

enum PaymentStatus {
  SUCCEEDED
  PARTIALLY_REFUNDED
  REFUNDED
}

enum RefundStatus {
  PENDING
  SUCCEEDED
  FAILED
}

enum SubscriptionStatus {
  ACTIVE
  INCOMPLETE
  PAST_DUE
  CANCELED
}

enum InvoiceStatus {
  OPEN
  PAID
  VOID
  UNCOLLECTIBLE
}

enum WebhookEventStatus {
  RECEIVED
  PROCESSED
  FAILED
}

// ─────────────────────── Tenancy and identity ───────────────────────

/// The platform operator, a client lab or a service lab. Replaces the mock's "lab account".
model Organization {
  id                     String           @id @default(uuid(7)) @db.Uuid
  /// Human readable number shown in the "Manage Lab" table (wire: `userId` of a lab).
  displayNo              Int              @unique @default(autoincrement())
  type                   OrganizationType
  name                   String
  country                String           @default("")
  stateName              String           @default("")
  city                   String           @default("")
  zipCode                String           @default("")
  /// IANA zone used for "today" and calendar months of this organisation.
  timeZone               String           @default("UTC")
  /// Orders a service lab can work on at once. Null for other types and for "not set".
  capacity               Int?
  status                 AccountStatus    @default(ACTIVE)
  /// The lab admin (clientAdmin / serviceAdmin) or the first platform admin.
  ownerId                String?          @unique @db.Uuid
  stripeCustomerId       String?          @unique
  stripeConnectAccountId String?          @unique
  createdAt              DateTime         @default(now()) @db.Timestamptz(3)
  updatedAt              DateTime         @updatedAt @db.Timestamptz(3)
  deletedAt              DateTime?        @db.Timestamptz(3)

  owner            User?             @relation("OrganizationOwner", fields: [ownerId], references: [id], onDelete: SetNull)
  users            User[]            @relation("OrganizationUsers")
  invitations      Invitation[]
  patients         Patient[]
  dentists         Dentist[]
  specifications   Specification[]
  clientOrders     Order[]           @relation("ClientOrders")
  serviceOrders    Order[]           @relation("ServiceOrders")
  files            OrderFile[]
  checkoutSessions CheckoutSession[]
  payments         Payment[]
  payouts          Payout[]
  subscription     Subscription?
  invoices         Invoice[]
  auditLogs        AuditLog[]

  @@index([type, status])
  @@index([deletedAt])
}

model User {
  id                  String         @id @default(uuid(7)) @db.Uuid
  /// Human readable number shown in the "Manage Employee" table (wire: `userId`).
  displayNo           Int            @unique @default(autoincrement())
  organizationId      String         @db.Uuid
  role                UserRole
  /// Wire: `firstName`.
  name                String
  /// Stored trimmed and lower-cased. Wire: `emailAddress`.
  email               String         @unique
  contactNumber       String         @default("")
  status              AccountStatus  @default(ACTIVE)
  /// argon2id PHC string. Null until an invitation has been accepted.
  passwordHash        String?
  passwordChangedAt   DateTime?      @db.Timestamptz(3)
  mustChangePassword  Boolean        @default(false)
  emailVerifiedAt     DateTime?      @db.Timestamptz(3)
  failedLoginCount    Int            @default(0)
  lockedUntil         DateTime?      @db.Timestamptz(3)
  lastLoginAt         DateTime?      @db.Timestamptz(3)
  toothNumbering      ToothNumbering @default(fdi)
  /// TOTP secret, encrypted with FIELD_ENCRYPTION_KEY. Null when 2FA is off.
  totpSecretEncrypted String?
  totpEnabledAt       DateTime?      @db.Timestamptz(3)
  /// The admin who created or invited this account (wire: `createId`).
  createdById         String?        @db.Uuid
  createdAt           DateTime       @default(now()) @db.Timestamptz(3)
  updatedAt           DateTime       @updatedAt @db.Timestamptz(3)
  deletedAt           DateTime?      @db.Timestamptz(3)

  organization            Organization             @relation("OrganizationUsers", fields: [organizationId], references: [id], onDelete: Restrict)
  ownedOrganization       Organization?            @relation("OrganizationOwner")
  createdBy               User?                    @relation("UserCreatedBy", fields: [createdById], references: [id], onDelete: SetNull)
  createdUsers            User[]                   @relation("UserCreatedBy")
  sessions                Session[]
  passwordResetTokens     PasswordResetToken[]
  emailVerificationTokens EmailVerificationToken[]
  recoveryCodes           TotpRecoveryCode[]
  invitation              Invitation?              @relation("InvitationUser")
  sentInvitations         Invitation[]             @relation("InvitationInviter")
  specifications          Specification[]
  createdOrders           Order[]
  uploadedFiles           OrderFile[]
  messages                Message[]
  orderEvents             OrderEvent[]
  notifications           Notification[]
  checkoutSessions        CheckoutSession[]
  requestedRefunds        Refund[]
  markedPayouts           Payout[]
  settingsUpdates         Setting[]
  idempotencyKeys         IdempotencyKey[]
  auditLogs               AuditLog[]

  @@index([organizationId, role])
  @@index([createdById])
  @@index([status])
}

/// Server-side session. The cookie holds an opaque token; only its SHA-256 is stored.
model Session {
  id            String    @id @default(uuid(7)) @db.Uuid
  userId        String    @db.Uuid
  tokenHash     String    @unique
  createdAt     DateTime  @default(now()) @db.Timestamptz(3)
  lastSeenAt    DateTime  @default(now()) @db.Timestamptz(3)
  /// Absolute expiry: 12 hours after sign-in.
  expiresAt     DateTime  @db.Timestamptz(3)
  revokedAt     DateTime? @db.Timestamptz(3)
  /// Set once the second factor was passed; null for accounts without 2FA.
  mfaVerifiedAt DateTime? @db.Timestamptz(3)
  ip            String?
  userAgent     String?

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@index([expiresAt])
}

model PasswordResetToken {
  id        String    @id @default(uuid(7)) @db.Uuid
  userId    String    @db.Uuid
  /// SHA-256 of the token sent by email.
  tokenHash String    @unique
  /// 30 minutes after creation.
  expiresAt DateTime  @db.Timestamptz(3)
  usedAt    DateTime? @db.Timestamptz(3)
  createdAt DateTime  @default(now()) @db.Timestamptz(3)
  ip        String?

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@index([expiresAt])
}

model EmailVerificationToken {
  id        String    @id @default(uuid(7)) @db.Uuid
  userId    String    @db.Uuid
  tokenHash String    @unique
  expiresAt DateTime  @db.Timestamptz(3)
  usedAt    DateTime? @db.Timestamptz(3)
  createdAt DateTime  @default(now()) @db.Timestamptz(3)

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@index([expiresAt])
}

model TotpRecoveryCode {
  id        String    @id @default(uuid(7)) @db.Uuid
  userId    String    @db.Uuid
  /// argon2id hash of a one-time recovery code.
  codeHash  String
  usedAt    DateTime? @db.Timestamptz(3)
  createdAt DateTime  @default(now()) @db.Timestamptz(3)

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
}

/// Replaces the mock's temporary password: the invited person sets a password through a one-time link.
model Invitation {
  id             String    @id @default(uuid(7)) @db.Uuid
  organizationId String    @db.Uuid
  /// The account created for the invitee; it has no password until `acceptedAt`.
  userId         String    @unique @db.Uuid
  invitedById    String?   @db.Uuid
  tokenHash      String    @unique
  /// 7 days after the last (re)send.
  expiresAt      DateTime  @db.Timestamptz(3)
  acceptedAt     DateTime? @db.Timestamptz(3)
  revokedAt      DateTime? @db.Timestamptz(3)
  sentCount      Int       @default(1)
  createdAt      DateTime  @default(now()) @db.Timestamptz(3)
  updatedAt      DateTime  @updatedAt @db.Timestamptz(3)

  organization Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  user         User         @relation("InvitationUser", fields: [userId], references: [id], onDelete: Cascade)
  invitedBy    User?        @relation("InvitationInviter", fields: [invitedById], references: [id], onDelete: SetNull)

  @@index([organizationId])
  @@index([invitedById])
  @@index([expiresAt])
}

// ───────────────────────────── Catalogue ─────────────────────────────

/// A service the platform sells. Never deleted, only switched off.
model Product {
  id             String          @id @default(uuid(7)) @db.Uuid
  /// Stable slug, e.g. `night-guard`. Set at creation and never changed.
  key            String          @unique
  name           String
  /// Trimmed, lower-cased `name`; enforces case-insensitive uniqueness.
  nameKey        String          @unique
  category       ProductCategory
  unit           ProductUnit
  unitPriceCents Int
  /// Working days at standard priority.
  turnaroundDays Int
  detailForm     DetailForm      @default(none)
  active         Boolean         @default(true)
  createdAt      DateTime        @default(now()) @db.Timestamptz(3)
  updatedAt      DateTime        @updatedAt @db.Timestamptz(3)

  orderItems OrderItem[]

  @@index([active, name])
}

// ─────────────────────── Client-lab master data ───────────────────────

/// PHI. Belongs to the organisation that places orders for the patient.
model Patient {
  id             String    @id @default(uuid(7)) @db.Uuid
  patientNo      Int       @unique @default(autoincrement())
  organizationId String    @db.Uuid
  firstName      String
  lastName       String
  dateOfBirth    DateTime? @db.Date
  gender         Gender?
  notes          String    @default("")
  createdAt      DateTime  @default(now()) @db.Timestamptz(3)
  updatedAt      DateTime  @updatedAt @db.Timestamptz(3)
  /// Set when the record was anonymised on request; names are overwritten at the same time.
  deletedAt      DateTime? @db.Timestamptz(3)

  organization Organization @relation(fields: [organizationId], references: [id], onDelete: Restrict)
  orders       Order[]

  @@index([organizationId, lastName, firstName])
}

model Dentist {
  id             String    @id @default(uuid(7)) @db.Uuid
  organizationId String    @db.Uuid
  name           String
  clinicName     String    @default("")
  contactNumber  String    @default("")
  /// Wire: `emailAddress`.
  email          String    @default("")
  licenseNumber  String    @default("")
  createdAt      DateTime  @default(now()) @db.Timestamptz(3)
  updatedAt      DateTime  @updatedAt @db.Timestamptz(3)
  deletedAt      DateTime? @db.Timestamptz(3)

  organization Organization @relation(fields: [organizationId], references: [id], onDelete: Restrict)
  orders       Order[]

  @@index([organizationId, name])
}

/// A reusable instruction text of a lab. Orders copy title and description, so rows can be deleted.
model Specification {
  id             String   @id @default(uuid(7)) @db.Uuid
  organizationId String   @db.Uuid
  title          String
  /// Lower-cased `title`; unique per organisation.
  titleKey       String
  description    String
  /// Wire: `userId`.
  authorId       String?  @db.Uuid
  /// Role of the author when it was written (wire: `userName`).
  authorRole     UserRole
  createdAt      DateTime @default(now()) @db.Timestamptz(3)
  updatedAt      DateTime @updatedAt @db.Timestamptz(3)

  organization Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  author       User?        @relation(fields: [authorId], references: [id], onDelete: SetNull)
  orders       Order[]

  @@unique([organizationId, titleKey])
  @@index([authorId])
}

// ───────────────────────────── Orders ─────────────────────────────

model Order {
  id                       String         @id @default(uuid(7)) @db.Uuid
  /// Human readable number used in URLs (wire: `orderId`). The sequence starts at 1001.
  orderNumber              Int            @unique @default(autoincrement())
  status                   OrderStatus    @default(ASSIGNED)
  /// Organisation that placed and owns the order (wire: `labId`). May be the platform itself.
  clientOrgId              String         @db.Uuid
  /// Service lab the order is assigned to (wire: `serviceId`).
  serviceOrgId             String         @db.Uuid
  /// Wire: `userId`.
  createdById              String         @db.Uuid
  /// Role of the creator at the time of ordering (wire: `userName`).
  createdByRole            UserRole
  patientId                String         @db.Uuid
  dentistId                String         @db.Uuid
  prescriptionComments     String         @default("")
  specificationId          String?        @db.Uuid
  /// Copies taken when the order was placed (wire: `labSpecification`, `labDescription`).
  specificationTitle       String         @default("")
  specificationDescription String         @default("")
  dueDate                  DateTime       @db.Date
  priority                 OrderPriority  @default(standard)
  shippingMethod           ShippingMethod
  shippingCarrier          String         @default("")
  trackingNumber           String         @default("")
  shippedAt                DateTime?      @db.Timestamptz(3)
  subtotalCents            Int
  rushFeeCents             Int            @default(0)
  totalCents               Int
  /// The rush surcharge setting that applied when the order was priced.
  rushFeePercent           Int            @default(0)
  currency                 Currency
  /// Set on delivery. Kept when the delivery is accepted or auto-completed; cleared when it is declined or the order is cancelled.
  deliveredAt              DateTime?      @db.Timestamptz(3)
  /// `deliveredAt` + `Setting.autoCompleteHours`; null unless DELIVERED.
  autoCompleteAt           DateTime?      @db.Timestamptz(3)
  completedAt              DateTime?      @db.Timestamptz(3)
  cancelledAt              DateTime?      @db.Timestamptz(3)
  cancelReason             String         @default("")
  /// Role of the sender of the newest chat message; null while the chat is empty.
  lastMessageRole          UserRole?
  /// True once a clientAdmin or clientEmployee has written in the chat.
  clientHasMessaged        Boolean        @default(false)
  checkoutSessionId        String?        @unique @db.Uuid
  createdAt                DateTime       @default(now()) @db.Timestamptz(3)
  /// Set by the service on status, detail and cancel changes only. Deliberately not `@updatedAt`.
  updatedAt                DateTime       @default(now()) @db.Timestamptz(3)

  clientOrg       Organization     @relation("ClientOrders", fields: [clientOrgId], references: [id], onDelete: Restrict)
  serviceOrg      Organization     @relation("ServiceOrders", fields: [serviceOrgId], references: [id], onDelete: Restrict)
  createdBy       User             @relation(fields: [createdById], references: [id], onDelete: Restrict)
  patient         Patient          @relation(fields: [patientId], references: [id], onDelete: Restrict)
  dentist         Dentist          @relation(fields: [dentistId], references: [id], onDelete: Restrict)
  specification   Specification?   @relation(fields: [specificationId], references: [id], onDelete: SetNull)
  checkoutSession CheckoutSession? @relation(fields: [checkoutSessionId], references: [id], onDelete: SetNull)
  items           OrderItem[]
  files           OrderFile[]
  messages        Message[]
  events          OrderEvent[]
  notifications   Notification[]
  payment         Payment?
  refunds         Refund[]
  payout          Payout?

  @@index([clientOrgId, status, updatedAt])
  @@index([clientOrgId, createdAt])
  @@index([serviceOrgId, status, updatedAt])
  @@index([status, autoCompleteAt])
  @@index([status, completedAt])
  @@index([patientId, createdAt])
  @@index([dentistId])
  @@index([createdById])
  @@index([specificationId])
  @@index([dueDate])
}

/// One ordered service for one tooth or one arch (wire: `serviceDetails[]`).
model OrderItem {
  id             String     @id @default(uuid(7)) @db.Uuid
  orderId        String     @db.Uuid
  /// Index in `serviceDetails`; also the `index` of the item's detail forms.
  position       Int
  /// ISO 3950 code: tooth 11-48, or arch 1 (upper) / 2 (lower). Wire: `teethName`.
  targetCode     Int
  productId      String     @db.Uuid
  /// Catalogue snapshots taken when the order was placed (wire: `serviceName`, `productName`, `unitPrice`, `detailForm`).
  productKey     String
  productName    String
  unitPriceCents Int
  detailForm     DetailForm
  /// Restoration type; empty for products without one.
  serviceType    String     @default("")
  /// Brand or material (wire: `brand_type`).
  brandType      String     @default("")
  note           String     @default("")

  order             Order              @relation(fields: [orderId], references: [id], onDelete: Cascade)
  product           Product            @relation(fields: [productId], references: [id], onDelete: Restrict)
  crownBridgeDetail CrownBridgeDetail?
  implantDetail     ImplantDetail?

  @@unique([orderId, targetCode])
  @@unique([orderId, position])
  @@index([productId])
}

/// Optional crown and bridge answers of one item (wire: `crownAndBridged[]`).
model CrownBridgeDetail {
  id            String   @id @default(uuid(7)) @db.Uuid
  orderItemId   String   @unique @db.Uuid
  /// Version of the validation schema `data` was accepted with.
  schemaVersion Int      @default(1)
  /// Validated object: the wire entry without `index` and `teethName`; blank answers are not stored.
  data          Json
  createdAt     DateTime @default(now()) @db.Timestamptz(3)
  updatedAt     DateTime @updatedAt @db.Timestamptz(3)

  orderItem OrderItem @relation(fields: [orderItemId], references: [id], onDelete: Cascade)
}

/// Optional implant answers of one item (wire: `dentalImplant[]`).
model ImplantDetail {
  id            String   @id @default(uuid(7)) @db.Uuid
  orderItemId   String   @unique @db.Uuid
  schemaVersion Int      @default(1)
  data          Json
  createdAt     DateTime @default(now()) @db.Timestamptz(3)
  updatedAt     DateTime @updatedAt @db.Timestamptz(3)

  orderItem OrderItem @relation(fields: [orderItemId], references: [id], onDelete: Cascade)
}

/// A file in object storage, attached to an order or to one chat message.
model OrderFile {
  id             String     @id @default(uuid(7)) @db.Uuid
  /// Organisation of the uploader.
  organizationId String     @db.Uuid
  uploadedById   String?    @db.Uuid
  orderId        String?    @db.Uuid
  messageId      String?    @unique @db.Uuid
  kind           FileKind
  /// Original file name as shown to users. Never used as a storage path.
  name           String
  sizeBytes      Int
  /// Wire: `type`. Empty when the browser could not tell.
  mimeType       String     @default("")
  storageKey     String     @unique
  /// Multipart upload id of the object store while `status` is PENDING.
  uploadId       String?
  sha256         String?
  status         FileStatus @default(PENDING)
  scannedAt      DateTime?  @db.Timestamptz(3)
  createdAt      DateTime   @default(now()) @db.Timestamptz(3)
  /// When the file was linked to an order or a message. Unattached files are cleaned up.
  attachedAt     DateTime?  @db.Timestamptz(3)
  deletedAt      DateTime?  @db.Timestamptz(3)

  organization Organization @relation(fields: [organizationId], references: [id], onDelete: Restrict)
  uploadedBy   User?        @relation(fields: [uploadedById], references: [id], onDelete: SetNull)
  order        Order?       @relation(fields: [orderId], references: [id], onDelete: Restrict)
  message      Message?     @relation(fields: [messageId], references: [id], onDelete: Restrict)

  @@index([orderId])
  @@index([organizationId])
  @@index([uploadedById])
  @@index([status, createdAt])
}

model Message {
  id         String   @id @default(uuid(7)) @db.Uuid
  orderId    String   @db.Uuid
  /// Wire: `sender`.
  senderId   String   @db.Uuid
  /// Role of the sender when the message was written (wire: `senderName`).
  senderRole UserRole
  /// Wire: `message`. May be empty when a file is attached.
  body       String
  createdAt  DateTime @default(now()) @db.Timestamptz(3)

  order      Order      @relation(fields: [orderId], references: [id], onDelete: Cascade)
  sender     User       @relation(fields: [senderId], references: [id], onDelete: Restrict)
  attachment OrderFile?

  @@index([orderId, createdAt])
  @@index([senderId])
}

/// Append-only activity log of an order. Rows are never updated or deleted.
model OrderEvent {
  id         String         @id @default(uuid(7)) @db.Uuid
  orderId    String         @db.Uuid
  type       OrderEventType
  /// Null for the system.
  actorId    String?        @db.Uuid
  actorRole  UserRole?
  fromStatus OrderStatus?
  toStatus   OrderStatus?
  note       String?
  createdAt  DateTime       @default(now()) @db.Timestamptz(3)

  order Order @relation(fields: [orderId], references: [id], onDelete: Cascade)
  actor User? @relation(fields: [actorId], references: [id], onDelete: SetNull)

  @@index([orderId, createdAt])
  @@index([actorId])
}

model Notification {
  id        String           @id @default(uuid(7)) @db.Uuid
  userId    String           @db.Uuid
  type      NotificationType
  orderId   String           @db.Uuid
  title     String
  /// Must never contain patient or dentist names: service labs read it too.
  body      String
  readAt    DateTime?        @db.Timestamptz(3)
  createdAt DateTime         @default(now()) @db.Timestamptz(3)

  user  User  @relation(fields: [userId], references: [id], onDelete: Cascade)
  order Order @relation(fields: [orderId], references: [id], onDelete: Cascade)

  @@index([userId, createdAt])
  @@index([userId, readAt])
  @@index([orderId])
}

// ───────────────────────────── Payments ─────────────────────────────

/// A validated order draft waiting for its payment. Becomes an order when Stripe confirms the charge.
model CheckoutSession {
  id                    String         @id @default(uuid(7)) @db.Uuid
  organizationId        String         @db.Uuid
  userId                String         @db.Uuid
  status                CheckoutStatus @default(PENDING)
  /// `{ draft, items }`: the validated order draft and the catalogue snapshot of its items
  /// (product key, name, unit price, detail form) taken when the session was created.
  draft                 Json
  subtotalCents         Int
  rushFeeCents          Int
  totalCents            Int
  rushFeePercent        Int
  currency              Currency
  stripePaymentIntentId String?        @unique
  /// Error code explaining a FAILED session, e.g. NO_CAPACITY.
  failureCode           String?
  expiresAt             DateTime       @db.Timestamptz(3)
  completedAt           DateTime?      @db.Timestamptz(3)
  createdAt             DateTime       @default(now()) @db.Timestamptz(3)
  updatedAt             DateTime       @updatedAt @db.Timestamptz(3)

  organization Organization @relation(fields: [organizationId], references: [id], onDelete: Restrict)
  user         User         @relation(fields: [userId], references: [id], onDelete: Restrict)
  order        Order?
  payment      Payment?

  @@index([organizationId, createdAt])
  @@index([userId])
  @@index([status, expiresAt])
}

/// The charge for one order (wire: `paymentInfo`).
model Payment {
  id                    String        @id @default(uuid(7)) @db.Uuid
  /// Paying organisation (the client lab).
  organizationId        String        @db.Uuid
  orderId               String?       @unique @db.Uuid
  checkoutSessionId     String        @unique @db.Uuid
  stripePaymentIntentId String        @unique
  stripeChargeId        String?       @unique
  amountCents           Int
  refundedCents         Int           @default(0)
  currency              Currency
  status                PaymentStatus @default(SUCCEEDED)
  /// Wire: `email`.
  payerEmail            String
  cardBrand             String        @default("")
  /// Wire: `last4`. The only card data the API ever stores.
  cardLast4             String        @default("")
  paidAt                DateTime      @db.Timestamptz(3)
  createdAt             DateTime      @default(now()) @db.Timestamptz(3)
  updatedAt             DateTime      @updatedAt @db.Timestamptz(3)

  organization    Organization    @relation(fields: [organizationId], references: [id], onDelete: Restrict)
  order           Order?          @relation(fields: [orderId], references: [id], onDelete: Restrict)
  checkoutSession CheckoutSession @relation(fields: [checkoutSessionId], references: [id], onDelete: Restrict)
  refunds         Refund[]

  @@index([organizationId, paidAt])
}

model Refund {
  id             String       @id @default(uuid(7)) @db.Uuid
  paymentId      String       @db.Uuid
  orderId        String?      @db.Uuid
  amountCents    Int
  currency       Currency
  reason         String       @default("")
  status         RefundStatus @default(PENDING)
  /// Wire: `paymentInfo.refundId`.
  stripeRefundId String?      @unique
  failureReason  String?
  /// Null for refunds issued by the system (an order that could not be created after payment).
  requestedById  String?      @db.Uuid
  createdAt      DateTime     @default(now()) @db.Timestamptz(3)
  updatedAt      DateTime     @updatedAt @db.Timestamptz(3)

  payment     Payment @relation(fields: [paymentId], references: [id], onDelete: Restrict)
  order       Order?  @relation(fields: [orderId], references: [id], onDelete: Restrict)
  requestedBy User?   @relation(fields: [requestedById], references: [id], onDelete: SetNull)

  @@index([paymentId])
  @@index([orderId])
  @@index([requestedById])
  @@index([status, createdAt])
}

/// Whether the service lab has been paid for a completed order (wire: `payout`). Created when an order completes.
model Payout {
  id               String       @id @default(uuid(7)) @db.Uuid
  orderId          String       @unique @db.Uuid
  serviceOrgId     String       @db.Uuid
  status           PayoutStatus @default(unpaid)
  method           PayoutMethod @default(MANUAL)
  /// What the service lab earns for the order. Null until the product owner defines the rule.
  amountCents      Int?
  currency         Currency
  paidAt           DateTime?    @db.Timestamptz(3)
  markedById       String?      @db.Uuid
  stripeTransferId String?      @unique
  note             String       @default("")
  createdAt        DateTime     @default(now()) @db.Timestamptz(3)
  updatedAt        DateTime     @updatedAt @db.Timestamptz(3)

  order      Order        @relation(fields: [orderId], references: [id], onDelete: Restrict)
  serviceOrg Organization @relation(fields: [serviceOrgId], references: [id], onDelete: Restrict)
  markedBy   User?        @relation(fields: [markedById], references: [id], onDelete: SetNull)

  @@index([serviceOrgId, status])
  @@index([markedById])
  @@index([status, paidAt])
}

// ───────────────────────── Subscription billing ─────────────────────────

model Plan {
  id                String   @id @default(uuid(7)) @db.Uuid
  /// Wire: `id` (`starter`, `pro`, `enterprise`).
  key               String   @unique
  name              String
  description       String   @default("")
  monthlyPriceCents Int
  currency          Currency @default(USD)
  /// Employee accounts allowed; null means unlimited.
  seats             Int?
  /// Orders per calendar month; null means unlimited.
  ordersPerMonth    Int?
  features          String[]
  stripePriceId     String?  @unique
  active            Boolean  @default(true)
  sortOrder         Int      @default(0)
  createdAt         DateTime @default(now()) @db.Timestamptz(3)
  updatedAt         DateTime @updatedAt @db.Timestamptz(3)

  subscriptions Subscription[]
  invoices      Invoice[]
}

/// Every lab has exactly one. The platform organisation has none.
model Subscription {
  id                   String             @id @default(uuid(7)) @db.Uuid
  organizationId       String             @unique @db.Uuid
  planId               String             @db.Uuid
  status               SubscriptionStatus @default(ACTIVE)
  startedAt            DateTime           @default(now()) @db.Timestamptz(3)
  currentPeriodStart   DateTime           @db.Timestamptz(3)
  currentPeriodEnd     DateTime           @db.Timestamptz(3)
  cancelAtPeriodEnd    Boolean            @default(false)
  stripeSubscriptionId String?            @unique
  createdAt            DateTime           @default(now()) @db.Timestamptz(3)
  updatedAt            DateTime           @updatedAt @db.Timestamptz(3)

  organization Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  plan         Plan         @relation(fields: [planId], references: [id], onDelete: Restrict)
  invoices     Invoice[]

  @@index([planId])
  @@index([status, currentPeriodEnd])
}

model Invoice {
  id               String        @id @default(uuid(7)) @db.Uuid
  /// Human readable number; the sequence starts at 5001.
  invoiceNo        Int           @unique @default(autoincrement())
  organizationId   String        @db.Uuid
  subscriptionId   String?       @db.Uuid
  planId           String        @db.Uuid
  amountCents      Int
  currency         Currency
  cardLast4        String        @default("")
  periodStart      DateTime      @db.Timestamptz(3)
  periodEnd        DateTime      @db.Timestamptz(3)
  status           InvoiceStatus @default(PAID)
  stripeInvoiceId  String?       @unique
  hostedInvoiceUrl String?
  paidAt           DateTime?     @db.Timestamptz(3)
  createdAt        DateTime      @default(now()) @db.Timestamptz(3)

  organization Organization  @relation(fields: [organizationId], references: [id], onDelete: Restrict)
  subscription Subscription? @relation(fields: [subscriptionId], references: [id], onDelete: SetNull)
  plan         Plan          @relation(fields: [planId], references: [id], onDelete: Restrict)

  @@index([organizationId, createdAt])
  @@index([subscriptionId])
  @@index([planId])
}

// ───────────────────────── Platform and infrastructure ─────────────────────────

/// Singleton (id = 1): platform-wide rules edited by the platform admin.
model Setting {
  id                Int      @id @default(1)
  autoCompleteHours Int      @default(72)
  rushFeePercent    Int      @default(25)
  currency          Currency @default(USD)
  updatedById       String?  @db.Uuid
  updatedAt         DateTime @updatedAt @db.Timestamptz(3)

  updatedBy User? @relation(fields: [updatedById], references: [id], onDelete: SetNull)

  @@index([updatedById])
}

model NewsletterSubscriber {
  id             String    @id @default(uuid(7)) @db.Uuid
  /// Stored lower-cased.
  email          String    @unique
  /// Double opt-in: null until the link in the confirmation mail was opened.
  confirmedAt    DateTime? @db.Timestamptz(3)
  unsubscribedAt DateTime? @db.Timestamptz(3)
  createdAt      DateTime  @default(now()) @db.Timestamptz(3)
}

/// Who did what, when and from where. Append-only; never contains PHI values.
model AuditLog {
  id             String    @id @default(uuid(7)) @db.Uuid
  occurredAt     DateTime  @default(now()) @db.Timestamptz(3)
  actorId        String?   @db.Uuid
  actorRole      UserRole?
  organizationId String?   @db.Uuid
  /// Dotted verb, e.g. `auth.login`, `patient.read`, `order.cancel`.
  action         String
  entityType     String?
  entityId       String?
  requestId      String?
  ip             String?
  userAgent      String?
  /// Changed field names and non-sensitive context. No names, notes or message text.
  metadata       Json?

  actor        User?         @relation(fields: [actorId], references: [id], onDelete: SetNull)
  organization Organization? @relation(fields: [organizationId], references: [id], onDelete: SetNull)

  @@index([actorId, occurredAt])
  @@index([organizationId, occurredAt])
  @@index([entityType, entityId, occurredAt])
  @@index([action, occurredAt])
}

/// Stored responses of requests sent with an `Idempotency-Key` header.
model IdempotencyKey {
  id             String   @id @default(uuid(7)) @db.Uuid
  userId         String   @db.Uuid
  key            String
  /// HTTP method and route, e.g. `POST /checkout/sessions`.
  endpoint       String
  /// SHA-256 of the canonical request body; a different body with the same key is rejected.
  requestHash    String
  responseStatus Int?
  responseBody   Json?
  createdAt      DateTime @default(now()) @db.Timestamptz(3)
  /// 24 hours after creation.
  expiresAt      DateTime @db.Timestamptz(3)

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([userId, key])
  @@index([expiresAt])
}

/// Stripe webhook events already seen, for replay protection.
model WebhookEvent {
  /// The provider's event id, e.g. `evt_...`.
  id          String             @id
  provider    String             @default("stripe")
  type        String
  status      WebhookEventStatus @default(RECEIVED)
  attempts    Int                @default(0)
  lastError   String?
  receivedAt  DateTime           @default(now()) @db.Timestamptz(3)
  processedAt DateTime?          @db.Timestamptz(3)

  @@index([status, receivedAt])
}

/// Transactional outbox: side effects written in the same transaction as the change that caused them.
model OutboxEvent {
  id          String    @id @default(uuid(7)) @db.Uuid
  /// e.g. `order.created`, `order.status_changed`, `message.created`.
  topic       String
  payload     Json
  createdAt   DateTime  @default(now()) @db.Timestamptz(3)
  publishedAt DateTime? @db.Timestamptz(3)
  attempts    Int       @default(0)

  @@index([publishedAt, createdAt])
}
```

**Typed columns or JSONB for the detail forms.** `CrownBridgeDetail` has 39 optional answers (text, yes/no, four multi-select lists) and `ImplantDetail` 22 (`crownBridgeDetailSchema`, `dentalImplantDetailSchema` in `src/features/orders/schemas.ts`). They are stored as one validated `Json` (JSONB) object per item, not as columns, because:

- they are form answers that are written and read as a whole (`updateOrderDetails` replaces both lists) and are never filtered, sorted or joined on;
- they are sparse: the frontend drops blank answers before sending (`dropBlanks` in `src/features/orders/detail-fields.ts`), so most keys are absent;
- the forms are product content that changes with the option lists in `src/lib/constants/*`; typed columns would mean about 60 nullable columns and a migration for every form change;
- the wire keys are irregular (`brand_type`, `LengthOfCentralsMm`, `imagingmm`, `mm1`); storing the validated object keeps them byte-for-byte.

The cost is that PostgreSQL does not type-check the content. That is covered by validating with the zod schemas (in strict mode, unknown keys rejected) on every write, a `schemaVersion` column so that old rows can be migrated or read with the schema they were written with, and a check constraint that the value is a JSON object (4.7). If reporting on a field is needed later (for example shade statistics), add a generated column or an expression index for that field; no redesign is required. `CheckoutSession.draft` is JSONB for the same reason: it is the validated request body, kept until the payment is confirmed.

### 4.4 Entity relationships

Only the main tables and relations are drawn; token, audit and infrastructure tables hang off `User` and are omitted.

```mermaid
erDiagram
  Organization ||--o{ User : "has members"
  Organization |o--o| User : "owned by"
  Organization ||--o{ Patient : owns
  Organization ||--o{ Dentist : owns
  Organization ||--o{ Specification : owns
  Organization ||--o{ Order : "places (clientOrg)"
  Organization ||--o{ Order : "works on (serviceOrg)"
  Organization ||--o| Subscription : has
  Organization ||--o{ Invoice : billed
  Plan ||--o{ Subscription : "chosen by"
  Subscription ||--o{ Invoice : produces
  User ||--o{ Session : "signed in as"
  User ||--o| Invitation : "invited by"
  User ||--o{ Order : creates
  User ||--o{ Message : sends
  User ||--o{ Notification : receives
  Patient ||--o{ Order : "is treated in"
  Dentist ||--o{ Order : prescribes
  Specification |o--o{ Order : "copied into"
  Order ||--|{ OrderItem : contains
  Product ||--o{ OrderItem : "sold as"
  OrderItem ||--o| CrownBridgeDetail : details
  OrderItem ||--o| ImplantDetail : details
  Order ||--o{ OrderFile : attaches
  Order ||--o{ Message : discusses
  Message ||--o| OrderFile : attachment
  Order ||--o{ OrderEvent : logs
  Order ||--o{ Notification : "is about"
  CheckoutSession ||--o| Order : "becomes"
  CheckoutSession ||--o| Payment : "paid by"
  Order ||--o| Payment : "charged with"
  Payment ||--o{ Refund : refunded
  Order ||--o| Payout : "settled by"
```

### 4.5 Index rationale

| Index                                                                                                                         | Serves                                                                         |
| ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `User.email` (unique)                                                                                                         | Login lookup, duplicate check (`DUPLICATE_EMAIL`).                             |
| `User(organizationId, role)`                                                                                                  | Employee list, seat count, notification fan-out to an organisation's members.  |
| `Organization(type, status)`                                                                                                  | Candidate service labs for assignment; lab list filters.                       |
| `Session.tokenHash` (unique)                                                                                                  | Session lookup on every request.                                               |
| `Session(userId)`, `Session(expiresAt)`                                                                                       | Revoking all sessions of a user; expiry cleanup.                               |
| `*Token.tokenHash` (unique), `(expiresAt)`                                                                                    | Token redemption; cleanup.                                                     |
| `Product.key`, `Product.nameKey` (unique)                                                                                     | `DUPLICATE_KEY`; stable key.                                                   |
| `Product(active, name)`                                                                                                       | Catalogue list for non-admins.                                                 |
| `Patient(organizationId, lastName, firstName)`                                                                                | Patient list in the mock's sort order (`lastName`, then `firstName`).          |
| `Dentist(organizationId, name)`                                                                                               | Dentist list sorted by name.                                                   |
| `Specification(organizationId, titleKey)` (unique)                                                                            | `DUPLICATE_TITLE`; list per organisation.                                      |
| `Order.orderNumber` (unique)                                                                                                  | Every order route addresses the order by number.                               |
| `Order(clientOrgId, status, updatedAt)`                                                                                       | Client dashboard: status filter, sort by `updatedAt`.                          |
| `Order(clientOrgId, createdAt)`                                                                                               | Orders of the calendar month for the plan limit; analytics per month.          |
| `Order(serviceOrgId, status, updatedAt)`                                                                                      | Service dashboard; open-order count for capacity.                              |
| `Order(status, autoCompleteAt)`                                                                                               | Auto-complete sweeper (`status = DELIVERED AND autoCompleteAt <= now()`).      |
| `Order(status, completedAt)`                                                                                                  | Payout report (completed orders by period).                                    |
| `Order(patientId, createdAt)`                                                                                                 | A patient's case history, newest first.                                        |
| `Order(dueDate)`                                                                                                              | Overdue reports and reminders.                                                 |
| `OrderItem(orderId, targetCode)` (unique)                                                                                     | "Only one service per tooth or arch".                                          |
| `OrderItem(orderId, position)` (unique)                                                                                       | Stable item order; detail forms address items by position.                     |
| `Message(orderId, createdAt)`, `OrderEvent(orderId, createdAt)`                                                               | Chat and activity log, oldest first.                                           |
| `Notification(userId, createdAt)`, `(userId, readAt)`                                                                         | Newest notifications of a user; unread count; mark all read.                   |
| `OrderFile(status, createdAt)`                                                                                                | Cleanup of uploads that were never completed or attached; scan queue recovery. |
| `CheckoutSession(status, expiresAt)`                                                                                          | Expiring abandoned checkouts.                                                  |
| `Payment(organizationId, paidAt)`, `Invoice(organizationId, createdAt)`                                                       | Billing history.                                                               |
| `Refund(status, createdAt)`                                                                                                   | Retrying and reconciling pending refunds.                                      |
| `Payout(serviceOrgId, status)`, `(status, paidAt)`                                                                            | Payout report filters.                                                         |
| `Subscription(status, currentPeriodEnd)`                                                                                      | Period rollover job.                                                           |
| `AuditLog(actorId, occurredAt)`, `(organizationId, occurredAt)`, `(entityType, entityId, occurredAt)`, `(action, occurredAt)` | Access reviews: by person, by organisation, by record, by action.              |
| `IdempotencyKey(userId, key)` (unique), `(expiresAt)`                                                                         | Replay lookup; cleanup.                                                        |
| `OutboxEvent(publishedAt, createdAt)`                                                                                         | Relay picks unpublished events in order.                                       |
| Remaining single-column foreign-key indexes                                                                                   | Referential checks on delete and joins from the parent.                        |

Add when the data justifies it, through a migration: a trigram (`pg_trgm`) index on `Patient.firstName` / `lastName` for the dashboard search, and a partial index `ON "Order" ("autoCompleteAt") WHERE status = 'DELIVERED'` to replace the composite one.

### 4.6 Tenant isolation

Two mechanisms were considered:

|                                          | Query scoping in a Prisma Client extension                                                                                              | PostgreSQL row-level security (RLS)                                                                                                                                         |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| How                                      | `prisma.$extends({ query: ... })` adds the caller's tenant predicate to every operation on tenant-owned models                          | Policies per table read `current_setting('app.organization_id')`; every request runs in a transaction that sets it                                                          |
| Covers raw SQL and nested relation reads | No                                                                                                                                      | Yes                                                                                                                                                                         |
| Cost                                     | None at run time; one more thing to test                                                                                                | A transaction and a `set_config` round trip per request; a second database role; policies duplicate rules that also exist in TypeScript; background jobs need a bypass path |
| Fit for this domain                      | Good: visibility depends on role _and_ on two organisation columns (`clientOrgId`, `serviceOrgId`), which is one function in TypeScript | Possible, but the three-party order rule and the platform override make the policies long                                                                                   |

**Recommendation: query scoping in a Prisma Client extension, built per request, as the required mechanism from the first endpoint.** RLS is a later hardening step for the PHI tables (`Patient`, `Dentist`, `Order`, `OrderFile`, `Message`) once the product handles production patient data at volume; nothing in the schema prevents adding it.

Design:

1. `RequestContext = { userId, role, organizationId, organizationType }`, set by `SessionGuard`.
2. `PrismaService.forContext(ctx)` returns `prisma.$extends(tenantScope(ctx))`. Extended clients share the connection pool, so creating one per request is cheap. Services receive only this scoped client.
3. `tenantScope` defines one predicate per tenant-owned model and merges it into `where` with `AND` for `findMany`, `findFirst`, `findFirstOrThrow`, `count`, `aggregate`, `groupBy`, `updateMany`, `deleteMany`, and for the single-row operations `findUnique`, `findUniqueOrThrow`, `update`, `delete`, `upsert` (verify against current docs that extra non-unique filters are accepted in the `where` of single-row operations; otherwise rewrite them to `findFirst` / `updateMany` inside the extension).

| Model                                                                                                                             | Predicate for platform roles                           | Client roles                          | Service roles                       |
| --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ | ------------------------------------- | ----------------------------------- |
| `Order`                                                                                                                           | none                                                   | `clientOrgId = ctx.organizationId`    | `serviceOrgId = ctx.organizationId` |
| `OrderItem`, `CrownBridgeDetail`, `ImplantDetail`, `OrderFile` (attached), `Message`, `OrderEvent`, `Payment`, `Refund`, `Payout` | none                                                   | `order: <Order predicate>`            | `order: <Order predicate>`          |
| `Patient`, `Dentist`                                                                                                              | none (read and update any; create in own organisation) | `organizationId = ctx.organizationId` | deny all                            |
| `Specification`                                                                                                                   | `organizationId = ctx.organizationId`                  | same                                  | deny all                            |
| `User`, `Invitation`                                                                                                              | `organizationId = ctx.organizationId`                  | same                                  | same                                |
| `Subscription`, `Invoice`, `CheckoutSession`                                                                                      | `organizationId = ctx.organizationId`                  | same                                  | same                                |
| `Notification`, `Session`, `IdempotencyKey`                                                                                       | `userId = ctx.userId`                                  | same                                  | same                                |

4. A second, **unscoped** client is exported under its own injection token (`SYSTEM_PRISMA`). Only these callers may use it: login and token redemption (no session yet), platform-admin lab management in `OrganizationsModule`, webhook processing, queue processors, the seed. An ESLint rule restricts the import to those folders so every unscoped query is reviewable.
5. Nested reads are not filtered by the extension. Rule for code review: never `include` across a tenant boundary (for example `organization.users` from an order); select the foreign key and load through the scoped client.
6. Not-found and not-yours are indistinguishable: a row outside the caller's scope produces `404 NOT_FOUND`, exactly as `findVisibleOrder` does in the mock.
7. An integration test iterates over every route with a user of each role from two different labs and asserts that no response contains a row of the other lab (15.1). This test is the acceptance criterion for the mechanism.

### 4.7 Constraints added in SQL migrations

Prisma's schema language cannot express these; add them with `prisma migrate dev --create-only` and hand-written SQL in the generated migration.

| Constraint                                           | SQL sketch                                                                                                                                                                                                                                                                  |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Order numbers start at 1001, invoice numbers at 5001 | `SELECT setval(pg_get_serial_sequence('"Order"', 'orderNumber'), 1000);` and the same for `"Invoice"."invoiceNo"` with `5000`                                                                                                                                               |
| Exactly one platform organisation                    | `CREATE UNIQUE INDEX "Organization_single_platform" ON "Organization" ((true)) WHERE type = 'PLATFORM';`                                                                                                                                                                    |
| Settings singleton                                   | `ALTER TABLE "Setting" ADD CONSTRAINT "Setting_singleton" CHECK (id = 1);`                                                                                                                                                                                                  |
| Settings ranges (from `settingsSchema`)              | `CHECK ("autoCompleteHours" BETWEEN 1 AND 720)`, `CHECK ("rushFeePercent" BETWEEN 0 AND 200)`                                                                                                                                                                               |
| Money is consistent                                  | `CHECK ("subtotalCents" > 0 AND "rushFeeCents" >= 0 AND "totalCents" = "subtotalCents" + "rushFeeCents")` on `Order` and `CheckoutSession`; `CHECK ("unitPriceCents" > 0)` on `Product` and `OrderItem`; `CHECK ("refundedCents" BETWEEN 0 AND "amountCents")` on `Payment` |
| Product rules                                        | `CHECK ("turnaroundDays" >= 1)`                                                                                                                                                                                                                                             |
| Capacity                                             | `CHECK (capacity IS NULL OR capacity >= 0)`, `CHECK (capacity IS NULL OR type = 'SERVICE_LAB')`                                                                                                                                                                             |
| Tooth or arch code                                   | `CHECK ("targetCode" IN (1, 2) OR ("targetCode" BETWEEN 11 AND 48 AND "targetCode" % 10 BETWEEN 1 AND 8))`                                                                                                                                                                  |
| Detail forms are objects                             | `CHECK (jsonb_typeof(data) = 'object')` on `CrownBridgeDetail` and `ImplantDetail`                                                                                                                                                                                          |
| Status timestamps                                    | `CHECK ((status = 'CANCELLED') = ("cancelledAt" IS NOT NULL))`, `CHECK ((status = 'COMPLETED') = ("completedAt" IS NOT NULL))`, `CHECK (status <> 'DELIVERED' OR "deliveredAt" IS NOT NULL)`                                                                                |
| A file belongs to an order or a message, not both    | `CHECK (NOT ("orderId" IS NOT NULL AND "messageId" IS NOT NULL))`                                                                                                                                                                                                           |
| Role fits organisation type                          | Constraint trigger on `"User"` (insert, update of `role` or `organizationId`): `admin`/`employee` require `PLATFORM`, `clientAdmin`/`clientEmployee` require `CLIENT_LAB`, `serviceAdmin`/`serviceEmployee` require `SERVICE_LAB`                                           |
| Append-only logs                                     | `REVOKE UPDATE, DELETE ON "OrderEvent", "AuditLog" FROM <application role>;` (the migration role keeps them for retention jobs)                                                                                                                                             |

### 4.8 Data retention and deletion

Retention periods are product and legal decisions (open question 15); the mechanisms are fixed here.

| Data                                                                 | Deletion mechanism                                                                                                                                                                                                                                                             | Default until decided                                                    |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------ |
| Orders, items, details, events, payments, refunds, payouts, invoices | Never deleted by users. Financial and clinical record.                                                                                                                                                                                                                         | Keep 10 years after completion, then purge by job                        |
| Patients                                                             | No delete in the UI. Erasure request: overwrite `firstName`, `lastName` with a placeholder, null `dateOfBirth`, `gender`, clear `notes`, set `deletedAt`. Orders keep referencing the row, so their history stays intact while the name disappears from `prescriptionDetails`. | On request                                                               |
| Dentists                                                             | Same as patients (`deletedAt`, overwrite contact fields).                                                                                                                                                                                                                      | On request                                                               |
| Users                                                                | Deactivate (`status = INACTIVE`) in normal operation. Erasure: set `deletedAt`, overwrite `name`, `contactNumber`, replace `email` with `deleted+<id>@invalid`, null `passwordHash`, revoke sessions. Authored messages and events stay, attributed to the role.               | On request                                                               |
| Organisations                                                        | Deactivate; `deletedAt` when a lab leaves. Its orders remain visible to the counterpart lab and the platform.                                                                                                                                                                  | Keep                                                                     |
| Files                                                                | `status = DELETED` + `deletedAt`, object removed from storage by the cleanup job. Files of an order are retained as long as the order. Unattached uploads are removed after 24 hours (11.5).                                                                                   | With the order                                                           |
| Chat messages                                                        | Kept with the order; not editable, not deletable.                                                                                                                                                                                                                              | With the order                                                           |
| Notifications                                                        | Read notifications older than 90 days are deleted by the cleanup job; the list endpoint returns at most the newest 50 by default, like the mock (`MAX_NOTIFICATIONS`).                                                                                                         | 90 days                                                                  |
| Sessions, reset tokens, verification tokens, invitations             | Deleted 30 days after expiry.                                                                                                                                                                                                                                                  | 30 days                                                                  |
| Idempotency keys                                                     | Deleted at `expiresAt` (24 hours).                                                                                                                                                                                                                                             | 24 hours                                                                 |
| Webhook events                                                       | Keep 90 days for reconciliation.                                                                                                                                                                                                                                               | 90 days                                                                  |
| Audit log                                                            | Append-only.                                                                                                                                                                                                                                                                   | 6 years (the HIPAA documentation retention period; confirm with counsel) |
| Newsletter subscribers                                               | Deleted on unsubscribe request.                                                                                                                                                                                                                                                | Until unsubscribed                                                       |
| Backups                                                              | Encrypted, expire on a fixed schedule; an erasure is re-applied after a restore from a backup older than the erasure (keep an erasure ledger of ids, not of personal data).                                                                                                    | 35 days                                                                  |

### 4.9 Migration rules

1. Every schema change is a migration created with `npx prisma migrate dev --name <change>`. Migration files are committed. `prisma db push` is not used outside throwaway experiments.
2. An applied migration is never edited. A mistake is fixed with a new migration.
3. `prisma migrate reset` and anything that drops data are never run against a shared or production database, and locally only on the developer's explicit decision.
4. Production applies migrations with `npx prisma migrate deploy` as a separate deploy step, before the new application version starts, using `DATABASE_MIGRATION_URL` (15.4).
5. Changes must be backward compatible with the application version that is still running: add columns as nullable or with a default, backfill in a separate migration or job, switch the code, then tighten or drop in a later release (expand, migrate, contract).
6. Indexes on large tables are created with `CREATE INDEX CONCURRENTLY` in a hand-edited migration (which cannot run inside a transaction; verify the current Prisma procedure for non-transactional migrations).
7. Every new foreign key and every column used in `WHERE` or `ORDER BY` gets an index in the same migration.
8. CI runs `prisma migrate diff` (or `prisma migrate status`) against a fresh database to fail when `schema.prisma` and the migrations disagree.

### 4.10 Seed data

`prisma/seed.ts` reproduces the demo data of `src/lib/mock/seed.ts` so that the frontend looks the same against the API as against the mock. It runs only when `ENABLE_DEMO_SEED=true` and refuses to run when `NODE_ENV=production`. Dates are relative to the moment of seeding. The seed is idempotent (`upsert` by natural key) for reference data.

**Always seeded (every environment, by a migration or the seed):** the platform organisation with one platform admin (invited by email, no preset password), the `Setting` row (`autoCompleteHours: 72`, `rushFeePercent: 25`, `currency: USD`), and the three plans.

| Plan `key`   | Name       | Monthly price | Seats              | Orders per month   |
| ------------ | ---------- | ------------- | ------------------ | ------------------ |
| `starter`    | Starter    | 0             | 2                  | 20                 |
| `pro`        | Pro        | 4900          | 10                 | 200                |
| `enterprise` | Enterprise | 19900         | unlimited (`null`) | unlimited (`null`) |

These numbers are the placeholders of `src/config/plans.ts` (open question 3). Descriptions and feature lists are copied from that file.

**Demo data set:**

| What                                                                               | Content                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Demo password                                                                      | One password for all demo accounts, read from `SEED_PASSWORD` (the mock uses `123456`; do not hardcode it). All demo users have `emailVerifiedAt` set and `mustChangePassword = false`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Platform (`PLATFORM`, Toronto, Ontario, Canada, `M5H 2N2`)                         | `admin@dentallab.com` "Olivia Admin" (`admin`); `employee@dentallab.com` "Ethan Brooks" (`employee`); `inactive@dentallab.com` "Liam Foster" (`employee`, `INACTIVE`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Smile Dental Clinic (`CLIENT_LAB`, Los Angeles, California, USA, `90001`)          | Owner `client@dentallab.com`; employee `client.employee@dentallab.com` "Mia Turner". Plan `pro`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Bright Dental Care (`CLIENT_LAB`, Vancouver, British Columbia, Canada, `V6B 1A1`)  | Owner `bright@dentallab.com`. Plan `starter`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Northside Dental (`CLIENT_LAB`, no address)                                        | Owner `newlab@dentallab.com`. Plan `starter`. Exists to exercise the "lab details missing" gate (`needsLabDetails`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Precision Dental Lab (`SERVICE_LAB`, capacity 40, Chicago, Illinois, USA, `60601`) | Owner `service@dentallab.com`; employee `service.employee@dentallab.com` "Noah Bennett". Plan `pro`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Crown Masters Lab (`SERVICE_LAB`, capacity 25, New York, New York, USA, `10001`)   | Owner `crownmasters@dentallab.com`. Plan `starter`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Products (key, unit, price in cents, turnaround days, detail form)                 | `crown` tooth 12000 5 `crownBridge`; `bridge` tooth 15000 7 `crownBridge`; `implant` tooth 32000 10 `implant`; `veneer` tooth 14000 6 `crownBridge`; `inlay-onlay` tooth 11000 5 `crownBridge`; `full-denture` arch 45000 12 `none`; `partial-denture` arch 38000 10 `none`; `night-guard` arch 9000 4 `none`; `clear-aligner` arch 25000 8 `none`. Categories: `fixed` (crown, bridge, veneer, inlay/onlay), `implant`, `removable` (dentures), `appliance` (night guard, clear aligner).                                                                                                                                                                                                            |
| Dentists                                                                           | 3 for Smile Dental Clinic, 2 for Bright Dental Care (`DENTIST_SEEDS`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Patients                                                                           | 9 for Smile Dental Clinic, 4 for Bright Dental Care (`PATIENT_SEEDS`), `patientNo` 1-13; every fourth has the note "Sensitive to nickel.".                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Specifications                                                                     | 3 for Smile Dental Clinic, 1 for Bright Dental Care (`seedSpecifications`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Invoices                                                                           | One paid invoice of 4900 for the current calendar month for each lab on `pro` (numbers 5001, 5002), card `4242`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Orders                                                                             | 27 orders numbered 1001-1027, four days apart, generated with the deterministic generator of `seedOrders` (seed `20240117`): three of four from Smile Dental Clinic, the rest from Bright Dental Care; every third assigned to Crown Masters Lab, the rest to Precision Dental Lab; statuses cycle through `COMPLETED, COMPLETED, IN PROCESS, ASSIGNED, PENDING, COMPLETED, DELIVERED, IN PROCESS, ASSIGNED`; order index 13 is `CANCELLED` with reason "Ordered twice by mistake." and a refund; every fifth is `rush`; completed orders among the first 12 are paid out. Each order gets its payment row, the chat messages and the activity log its status implies (`seedMessages`, `seedEvents`). |
| Files                                                                              | The sample scan `sample-crown-scan.stl` (252,084 bytes, `model/stl`, kind `scan`) is uploaded to the bucket once and attached to the crown orders among the newest eight. The frontend serves the same file from `/assets/samples/`; the seed uploads its own copy so that downloads go through the normal path.                                                                                                                                                                                                                                                                                                                                                                                      |
| Notifications                                                                      | Unread notifications about the newest six orders for the members of the affected lab and the platform staff (`seedNotifications`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Sequences after seeding                                                            | Next order number 1028, next invoice number 5003.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |

The Stripe ids of seeded payments are placeholders (`pi_seed_<orderNumber>`, `re_seed_<orderNumber>`); seeded orders cannot be refunded through Stripe, and the cancel flow must treat a placeholder id as "nothing to refund" only when `ENABLE_DEMO_SEED=true`.

---

## 5. Authentication and sessions

### 5.1 Password storage

- Hash with **argon2id** using the `argon2` package: `argon2.hash(password, { type: argon2.argon2id, memoryCost: 65536, timeCost: 3, parallelism: 4, secret: pepper })`. These are the library's defaults (argon2id, 64 MiB, 3 passes, 4 lanes); set them explicitly so a library update cannot change them silently. `secret` is `PASSWORD_PEPPER` as a `Buffer`.
- Verify with `argon2.verify(hash, password, { secret })` (verify the exact option name against current docs). After a successful verification call `argon2.needsRehash(hash, options)` and re-hash when parameters were raised.
- Store the encoded PHC string in `User.passwordHash`. Never log, return or email a password or a hash.
- Password rules come from the shared schemas and must stay identical on both sides: new passwords are 8 to 20 characters (`newPasswordField` in `src/features/users/schemas.ts`); sign-in accepts 4 to 20 characters (`loginSchema`) so that older accounts can still sign in. The 20-character ceiling is a frontend legacy; raising it is a one-line change in the shared schema and is recommended (open question 16).
- Hashing costs about 64 MiB and tens of milliseconds per call: limit concurrent hash operations (a small semaphore) so a burst of logins cannot exhaust memory.

### 5.2 Login, lockout and rate limiting

`POST /auth/login`, body `loginSchema`. Constants from `src/features/auth/api.ts`: `MAX_FAILED_LOGINS = 5`, `LOCKOUT_MS = 60_000`.

1. Normalise the email (trim, lower-case).
2. Load the user by email with the unscoped client, together with the status of its organisation.
3. **Unknown email:** verify the password against a fixed dummy hash (so the response time does not reveal anything), count the failure in Redis under the hashed email with the same 5-failures / 60-seconds rule, and answer `401 WRONG_PASSWORD`. (`USER_NOT_FOUND` is returned instead only when `AUTH_REVEAL_UNKNOWN_EMAIL=true`.)
4. **Locked:** if `lockedUntil` is in the future, answer `429 ACCOUNT_LOCKED` with a `Retry-After` header, _before_ looking at the password. A correct password does not unlock early.
5. **Wrong password** (or no password yet because an invitation is pending): in one atomic statement increment `failedLoginCount`; when it reaches 5, set it back to 0 and set `lockedUntil = now() + 60 s`. Answer `401 WRONG_PASSWORD`. The fifth wrong attempt itself still answers `WRONG_PASSWORD`; the lock applies from the next attempt (as in the mock).
6. **Inactive:** if the password is right but `User.status` or `Organization.status` is not `ACTIVE` (or either is soft-deleted), answer `403 INACTIVE_USER`. This check comes after the password check, as in the mock, so it does not reveal accounts to people who do not know the password.
7. **Success:** set `failedLoginCount = 0`, `lockedUntil = null`, `lastLoginAt = now()`; create a new `Session`; set the cookie; write `auth.login` to the audit log; answer `200` with the `PublicUser`.
8. **Second factor:** if the user has TOTP enabled, the session is created with `mfaVerifiedAt = null` and the answer is `401 MFA_REQUIRED`; see 5.9.

Rate limits (NestJS `ThrottlerModule` with named throttlers and Redis storage; recommended starting values, all configurable):

| Throttler      | Key                | Limit                    | Routes                                                                                     |
| -------------- | ------------------ | ------------------------ | ------------------------------------------------------------------------------------------ |
| `default`      | IP address         | 300 requests / minute    | all                                                                                        |
| `auth-ip`      | IP address         | 20 requests / 15 minutes | `login`, `signup`, `password/forgot`, `password/reset`, `invitations/accept`, `mfa/verify` |
| `auth-account` | email + IP address | 10 requests / 15 minutes | `login`, `password/forgot`                                                                 |
| `forgot`       | email              | 3 requests / hour        | `password/forgot`                                                                          |

The account lockout stops guessing against one account from many addresses; the IP throttlers stop one address from trying many accounts. A throttled request answers `429 RATE_LIMITED` with `Retry-After`.

### 5.3 Session mechanism

**Decision: an opaque, server-side session in an `HttpOnly` cookie.** Not JWT access and refresh tokens.

| Criterion                                                                  | Cookie session (chosen)                                                        | Access + refresh token rotation                                                                       |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| Revocation (deactivated user or lab, password change, sign out everywhere) | Immediate: the session row is checked on every request                         | Access tokens stay valid until they expire unless a denylist is added, which is a session store again |
| Exposure to XSS                                                            | Token is not readable by scripts                                               | Access token lives in JavaScript memory; refresh logic runs in the page                               |
| Complexity                                                                 | One table, one cookie                                                          | Rotation, reuse detection, multi-tab refresh races, clock skew                                        |
| Clients                                                                    | One first-party browser app                                                    | Pays off for third-party or native clients, which do not exist                                        |
| Cost                                                                       | One indexed lookup per request (cache for 60 s in Redis, invalidate on revoke) | No lookup                                                                                             |

Cookie: `Set-Cookie: __Host-dl_session=<token>; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=43200`.

- The token is 32 random bytes (`crypto.randomBytes`), base64url. Only `SHA-256(token)` is stored (`Session.tokenHash`).
- A new session is created at every login (no fixation). `GET /auth/me` restores the user from the cookie; this replaces the `localStorage` keys `uI`, `accessToken`, `accessTokenExpiresAt` of `src/lib/session.ts`.
- In local development over `http://localhost` use a cookie name without the `__Host-` prefix and omit `Secure`.

**Same origin or different origin.** `SameSite` is evaluated per _site_ (registrable domain), not per origin:

| Topology                                                                                          | Works?               | Notes                                                                                                                                                                                                                                                                                                                                                   |
| ------------------------------------------------------------------------------------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Same origin: the edge proxy serves the frontend and routes `/api/v1/*` and `/realtime` to the API | Yes, **recommended** | No CORS, no preflight requests, `connect-src 'self'` in the CSP.                                                                                                                                                                                                                                                                                        |
| Same site, different origin (`app.example.com` and `api.example.com`)                             | Yes                  | CORS with `Access-Control-Allow-Origin: <APP_URL>` (never `*`) and `Access-Control-Allow-Credentials: true`; the frontend sends `credentials: "include"`. The cookie is still first-party. `localhost:3000` and `localhost:4000` fall in this category.                                                                                                 |
| Different site (`app.example.com` and `api.other.net`)                                            | No                   | The cookie would need `SameSite=None` and is a third-party cookie, which browsers increasingly block; token-in-JavaScript designs do not fix this safely. Put a proxy in front so that the browser sees one site: the Next.js `rewrites` option can proxy `/api/v1/:path*` to an external API origin; the WebSocket then connects with a ticket (12.3). |

### 5.4 CSRF

With `SameSite=Lax` the browser does not attach the session cookie to cross-site `POST`, `PUT`, `PATCH` or `DELETE` requests. Two further checks are still required, because same-site subdomains and older browsers are not covered:

1. **Origin check.** For every unsafe method, the `Origin` header must equal `APP_URL`. A request without `Origin` is accepted only when `Sec-Fetch-Site` is `same-origin` or `same-site`. Applies to public routes too (login CSRF).
2. **Token.** `GET /auth/csrf` returns `{ csrfToken }`, an HMAC of the session id with `CSRF_SECRET`. Every authenticated unsafe request carries it in `X-CSRF-Token`; `CsrfGuard` recomputes and compares in constant time. The frontend fetches the token once after `getProfile()` succeeds and after login.

Failure answers `403 CSRF`. Exempt: `POST /webhooks/stripe` (authenticated by signature, never by cookie). The API never changes state on `GET`. All state-changing routes accept `application/json` only.

### 5.5 Sign-up and email verification

`POST /auth/signup`, body `signupSchema`: `firstName` (the lab's name), `emailAddress`, `contactNumber`, `userRole` (`clientAdmin` or `serviceAdmin`), `planId`, `password`, `confirmPassword`.

In one transaction: reject a taken email with `409 DUPLICATE_EMAIL`; create the `Organization` (type from `userRole`, `name = firstName`, no address, `capacity = null`, `timeZone` from the optional body field `timeZone` or `DEFAULT_TIME_ZONE`); create the owner `User` (`name = firstName`, role, password hash, `mustChangePassword = false`); set `Organization.ownerId`; create the `Subscription` (see below). Then create a session (the mock signs the new lab in directly, and `signup()` returns the `PublicUser`) and queue the verification email.

- **Plan at sign-up.** Every new lab starts on the free plan (`DEFAULT_PLAN_ID`, `starter`), whatever `planId` was sent: "a paid plan starts only once it is paid for" (`signup()` in `src/features/auth/api.ts`). The server does the same. `planId` is validated and otherwise ignored (it may be recorded in the audit log as the plan the lab was interested in). The landing page's plan buttons link to `/signup?plan=<id>`; after a sign-up with a paid plan the frontend sends the new admin to `/billing`, where the plan change of 7.15 collects the payment.
- **Lab details.** A new lab has no address; the frontend's `needsLabDetails()` gate keeps the admin on `/lab/details` until `country` and `city` are filled in through `PUT /labs/own`. The server does not need a separate flag.
- **Service labs** signed up this way have no capacity and therefore receive no orders until a platform admin sets one (open question 20).
- **Verification.** A token (32 random bytes, SHA-256 stored in `EmailVerificationToken`, valid 24 hours) is emailed as `${APP_URL}/verify-email?token=...`. `POST /auth/email/verify` consumes it and sets `User.emailVerifiedAt`. `POST /auth/email/resend` (signed in, 3 per hour) sends a new one. Until the address is verified the account can sign in and complete its lab details, but `POST /checkout/sessions` and `POST /billing/plan` answer `403 EMAIL_NOT_VERIFIED`, and a service lab is not eligible for assignment. `PublicUser` gains the read-only field `emailVerified` so the UI can show a banner. Accounts created by invitation are verified by accepting the invitation.

### 5.6 Invitations replace temporary passwords

In the mock, `createEmployee()` and `createLab()` generate a 12-character temporary password in the browser, return it once (`CreatedAccount.temporaryPassword`), and set `mustChangePassword = true`; the UI (`PasswordGate`) then forces a password change at first sign-in. On a server that would mean the creating admin knows the user's first password and has to pass it on out of band. It is replaced by an invitation:

1. `POST /users` or `POST /labs` creates the `User` with `passwordHash = null` (and, for a lab, the `Organization` and its `Subscription` on the default plan) plus an `Invitation` whose token (32 random bytes) is stored as SHA-256 and expires after 7 days. The response is `{ account }`: no password.
2. The invitee receives `${APP_URL}/accept-invitation?token=...`. `GET /auth/invitations/{token}` returns `{ emailAddress, organizationName, userRole }` for the page, or `400 INVALID_TOKEN`.
3. `POST /auth/invitations/accept` with `{ token, password, confirmPassword }` sets the password hash, `emailVerifiedAt`, `Invitation.acceptedAt`, signs the user in and returns the `PublicUser`.
4. An admin can resend (`POST /users/{id}/invitation`, `POST /labs/{id}/invitation`): the token is rotated, `sentCount` incremented, at most 5 per day. A pending invitee cannot sign in (treated as wrong password) and cannot use "forgot password" (silently ignored).

**How `mustChangePassword` maps.** The column and the wire field stay. Invited users always have `mustChangePassword = false`, because they chose their own password. The flag is set to `true` only when an administrator resets somebody's password on their behalf, should that feature be added, or if the product owner insists on keeping temporary passwords (open question 16). While it is `true` the server enforces what the mock leaves to the UI: every route except `GET /auth/me`, `GET /auth/csrf`, `POST /auth/me/password` and `POST /auth/logout` answers `403 UNAUTHORIZED`. `POST /auth/me/password` and a password reset clear it.

### 5.7 Forgot and reset password

Constants from the mock: the link works for 30 minutes (`RESET_TOKEN_LIFETIME_MS`), once, and requesting a new link invalidates the previous ones.

`POST /auth/password/forgot`, body `forgotPasswordSchema` (`emailAddress`). **Always answers `204`**, with the same timing, whether or not the address belongs to an account. When it belongs to an active user of an active organisation with a password: delete that user's existing reset tokens, create one (32 random bytes; `tokenHash = SHA-256`; `expiresAt = now() + 30 min`), and queue the email with `${APP_URL}/reset-password?token=<token>` (the path the frontend already uses). The work happens in a queued job so the response time is constant. The mock returns the "mail" to the UI (`PasswordResetMail`) and the screen shows it in a demo inbox; that return value and that component disappear.

`POST /auth/password/reset`, body `resetPasswordSchema` (`token`, `password`, `confirmPassword`). In one transaction: claim the token with a conditional update (`WHERE "tokenHash" = $1 AND "usedAt" IS NULL AND "expiresAt" > now()`); when no row was updated, or the user no longer exists, answer `400 INVALID_TOKEN` ("This reset link is invalid or has expired"). Otherwise set the new hash, `mustChangePassword = false`, `failedLoginCount = 0`, `lockedUntil = null` (all as in the mock), revoke every session of the user, and queue a "your password was changed" notice. Answer `204`; the user signs in afterwards.

### 5.8 Session expiry

- Absolute lifetime **12 hours** from sign-in (`SESSION_LIFETIME_MS` in `src/lib/session.ts`), not extended by activity. `SESSION_TTL_HOURS` makes it configurable.
- An expired, revoked or unknown session answers `401 UNAUTHORIZED` and clears the cookie. The frontend's `AuthGate` already sends the user to `/login` when the profile query fails.
- `Session.lastSeenAt` is updated at most once a minute. An idle timeout shorter than 12 hours (common for systems holding health data) is a product decision (open question 16); the column makes it a configuration change.

### 5.9 Optional TOTP second factor

Not present in the frontend today; specified so the server is ready and the UI can follow.

| Endpoint                                                 | Purpose                                                                                                                                           |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /auth/mfa/setup`                                   | Creates a secret (stored encrypted with `FIELD_ENCRYPTION_KEY`, not yet enabled) and returns `{ otpauthUrl, secret }` for the QR code.            |
| `POST /auth/mfa/enable` `{ code }`                       | Verifies the first code, sets `totpEnabledAt`, returns ten one-time recovery codes (shown once; stored as argon2id hashes in `TotpRecoveryCode`). |
| `POST /auth/mfa/verify` `{ code }` or `{ recoveryCode }` | Completes a login that answered `MFA_REQUIRED`: sets `Session.mfaVerifiedAt`, returns the `PublicUser`.                                           |
| `POST /auth/mfa/disable` `{ password, code }`            | Turns it off, deletes the secret and recovery codes, revokes other sessions.                                                                      |

RFC 6238, 6 digits, 30-second step, one step of tolerance in each direction, a used time step cannot be reused. While a session has `mfaVerifiedAt = null` for a user with TOTP enabled, `SessionGuard` accepts only `mfa/verify` and `logout`. Use a maintained TOTP library (verify against current docs). Whether the second factor is mandatory for platform admins is open question 16.

### 5.10 Logout and revocation

- `POST /auth/logout` sets `Session.revokedAt`, deletes the cached session, clears the cookie, answers `204`. The frontend's `logout()` is synchronous today; it becomes a request whose result the UI does not wait for.
- `GET /auth/sessions` lists the caller's active sessions (created, last seen, user agent, coarse IP); `DELETE /auth/sessions/{id}` revokes one; `DELETE /auth/sessions` revokes all but the current one.
- The server revokes sessions itself when: the password is changed (all other sessions) or reset (all); the user or the organisation becomes `INACTIVE` or is deleted; the user's role changes; TOTP is disabled.
- Revocation is published on Redis so that the WebSocket gateway disconnects sockets of the revoked session at once (12.3).

---

## 6. Authorization

### 6.1 Principles

1. Every route except the ones marked public requires a session. There is no "optional auth".
2. Role checks are declared on the route (`@Roles([...])`) and enforced by the global `RolesGuard`; data scope and ownership are enforced in services through the scoped Prisma client (4.6). Both are required: the role check alone never authorises access to a particular row.
3. A row outside the caller's scope is reported as `404 NOT_FOUND`; a route the caller's role may not use at all is `403 UNAUTHORIZED`.
4. The frontend's `RoleGuard` and conditional rendering stay, but only as user experience. The mock's own comment applies: "the data layer rejects every other change, so the rules hold even when the UI is bypassed".

### 6.2 Role and capability matrix

`✓` allowed; `own` limited to the caller's organisation; `assigned` limited to orders assigned to the caller's service lab; `–` refused with `403 UNAUTHORIZED`. Derived from the role checks in each `api.ts` and from `src/lib/roles.ts`; deviations from the mock are those listed in 1.4.

| Capability (endpoints)                                       | `admin`                              | `employee` | `clientAdmin`          | `clientEmployee` | `serviceAdmin`            | `serviceEmployee`         |
| ------------------------------------------------------------ | ------------------------------------ | ---------- | ---------------------- | ---------------- | ------------------------- | ------------------------- |
| Read and edit own profile, change own password (7.3)         | ✓                                    | ✓          | ✓                      | ✓                | ✓                         | ✓                         |
| Edit address in own profile                                  | ✓                                    | –          | ✓                      | –                | ✓                         | –                         |
| List, read, create, update employees (7.4)                   | own (`employee`, `admin`)            | –          | own (`clientEmployee`) | –                | own (`serviceEmployee`)   | –                         |
| Change an employee's role                                    | ✓ (`admin` ⇄ `employee`)             | –          | –                      | –                | –                         | –                         |
| List labs (7.5)                                              | ✓                                    | ✓          | –                      | –                | –                         | –                         |
| Read, create, update any lab; resend lab invitation          | ✓                                    | –          | –                      | –                | –                         | –                         |
| Update own lab details (`PUT /labs/own`)                     | ✓                                    | –          | ✓                      | –                | ✓                         | –                         |
| List active products (7.6)                                   | ✓ (incl. inactive)                   | ✓          | ✓                      | ✓                | ✓                         | ✓                         |
| Read one product, create, update products                    | ✓                                    | –          | –                      | –                | –                         | –                         |
| Patients and dentists: list, read, create, update (7.7, 7.8) | ✓ (any organisation; creates in own) | ✓ (same)   | own                    | own              | –                         | –                         |
| Specifications: list, read, create, update, delete (7.9)     | own                                  | own        | own                    | own              | –                         | –                         |
| List and read orders, activity log (7.10)                    | ✓ all                                | ✓ all      | own                    | own              | assigned, redacted        | assigned, redacted        |
| See `payout_updated` entries in the activity log             | ✓                                    | ✓          | –                      | –                | –                         | –                         |
| Change order status                                          | ✓ per 9.1                            | ✓ per 9.1  | own, per 9.1           | own, per 9.1     | assigned, per 9.1         | assigned, per 9.1         |
| Edit order details (patient, dentist, detail forms)          | ✓                                    | ✓          | own                    | own              | –                         | –                         |
| Cancel an order (with refund)                                | ✓                                    | ✓          | –                      | –                | –                         | –                         |
| Read and send chat messages (7.11)                           | ✓                                    | ✓          | own                    | own              | assigned                  | assigned                  |
| Quote and checkout (7.12)                                    | ✓                                    | ✓          | ✓                      | ✓                | –                         | –                         |
| Saved card of own organisation (7.13)                        | ✓                                    | ✓          | ✓                      | ✓                | ✓                         | –                         |
| Payout report, summary and export (7.14)                     | ✓                                    | –          | –                      | –                | –                         | –                         |
| Set payout status                                            | ✓                                    | –          | –                      | –                | –                         | –                         |
| Billing overview, change plan, billing portal (7.15)         | –                                    | –          | own                    | –                | own                       | –                         |
| List plans                                                   | public                               | public     | public                 | public           | public                    | public                    |
| Upload files, attach to own draft or message (7.16)          | ✓                                    | ✓          | ✓                      | ✓                | ✓ (chat attachments only) | ✓ (chat attachments only) |
| Download files of a visible order                            | ✓                                    | ✓          | own                    | own              | assigned                  | assigned                  |
| Own notifications (7.17)                                     | ✓                                    | ✓          | ✓                      | ✓                | ✓                         | ✓                         |
| Read settings (7.18)                                         | ✓                                    | ✓          | ✓                      | ✓                | ✓                         | ✓                         |
| Save settings                                                | ✓                                    | –          | –                      | –                | –                         | –                         |
| Read audit log (7.19)                                        | ✓                                    | –          | –                      | –                | –                         | –                         |
| Newsletter sign-up, health probes                            | public                               | public     | public                 | public           | public                    | public                    |

Notes on single rows:

- **Employees.** `POST /users` checks the requested `userRole` against `getCreatableEmployeeRole(caller.role)`; a mismatch is `422 VALIDATION` ("This role cannot be created by the current user"), as in the mock. A lab admin cannot change an employee's role (the mock ignores the field for non-platform admins; the server does the same).
- **Platform orders.** When `admin` or `employee` place an order, the platform organisation is the ordering organisation, and the patient and dentist must be the platform's own (`findLabPatient(db, getLabId(user), ...)`).
- **Payout page.** The frontend route `/payout` is guarded for the `superAdmin` group, which is the platform `admin` alone. The mock's `listPayoutOrders()` and `setPayoutStatus()` refuse every other role, and so does the server on all payout endpoints (1.4).

### 6.3 Field-level redaction

**Service roles** (`serviceAdmin`, `serviceEmployee`; `canSeePatient(role) === false`) work from the order number. `toVisibleOrder()` in `src/features/orders/api.ts` defines exactly what they receive:

| Field of the order                                                                                                                                                                                        | Value sent to service roles |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| `patientId`, `dentistId`                                                                                                                                                                                  | `""`                        |
| `prescriptionDetails.doctorName`, `.patientFirstName`, `.patientLastName`                                                                                                                                 | `""`                        |
| `paymentInfo.subtotal`, `.rushFee`, `.amount`                                                                                                                                                             | `0`                         |
| `paymentInfo.email`, `.last4`, `.transactionId`                                                                                                                                                           | `""`                        |
| `paymentInfo.refundId`                                                                                                                                                                                    | `null`                      |
| `serviceDetails[].unitPrice`                                                                                                                                                                              | `0`                         |
| `paymentInfo.currency`, `.paidAt`, `.refundedAt`                                                                                                                                                          | unchanged                   |
| Everything else (`status`, `dueDate`, `priority`, `shipping`, `prescriptionComments`, `labSpecification`, `labDescription`, `files`, item names, materials and notes, detail forms, `payout`, timestamps) | unchanged                   |

Server rules that follow from it:

1. Redaction is done in the serializer, and for service roles the query does not `select` the patient, the dentist or the payment row at all, so the data cannot leak through a later code change in the serializer.
2. It applies to **every** channel that carries order data: `GET /orders`, `GET /orders/{n}`, the responses of status changes, WebSocket payloads, emails, notification text, exports.
3. Service roles are refused on all patient and dentist endpoints. `GET /orders` ignores `search` on the patient name and falls back from `sort=patientFirstName` to `sort=orderId` for them (`filterOrders` does the same with `includePatient: false`).
4. Notification titles and bodies, and email subjects and bodies, never name the patient or the dentist (comment on `Announcement.body` in `src/lib/mock/order-log.ts`).
5. Free text and files are not redacted: `prescriptionComments`, item notes, chat messages and uploaded files reach the service lab as written. Whether that is acceptable is open question 13.

**Client roles** receive their own orders in full, including prices and payment data.

**Payout.** Activity-log entries of type `payout_updated` are returned to platform roles only (`listOrderEvents`). The order's `payout` field itself is not hidden by the mock from either lab; the server keeps that until open question 10 is answered. The payout report and the payout status change are for the platform `admin` only.

**Users.** `PublicUser` never contains `password`, `failedLogins`, `lockedUntil` (`toPublicUser`); on the server neither the hash, the lockout state, the TOTP secret nor Stripe ids are ever serialised.

**Products.** Inactive products are listed for `admin` only (`listProducts`).

### 6.4 Ownership rules

| Resource               | Rule                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Employees              | In the mock an employee "belongs to the admin who created it" (`createId === me._id`); an admin sees and edits only those, anyone else's id is `NOT_FOUND`. On the server an employee belongs to the **organisation**: an admin manages the users of the own organisation that hold the employee role (for the platform admin: the roles `employee` and `admin`, never the own account). `createdById` records who created the account and is returned as `createId`. With one admin per lab the two rules give the same result. |
| Labs                   | Managed by the platform admin. A lab admin edits only the own organisation through `PUT /labs/own`.                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Patients, dentists     | Belong to the organisation that orders for them (`labId`). Client roles: own organisation only. Platform roles: may read and update any, may list another organisation's with `?labId=`, and create only in the platform organisation (`resolveLabId`). An order can only reference a patient and a dentist of the order's own ordering organisation (`findLabPatient`, `findLabDentist`).                                                                                                                                       |
| Specifications         | Belong to the organisation of the author; every member of the `client` group in that organisation may list, read, create, edit and delete them. Titles are unique per organisation, compared case-insensitively.                                                                                                                                                                                                                                                                                                                 |
| Orders                 | Visible per 3.3. Only the ordering side (and platform staff) may edit details; only the parties of an order may read or write its chat, files and activity log.                                                                                                                                                                                                                                                                                                                                                                  |
| Files                  | An unattached upload is usable only by its uploader. Once attached, access follows the order.                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Notifications          | Strictly per user. Marking somebody else's notification as read is a silent no-op, as in the mock.                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Subscription, invoices | Belong to the lab; only its admin (`clientAdmin`, `serviceAdmin`) may read or change them. The platform organisation has none.                                                                                                                                                                                                                                                                                                                                                                                                   |
| Settings               | Global; writable by `admin`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Sessions               | Per user.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |

---

## 7. REST API reference

### 7.1 Conventions

| Topic           | Rule                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Base path       | `/api/v1`. Health probes live outside it (`/health/*`).                                                                                                                                                                                                                                                                                                                                                                                                 |
| Format          | Requests and responses are `application/json; charset=utf-8`. Requests with another content type on a state-changing route are rejected.                                                                                                                                                                                                                                                                                                                |
| Authentication  | Session cookie (5.3). Routes marked **public** need none.                                                                                                                                                                                                                                                                                                                                                                                               |
| CSRF            | `X-CSRF-Token` on every authenticated `POST`, `PUT`, `PATCH`, `DELETE` (5.4).                                                                                                                                                                                                                                                                                                                                                                           |
| Timestamps      | ISO 8601, UTC, millisecond precision: `2026-01-05T09:41:00.000Z`. Calendar days are `yyyy-MM-dd` (`dueDate`, `dateOfBirth`).                                                                                                                                                                                                                                                                                                                            |
| Ids             | Opaque strings in `_id` (UUIDs). Orders are addressed by their **order number** (`orderId`, an integer) in paths: `/orders/1001`.                                                                                                                                                                                                                                                                                                                       |
| Money           | Integer minor units (cents). `12050` is 120.50 in the order's `currency`.                                                                                                                                                                                                                                                                                                                                                                               |
| Resource shapes | The TypeScript interfaces in `src/types/*.ts`, unchanged, plus the additions listed in 16.4.                                                                                                                                                                                                                                                                                                                                                            |
| Request bodies  | The zod schemas named in each table (`schemas.ts` of the feature). Strings are trimmed where the schema says so. Unknown properties are ignored, except inside detail forms, where they are rejected. Several schemas take numbers as **strings** because they come from text inputs (`unitPrice`, `turnaroundDays`, `labCapacity`, `autoCompleteHours`, `rushFeePercent`); the API keeps that and converts.                                            |
| Single resource | The bare JSON object, status `200` (or `201` for creation).                                                                                                                                                                                                                                                                                                                                                                                             |
| No content      | `204` with an empty body for operations the frontend types as `Promise<void>`.                                                                                                                                                                                                                                                                                                                                                                          |
| Lists           | Always paginated: query `page` (from 1, default 1) and `pageSize` (default 25, maximum 100). Response envelope below.                                                                                                                                                                                                                                                                                                                                   |
| Sorting         | `sort=<field>` ascending, `sort=-<field>` descending; allowed fields are listed per endpoint.                                                                                                                                                                                                                                                                                                                                                           |
| Filtering       | Named query parameters per endpoint. `search` is a case-insensitive substring match on the listed fields.                                                                                                                                                                                                                                                                                                                                               |
| Idempotency     | `Idempotency-Key: <uuid>` is **required** on `POST /checkout/sessions`, `POST /billing/plan` and `POST /orders/{orderNumber}/cancel`, and accepted on every other `POST`. The key is stored per user for 24 hours with a hash of the body. Same key and same body: the stored response is returned, nothing is executed twice. Same key and a different body: `422 VALIDATION`. A duplicate that arrives while the first is still running waits for it. |
| Errors          | Section 8. Every route can answer `401 UNAUTHORIZED` (no session), `403 UNAUTHORIZED` (role), `403 CSRF`, `400 VALIDATION`, `429 RATE_LIMITED` and `500 INTERNAL`; the tables list only the route-specific codes.                                                                                                                                                                                                                                       |
| Caching         | `Cache-Control: no-store` on every response.                                                                                                                                                                                                                                                                                                                                                                                                            |
| Correlation     | `X-Request-Id` is echoed (or generated) and included in error bodies and logs.                                                                                                                                                                                                                                                                                                                                                                          |
| Versioning      | Additive changes (new optional fields, new endpoints) stay in `v1`. Breaking changes get `/api/v2`.                                                                                                                                                                                                                                                                                                                                                     |

List envelope:

```json
{
  "data": [{ "_id": "0198c2e4-...", "...": "..." }],
  "meta": { "page": 1, "pageSize": 25, "total": 132, "totalPages": 6 }
}
```

The frontend functions return plain arrays today and filter, sort and paginate in the browser. Until the screens pass their filters to the server, each list function loads all pages through one helper (16.2); the endpoints are designed so the screens can switch to server-side paging without an API change.

**Shared field rules** (`src/lib/validation.ts`, `src/features/users/schemas.ts`). The messages are user-facing and must not change.

| Rule                      | Type                                                        | Checks and messages                                                                                                                                                                                                                                                 |
| ------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `emailSchema`             | string, trimmed                                             | empty: "Email address is required"; must match `^[a-zA-Z0-9.!#$%&'*+/=?^_{\|}~-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$` (the character class also contains the backtick): "Email address is invalid". The server additionally lower-cases it before storing and comparing. |
| `contactNumberSchema`     | string, trimmed                                             | empty: "Contact number is required"; shorter than 8: "Contact number must have at least 8 digits"; longer than 15: "Contact number can have at most 15 digits"; not digits only: "Contact number must contain digits only"                                          |
| `nameSchema(label)`       | string, trimmed                                             | empty: "`<label>` is required"; shorter than 3: "`<label>` must have at least 3 characters"                                                                                                                                                                         |
| `addressSchema`           | `country`, `stateName`, `city`, `zipCode`: strings, trimmed | may be empty                                                                                                                                                                                                                                                        |
| `requiredAddressSchema`   | same four fields                                            | empty: "Country is required", "State Name is required", "City is required", "Zip Code is required"                                                                                                                                                                  |
| `newPasswordField(label)` | string                                                      | empty: "`<label>` is required"; shorter than 8: "`<label>` must be at least 8 characters"; longer than 20: "`<label>` must be at most 20 characters"                                                                                                                |

### 7.2 Authentication

| Method   | Path                                                                           | Roles  | Request                                                                       | Success                                                                              | Errors                                                                                                                                            |
| -------- | ------------------------------------------------------------------------------ | ------ | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST`   | `/auth/login`                                                                  | public | `loginSchema`                                                                 | `200` `PublicUser`, sets the session cookie                                          | `401 WRONG_PASSWORD`, `401 USER_NOT_FOUND` (only with `AUTH_REVEAL_UNKNOWN_EMAIL`), `429 ACCOUNT_LOCKED`, `403 INACTIVE_USER`, `401 MFA_REQUIRED` |
| `POST`   | `/auth/signup`                                                                 | public | `signupSchema`, optional `timeZone` (IANA name)                               | `201` `PublicUser`, sets the session cookie                                          | `409 DUPLICATE_EMAIL`                                                                                                                             |
| `POST`   | `/auth/logout`                                                                 | any    | none                                                                          | `204`, clears the cookie                                                             |                                                                                                                                                   |
| `GET`    | `/auth/me`                                                                     | any    | none                                                                          | `200` `PublicUser`                                                                   | `401 UNAUTHORIZED`                                                                                                                                |
| `GET`    | `/auth/csrf`                                                                   | any    | none                                                                          | `200` `{ "csrfToken": string }`                                                      |                                                                                                                                                   |
| `POST`   | `/auth/password/forgot`                                                        | public | `forgotPasswordSchema`                                                        | `204` always                                                                         |                                                                                                                                                   |
| `POST`   | `/auth/password/reset`                                                         | public | `resetPasswordSchema`                                                         | `204`                                                                                | `400 INVALID_TOKEN`                                                                                                                               |
| `POST`   | `/auth/email/verify`                                                           | public | `{ "token": string }`                                                         | `204`                                                                                | `400 INVALID_TOKEN`                                                                                                                               |
| `POST`   | `/auth/email/resend`                                                           | any    | none                                                                          | `204`                                                                                |                                                                                                                                                   |
| `GET`    | `/auth/invitations/{token}`                                                    | public | none                                                                          | `200` `{ "emailAddress", "organizationName", "userRole" }`                           | `400 INVALID_TOKEN`                                                                                                                               |
| `POST`   | `/auth/invitations/accept`                                                     | public | `{ "token", "password", "confirmPassword" }` (rules of `resetPasswordSchema`) | `200` `PublicUser`, sets the session cookie                                          | `400 INVALID_TOKEN`                                                                                                                               |
| `POST`   | `/auth/mfa/setup`, `/auth/mfa/enable`, `/auth/mfa/verify`, `/auth/mfa/disable` | any    | see 5.9                                                                       | see 5.9                                                                              | `400 INVALID_TOKEN` (wrong code)                                                                                                                  |
| `GET`    | `/auth/sessions`                                                               | any    | `page`, `pageSize`                                                            | `200` list of `{ "id", "createdAt", "lastSeenAt", "userAgent", "current": boolean }` |                                                                                                                                                   |
| `DELETE` | `/auth/sessions/{id}`, `/auth/sessions`                                        | any    | none                                                                          | `204`                                                                                | `404 NOT_FOUND`                                                                                                                                   |

Request bodies:

| Schema                 | Field             | Type                                     | Rule                                                                                                                     |
| ---------------------- | ----------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `loginSchema`          | `emailAddress`    | string                                   | `emailSchema`                                                                                                            |
|                        | `password`        | string                                   | empty: "Password is required"; shorter than 4: "Password must have at least 4 characters"; at most 20 characters         |
| `signupSchema`         | `firstName`       | string                                   | `nameSchema("Lab Name")`                                                                                                 |
|                        | `emailAddress`    | string                                   | `emailSchema`                                                                                                            |
|                        | `contactNumber`   | string                                   | `contactNumberSchema`                                                                                                    |
|                        | `userRole`        | `"clientAdmin"` \| `"serviceAdmin"`      | otherwise "Lab type is required"                                                                                         |
|                        | `planId`          | `"starter"` \| `"pro"` \| `"enterprise"` | must be an active plan. Validated but not applied: every new lab starts on `starter` (5.5)                               |
|                        | `password`        | string                                   | `newPasswordField("Password")`                                                                                           |
|                        | `confirmPassword` | string                                   | empty: "Confirm Password is required"; differs from `password`: "Passwords do not match" (reported on `confirmPassword`) |
| `forgotPasswordSchema` | `emailAddress`    | string                                   | `emailSchema`                                                                                                            |
| `resetPasswordSchema`  | `token`           | string                                   | not empty                                                                                                                |
|                        | `password`        | string                                   | `newPasswordField("Password")`                                                                                           |
|                        | `confirmPassword` | string                                   | as in `signupSchema`                                                                                                     |

`PublicUser` (response of every route that returns a user):

| Field                                     | Type                                                     | Notes                                                                    |
| ----------------------------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------ |
| `_id`                                     | string                                                   | User id                                                                  |
| `userId`                                  | number                                                   | `User.displayNo`                                                         |
| `firstName`                               | string                                                   | `User.name`; for the owner of a lab the lab's name (3.4)                 |
| `emailAddress`, `contactNumber`           | string                                                   |                                                                          |
| `userRole`                                | one of the six roles                                     |                                                                          |
| `status`                                  | `"ACTIVE"` \| `"INACTIVE"`                               |                                                                          |
| `mustChangePassword`                      | boolean                                                  | 5.6                                                                      |
| `preferences`                             | `{ "toothNumbering": "fdi" \| "universal" \| "palmer" }` |                                                                          |
| `createId`                                | string, optional                                         | User id of the creating admin; absent for organisation owners            |
| `labId`                                   | string                                                   | **New.** Organisation id; replaces the frontend's `createId ?? _id`      |
| `emailVerified`                           | boolean                                                  | **New.** 5.5                                                             |
| `country`, `stateName`, `city`, `zipCode` | string, optional                                         | Organisation address; present for `admin`, `clientAdmin`, `serviceAdmin` |
| `lab`                                     | `true`, optional                                         | Present for `clientAdmin` and `serviceAdmin`                             |
| `labCapacity`                             | number, optional                                         | Present for `serviceAdmin` when a capacity is set                        |
| `createdAt`                               | string                                                   |                                                                          |

### 7.3 Own profile and password

| Method | Path                | Roles | Request                | Success            | Errors                                                      |
| ------ | ------------------- | ----- | ---------------------- | ------------------ | ----------------------------------------------------------- |
| `PUT`  | `/auth/me`          | any   | `updateProfileSchema`  | `200` `PublicUser` | `409 DUPLICATE_EMAIL` ("Email address already exist")       |
| `POST` | `/auth/me/password` | any   | `changePasswordSchema` | `200` `PublicUser` | `400 INVALID_CURRENT_PASSWORD` ("Invalid current password") |

| Schema                 | Field                                     | Type                                   | Rule                                                                                                                                                                                   |
| ---------------------- | ----------------------------------------- | -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `updateProfileSchema`  | `firstName`                               | string                                 | `nameSchema("First Name")`                                                                                                                                                             |
|                        | `emailAddress`                            | string                                 | `emailSchema`                                                                                                                                                                          |
|                        | `contactNumber`                           | string                                 | `contactNumberSchema`                                                                                                                                                                  |
|                        | `toothNumbering`                          | `"fdi"` \| `"universal"` \| `"palmer"` |                                                                                                                                                                                        |
|                        | `country`, `stateName`, `city`, `zipCode` | string                                 | For `admin`, `clientAdmin`, `serviceAdmin`: `requiredAddressSchema` (the form uses `updateAdminProfileSchema`); written to the organisation. For employee roles: accepted and ignored. |
| `changePasswordSchema` | `currentPassword`                         | string                                 | empty: "Password is required"                                                                                                                                                          |
|                        | `newPassword`                             | string                                 | `newPasswordField("New Password")`                                                                                                                                                     |
|                        | `conPassword`                             | string                                 | empty: "Confirm Password is required"; differs from `newPassword`: "Passwords do not match" (reported on `conPassword`)                                                                |

Behaviour: changing `emailAddress` clears `emailVerifiedAt` and sends a new verification mail to the new address plus a notice to the old one. A successful password change clears `mustChangePassword` and revokes the user's other sessions.

### 7.4 Employees

| Method | Path                     | Roles                                  | Request                                                                                           | Success                                                             | Errors                                                                                                                                                                                     |
| ------ | ------------------------ | -------------------------------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `GET`  | `/users`                 | `admin`, `clientAdmin`, `serviceAdmin` | `page`, `pageSize`, `search` (name, email), `status`, `sort` (`userId`, `firstName`, `createdAt`) | `200` list of `PublicUser` (employees of the caller's organisation) |                                                                                                                                                                                            |
| `GET`  | `/users/{id}`            | same                                   | none                                                                                              | `200` `PublicUser`                                                  | `404 NOT_FOUND` ("User not found")                                                                                                                                                         |
| `POST` | `/users`                 | same                                   | `createEmployeeSchema`                                                                            | `201` `{ "account": PublicUser }`; an invitation is emailed         | `422 VALIDATION` ("This role cannot be created by the current user"), `409 DUPLICATE_EMAIL` ("Email address already exist"), `403 PLAN_LIMIT` ("The `<plan>` plan allows `<n>` employees") |
| `PUT`  | `/users/{id}`            | same                                   | `updateEmployeeSchema`                                                                            | `200` `PublicUser`                                                  | `404 NOT_FOUND`, `409 DUPLICATE_EMAIL`                                                                                                                                                     |
| `POST` | `/users/{id}/invitation` | same                                   | none                                                                                              | `204`; resends the invitation                                       | `404 NOT_FOUND`, `422 VALIDATION` (already accepted)                                                                                                                                       |

| Schema                 | Field                           | Type                       | Rule                                                                                                                                      |
| ---------------------- | ------------------------------- | -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `createEmployeeSchema` | `firstName`                     | string                     | `nameSchema("Full Name")`                                                                                                                 |
|                        | `emailAddress`, `contactNumber` | string                     | `emailSchema`, `contactNumberSchema`                                                                                                      |
|                        | `userRole`                      | one of the six roles       | otherwise "User role is required"; must equal the role the caller may create (3.2)                                                        |
| `updateEmployeeSchema` | `firstName`                     | string                     | `nameSchema("First Name")`                                                                                                                |
|                        | `emailAddress`, `contactNumber` | string                     | as above                                                                                                                                  |
|                        | `userRole`                      | one of the six roles       | "User role is required". Applied only when the caller is `admin`, and then only `admin` or `employee`; otherwise the stored role is kept. |
|                        | `status`                        | `"ACTIVE"` \| `"INACTIVE"` | otherwise "Active status is required". `INACTIVE` revokes the employee's sessions.                                                        |

The checks of `POST /users` run in the mock's order: role, duplicate email, seat limit (9.11).

### 7.5 Labs

A lab is returned in the shape the frontend already uses for it (`Lab = PublicUser`): `_id` and `labId` are the **organisation** id, `userId` is `Organization.displayNo`, `firstName` the organisation's name, `emailAddress` and `contactNumber` those of its owner, `userRole` is `clientAdmin` or `serviceAdmin` according to the type, `status` the organisation's status, `lab` is `true`, the address fields are the organisation's, `labCapacity` is `Organization.capacity` and `availableCapacity` is computed (9.3); both capacity fields are present only for service labs with a capacity. `mustChangePassword`, `preferences` and `emailVerified` are the owner's.

| Method | Path                    | Roles                                  | Request                                                                                                                                     | Success                                                                 | Errors                                               |
| ------ | ----------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- | ---------------------------------------------------- |
| `GET`  | `/labs`                 | `admin`, `employee`                    | `page`, `pageSize`, `search` (name, email), `type` (`clientAdmin` \| `serviceAdmin`), `status`, `sort` (`userId`, `firstName`, `createdAt`) | `200` list of `Lab`                                                     |                                                      |
| `PUT`  | `/labs/own`             | `admin`, `clientAdmin`, `serviceAdmin` | `ownLabSchema`                                                                                                                              | `200` `Lab` (the caller's organisation)                                 | `409 DUPLICATE_EMAIL` ("Lab Email already exist")    |
| `GET`  | `/labs/{id}`            | `admin`                                | none                                                                                                                                        | `200` `Lab`                                                             | `404 NOT_FOUND` ("Lab not found")                    |
| `POST` | `/labs`                 | `admin`                                | `createLabSchema`                                                                                                                           | `201` `{ "account": Lab }`; an invitation is emailed to the lab's admin | `409 DUPLICATE_EMAIL` ("Lab Email already exist")    |
| `PUT`  | `/labs/{id}`            | `admin`                                | `updateLabSchema`                                                                                                                           | `200` `Lab`                                                             | `404 NOT_FOUND`, `409 DUPLICATE_EMAIL`               |
| `POST` | `/labs/{id}/invitation` | `admin`                                | none                                                                                                                                        | `204`                                                                   | `404 NOT_FOUND`, `422 VALIDATION` (already accepted) |

Register `/labs/own` before `/labs/{id}` so the literal segment is not read as an id.

| Schema            | Field                                     | Type                                | Rule                                                                                                                                                                     |
| ----------------- | ----------------------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `createLabSchema` | `firstName`                               | string                              | `nameSchema("Lab Name")`                                                                                                                                                 |
|                   | `emailAddress`, `contactNumber`           | string                              | `emailSchema`, `contactNumberSchema`                                                                                                                                     |
|                   | `userRole`                                | `"clientAdmin"` \| `"serviceAdmin"` | otherwise "Lab type is required"                                                                                                                                         |
|                   | `labCapacity`                             | string                              | digits only, may be empty: "Lab Capacity must be a non-negative value"; required when `userRole` is `serviceAdmin`: "Lab Capacity is required". Ignored for client labs. |
|                   | `country`, `stateName`, `city`, `zipCode` | string                              | `addressSchema` (may be empty)                                                                                                                                           |
| `updateLabSchema` | `firstName`                               | string                              | `nameSchema("First Name")`                                                                                                                                               |
|                   | `emailAddress`, `contactNumber`           | string                              | as above                                                                                                                                                                 |
|                   | `userRole`                                | `"clientAdmin"` \| `"serviceAdmin"` | Validated but not applied: a lab's type never changes                                                                                                                    |
|                   | `labCapacity`                             | string                              | as above; applied to service labs only                                                                                                                                   |
|                   | `status`                                  | `"ACTIVE"` \| `"INACTIVE"`          | otherwise "Active status is required"                                                                                                                                    |
|                   | `country`, `stateName`, `city`, `zipCode` | string                              | `requiredAddressSchema`                                                                                                                                                  |
| `ownLabSchema`    | `firstName`                               | string                              | `nameSchema("First Name")`                                                                                                                                               |
|                   | `emailAddress`, `contactNumber`           | string                              | as above                                                                                                                                                                 |
|                   | `country`, `stateName`, `city`, `zipCode` | string                              | `requiredAddressSchema`                                                                                                                                                  |

Behaviour:

- `POST /labs` creates, in one transaction, the organisation, its owner user (no password), the subscription on the default plan (`starter`), and the invitation.
- `firstName` writes `Organization.name` and the owner's `User.name`; `emailAddress` and `contactNumber` write the owner's `User.email` and `User.contactNumber` (3.4). A changed email is re-verified as in 7.3.
- Setting `status` to `INACTIVE` revokes the sessions of all users of the organisation; a service lab stops receiving new orders. Orders already assigned stay where they are (open question 7).
- Lowering `labCapacity` below the number of open orders is allowed; `availableCapacity` is then `0`.

### 7.6 Products (services and prices)

| Method | Path             | Roles   | Request                                                                                              | Success                                                                                                        | Errors                                                          |
| ------ | ---------------- | ------- | ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| `GET`  | `/products`      | any     | `page`, `pageSize`, `category`, `active`, `search` (name), `sort` (`name`, `unitPrice`, `createdAt`) | `200` list of `Product`. Inactive products are included for `admin` only; `active` is ignored for other roles. |                                                                 |
| `GET`  | `/products/{id}` | `admin` | none                                                                                                 | `200` `Product`                                                                                                | `404 NOT_FOUND` ("Service not found")                           |
| `POST` | `/products`      | `admin` | `productSchema`                                                                                      | `201` `Product`                                                                                                | `409 DUPLICATE_KEY` ("A service with this name already exists") |
| `PUT`  | `/products/{id}` | `admin` | `productSchema`                                                                                      | `200` `Product`                                                                                                | `404 NOT_FOUND`, `409 DUPLICATE_KEY`                            |

| Schema          | Field            | Type                                                       | Rule                                                                                                                                                                                        |
| --------------- | ---------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `productSchema` | `name`           | string                                                     | `nameSchema("Service name")`; unique, compared case-insensitively                                                                                                                           |
|                 | `category`       | `"fixed"` \| `"implant"` \| `"removable"` \| `"appliance"` | otherwise "Category is required"                                                                                                                                                            |
|                 | `unit`           | `"tooth"` \| `"arch"`                                      | otherwise "Unit is required"                                                                                                                                                                |
|                 | `unitPrice`      | string (major units)                                       | empty: "Price is required"; must match `^\d+(\.\d{1,2})?$`: "Price must be a positive amount"; must be above zero: "Price must be greater than zero". Stored as cents: `"120.5"` → `12050`. |
|                 | `turnaroundDays` | string                                                     | empty: "Turnaround is required"; must match `^[1-9]\d*$`: "Turnaround must be a whole number of days"                                                                                       |
|                 | `detailForm`     | `"crownBridge"` \| `"implant"` \| `"none"`                 |                                                                                                                                                                                             |
|                 | `active`         | boolean                                                    |                                                                                                                                                                                             |

`Product` response: `_id`, `key`, `name`, `category`, `unit`, `unitPrice` (cents), `turnaroundDays` (number), `detailForm`, `active`, `createdAt`.

Behaviour: on creation `key` is derived from the name (`toKey`: lower-case, runs of characters other than `a-z0-9` become `-`, leading and trailing `-` removed) and never changes afterwards; a key collision is also `409 DUPLICATE_KEY`. Products are never deleted. Changing a product does not touch orders already placed (9.7). Convert the price with integer arithmetic on the parsed string, not with floating-point multiplication.

### 7.7 Patients

| Method | Path             | Roles          | Request                                                                                                                                                                          | Success                                                                                 | Errors                                |
| ------ | ---------------- | -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | ------------------------------------- |
| `GET`  | `/patients`      | `client` group | `page`, `pageSize`, `search` (first name, last name, patient number), `labId` (organisation id; honoured for platform roles only), `sort` (default `lastName`, then `firstName`) | `200` list of `Patient`                                                                 |                                       |
| `GET`  | `/patients/{id}` | `client` group | none                                                                                                                                                                             | `200` `PatientRecord`: `{ "patient": Patient, "orders": Order[] }`, orders newest first | `404 NOT_FOUND` ("Patient not found") |
| `POST` | `/patients`      | `client` group | `patientSchema`                                                                                                                                                                  | `201` `Patient`, created in the caller's organisation                                   |                                       |
| `PUT`  | `/patients/{id}` | `client` group | `patientSchema`                                                                                                                                                                  | `200` `Patient`                                                                         | `404 NOT_FOUND`                       |

| Schema          | Field         | Type                                        | Rule                                                                                                       |
| --------------- | ------------- | ------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `patientSchema` | `firstName`   | string                                      | `nameSchema("First name")`                                                                                 |
|                 | `lastName`    | string                                      | `nameSchema("Last name")`                                                                                  |
|                 | `dateOfBirth` | string                                      | `""` or `yyyy-MM-dd`: "Date of birth is invalid"; not after today: "Date of birth cannot be in the future" |
|                 | `gender`      | `"female"` \| `"male"` \| `"other"` \| `""` |                                                                                                            |
|                 | `notes`       | string, trimmed                             |                                                                                                            |

`Patient` response: `_id`, `patientNo`, `labId` (organisation id), `firstName`, `lastName`, `dateOfBirth` (`""` when unknown), `gender` (`""` when unknown), `notes`, `createdAt`.

Behaviour: there is no delete (4.8). Renaming a patient is immediately visible on that patient's orders (`prescriptionDetails`). `PatientRecord.orders` holds at most the 100 newest orders; the full history is `GET /orders?patientId=`. Every read of a patient record is written to the audit log.

### 7.8 Dentists

| Method | Path             | Roles          | Request                                                                                             | Success                                               | Errors                                |
| ------ | ---------------- | -------------- | --------------------------------------------------------------------------------------------------- | ----------------------------------------------------- | ------------------------------------- |
| `GET`  | `/dentists`      | `client` group | `page`, `pageSize`, `search` (name, clinic), `labId` (platform roles only), `sort` (default `name`) | `200` list of `Dentist`                               |                                       |
| `GET`  | `/dentists/{id}` | `client` group | none                                                                                                | `200` `Dentist`                                       | `404 NOT_FOUND` ("Dentist not found") |
| `POST` | `/dentists`      | `client` group | `dentistSchema`                                                                                     | `201` `Dentist`, created in the caller's organisation |                                       |
| `PUT`  | `/dentists/{id}` | `client` group | `dentistSchema`                                                                                     | `200` `Dentist`                                       | `404 NOT_FOUND`                       |

| Schema          | Field           | Type            | Rule                          |
| --------------- | --------------- | --------------- | ----------------------------- |
| `dentistSchema` | `name`          | string          | `nameSchema("Dentist name")`  |
|                 | `clinicName`    | string, trimmed | may be empty                  |
|                 | `contactNumber` | string          | `""` or `contactNumberSchema` |
|                 | `emailAddress`  | string          | `""` or `emailSchema`         |
|                 | `licenseNumber` | string, trimmed | may be empty                  |

`Dentist` response: `_id`, `labId`, `name`, `clinicName`, `contactNumber`, `emailAddress`, `licenseNumber`, `createdAt`.

### 7.9 Specifications

| Method   | Path                   | Roles          | Request                                                                          | Success                                                    | Errors                                      |
| -------- | ---------------------- | -------------- | -------------------------------------------------------------------------------- | ---------------------------------------------------------- | ------------------------------------------- |
| `GET`    | `/specifications`      | `client` group | `page`, `pageSize`, `search` (title, description), `sort` (`title`, `createdAt`) | `200` list of `Specification` of the caller's organisation |                                             |
| `GET`    | `/specifications/{id}` | `client` group | none                                                                             | `200` `Specification`                                      | `404 NOT_FOUND` ("Specification not found") |
| `POST`   | `/specifications`      | `client` group | `specificationSchema`                                                            | `201` `Specification`                                      | `409 DUPLICATE_TITLE`                       |
| `PUT`    | `/specifications/{id}` | `client` group | `specificationSchema`                                                            | `200` `Specification`                                      | `404 NOT_FOUND`, `409 DUPLICATE_TITLE`      |
| `DELETE` | `/specifications/{id}` | `client` group | none                                                                             | `204`                                                      | `404 NOT_FOUND`                             |

| Schema                | Field         | Type            | Rule                                                                                                                                             |
| --------------------- | ------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `specificationSchema` | `title`       | string, trimmed | empty: "Title is required"; shorter than 3: "Title must have at least 3 characters"; unique within the organisation, compared case-insensitively |
|                       | `description` | string, trimmed | empty: "Description is required"; shorter than 3: "Description must have at least 3 characters"                                                  |

`Specification` response: `_id`, `title`, `description`, `labId`, `userId` (author), `userName` (author's role when written), `createdAt`.

The mock's message for `DUPLICATE_TITLE` is the legacy string "labId already exists"; the UI switches on the code, so the server may send a clearer message ("A specification with this title already exists"). Deleting a specification does not change orders that copied it.

### 7.10 Orders

`{orderNumber}` is the integer `orderId` of the wire type. Every route first resolves the order inside the caller's scope (3.3); an order outside it is `404 NOT_FOUND` ("Order not found"). Every `Order` in a response is redacted for the caller's role (6.3).

| Method  | Path                            | Roles               | Request                                                   | Success                                                                                    | Errors                                                                                                                                                       |
| ------- | ------------------------------- | ------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `GET`   | `/orders`                       | any                 | query below                                               | `200` list of `Order`                                                                      |                                                                                                                                                              |
| `GET`   | `/orders/{orderNumber}`         | any                 | none                                                      | `200` `Order`                                                                              | `404 NOT_FOUND`                                                                                                                                              |
| `GET`   | `/orders/{orderNumber}/events`  | any                 | `page`, `pageSize`                                        | `200` list of `OrderEvent`, oldest first; `payout_updated` entries only for platform roles | `404 NOT_FOUND`                                                                                                                                              |
| `PATCH` | `/orders/{orderNumber}/status`  | any, per 9.1        | `updateOrderStatusSchema`                                 | `200` `Order`                                                                              | `404 NOT_FOUND`, `409 INVALID_TRANSITION` ("An order cannot go from `<from>` to `<to>` here"), `422 VALIDATION` ("Carrier and tracking number are required") |
| `PUT`   | `/orders/{orderNumber}/details` | `client` group      | `updateOrderDetailsSchema`                                | `200` `Order`                                                                              | `404 NOT_FOUND`, `422 VALIDATION` ("A finished order cannot be edited", "Patient not found", "Dentist not found")                                            |
| `POST`  | `/orders/{orderNumber}/cancel`  | `admin`, `employee` | `cancelOrderSchema`; `Idempotency-Key`                    | `200` `Order`                                                                              | `404 NOT_FOUND`, `409 INVALID_TRANSITION` ("A `<status>` order cannot be cancelled")                                                                         |
| `PUT`   | `/orders/{orderNumber}/payout`  | `admin`             | `{ "status": "unpaid" \| "paid" }` (`payoutStatusSchema`) | `200` `Order`                                                                              | `404 NOT_FOUND`, `422 VALIDATION` ("Only completed orders are paid out")                                                                                     |

Query of `GET /orders`:

| Parameter                                                  | Type                                                                              | Rule                                                                                                                          |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `page`, `pageSize`                                         | integer                                                                           | 7.1                                                                                                                           |
| `status`                                                   | one of `ASSIGNED`, `IN PROCESS`, `PENDING`, `DELIVERED`, `COMPLETED`, `CANCELLED` | omit for all (the dashboard's "all" filter)                                                                                   |
| `search`                                                   | string                                                                            | matches the order number as text, or the patient's first name; the patient part is ignored for service roles (`filterOrders`) |
| `sort`                                                     | `orderId` (default), `updatedAt`, `patientFirstName`, each with optional `-`      | `patientFirstName` falls back to `orderId` for service roles                                                                  |
| `priority`                                                 | `standard` \| `rush`                                                              | optional                                                                                                                      |
| `overdue`                                                  | `true`                                                                            | due date before today and status not `DELIVERED`, `COMPLETED`, `CANCELLED` (`isOverdue`)                                      |
| `patientId`, `dentistId`                                   | id                                                                                | not available to service roles                                                                                                |
| `labId`, `serviceId`                                       | organisation id                                                                   | platform roles only                                                                                                           |
| `createdFrom`, `createdTo`, `completedFrom`, `completedTo` | timestamp                                                                         | optional ranges                                                                                                               |

| Schema                     | Field                       | Type                                 | Rule                                                                                    |
| -------------------------- | --------------------------- | ------------------------------------ | --------------------------------------------------------------------------------------- |
| `updateOrderStatusSchema`  | `status`                    | order status                         | must be reachable for the caller right now (9.1)                                        |
|                            | `carrier`, `trackingNumber` | string, trimmed, optional            | both required when `status` is `DELIVERED` and the order's shipping method is `courier` |
| `updateOrderDetailsSchema` | `patientId`                 | string                               | empty: "Patient is required"; must be a patient of the order's ordering organisation    |
|                            | `dentistId`                 | string                               | empty: "Dentist is required"; must be a dentist of the order's ordering organisation    |
|                            | `crownAndBridged`           | array of `crownBridgeDetailSchema`   | replaces all crown and bridge details of the order (9.9)                                |
|                            | `dentalImplant`             | array of `dentalImplantDetailSchema` | replaces all implant details of the order (9.9)                                         |
| `cancelOrderSchema`        | `reason`                    | string, trimmed                      | empty: "Reason is required"; shorter than 3: "Reason must be at least 3 characters"     |

Detail entries (`src/features/orders/schemas.ts`, types in `src/types/order.ts`). Both have `index` (integer: position of the item in `serviceDetails`) and `teethName` (integer: the item's tooth or arch code); every other field is optional.

| Schema                      | Optional fields                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `crownBridgeDetailSchema`   | strings: `restorationType`, `brand_type`, `note`, `occlusion`, `contact`, `ofFoils`, `comments`, `marginAdaptation`, `labialMargin`, `ponticDesign`, `contacts`, `stampShade`, `bodyShade`, `chroma`, `cValue`, `translucency`, `characterization`, `surfaceAnatomy`, `halo`, `imagingmm`, `lvi`, `rl`, `mm`, `mm1`, `openingVerticalMm`, `LengthOfCentralsMm`, `preMm`, `post`, `articulatorDesired`; `"yes"` \| `"no"`: `shiftMidline`, `prepMatrix`, `tempMatrix`, `incisalMatrix`, `biteMatrix`, `openingVertical`; string arrays: `imagingBeforeOption`, `diagnosticOption`, `articulatorOption`, `incisalEmbrasureOption` |
| `dentalImplantDetailSchema` | strings: `implant`, `specifyImplant`, `restoration`, `products`, `denture`, `fixedImplant`, `attachment`, `fixedRemovable`, `customAbutment`, `facial`, `mesial`, `lingual`, `distal`, `abutmentMarginDesign`, `abutmentEmergency`, `typeOf`, `detailsOf`, `additional`, `procedure`, `teeth`, `tissue`, `implantsAndPontics`                                                                                                                                                                                                                                                                                                   |

Server limits on top of the schemas (the schemas have none): each string at most 2,000 characters, each list at most 20 entries of at most 200 characters.

`OrderEvent` response: `_id`, `orderId` (number), `type`, `actorId` (`null` for the system), `actorRole` (`null` for the system), `fromStatus`, `toStatus`, `note` (the last three only when set), `createdAt`.

Orders are created only through checkout (7.12); there is no `POST /orders`.

### 7.11 Messages

| Method | Path                             | Roles                  | Request                          | Success                               | Errors                                                                 |
| ------ | -------------------------------- | ---------------------- | -------------------------------- | ------------------------------------- | ---------------------------------------------------------------------- |
| `GET`  | `/orders/{orderNumber}/messages` | any party of the order | `page`, `pageSize` (default 100) | `200` list of `Message`, oldest first | `404 NOT_FOUND`                                                        |
| `POST` | `/orders/{orderNumber}/messages` | any party of the order | `messageSchema`                  | `201` `Message`                       | `404 NOT_FOUND`, `422 VALIDATION` ("The chat of this order is closed") |

| Schema          | Field         | Type                  | Rule                                                                                                                                |
| --------------- | ------------- | --------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `messageSchema` | `message`     | string, trimmed       | may be empty only when a file is attached; otherwise "Message is required" (reported on `message`). Server limit: 5,000 characters. |
|                 | `messageFile` | `OrderFile`, optional | only `id` is used: an upload of the caller that is complete and not yet attached (11.2)                                             |

`Message` response: `_id`, `orderId` (number), `sender` (user id), `senderName` (sender's role at that time), `message`, `messageFile` (when attached), `createdAt`.

Behaviour (`sendMessage`): the chat is open while the order is `IN PROCESS`, `PENDING` or `DELIVERED` (`canSendMessages`). In one transaction: insert the message, attach the file, update `Order.lastMessageRole` and, when the sender is a client role, `Order.clientHasMessaged`, and write the notification event (12.1). Sending a message does not change `Order.updatedAt`. Messages cannot be edited or deleted.

### 7.12 Quote and checkout

Replaces `getQuote()` and `checkout()` of `src/features/order-wizard/api.ts`. The flow is described in 10.2.

| Method   | Path                      | Roles                  | Request                                      | Success                                                 | Errors                                                                          |
| -------- | ------------------------- | ---------------------- | -------------------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `POST`   | `/checkout/quote`         | `client` group         | `orderDraftSchema`                           | `200` `OrderQuote`                                      | `422 VALIDATION` (item rules below)                                             |
| `POST`   | `/checkout/sessions`      | `client` group         | `{ "draft": OrderDraft }`; `Idempotency-Key` | `201` checkout session with `clientSecret`              | `403 EMAIL_NOT_VERIFIED`, `403 PLAN_LIMIT`, `422 VALIDATION`, `409 NO_CAPACITY` |
| `GET`    | `/checkout/sessions/{id}` | creator of the session | none                                         | `200` checkout session                                  | `404 NOT_FOUND`                                                                 |
| `DELETE` | `/checkout/sessions/{id}` | creator of the session | none                                         | `204`; cancels the PaymentIntent of a `PENDING` session | `404 NOT_FOUND`, `409 INVALID_TRANSITION` (already paid)                        |

| Schema             | Field                                                  | Type                                     | Rule                                                                                                            |
| ------------------ | ------------------------------------------------------ | ---------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `orderDraftSchema` | `patientId`                                            | string                                   | empty: "Patient is required"                                                                                    |
|                    | `dentistId`                                            | string                                   | empty: "Dentist is required"                                                                                    |
|                    | `prescriptionComments`                                 | string                                   | free text; server limit 5,000 characters                                                                        |
|                    | `labSpecificationId`                                   | string                                   | id of a specification of the caller's organisation, or `""`. An unknown id is treated as none (as in the mock). |
|                    | `files`                                                | array of `OrderFile`                     | only `id` and `kind` are used; each must be a complete, unattached upload of the caller (11.2); at most 20      |
|                    | `dueDate`                                              | string                                   | `yyyy-MM-dd`, otherwise "Due date is required"                                                                  |
|                    | `priority`                                             | `"standard"` \| `"rush"`                 |                                                                                                                 |
|                    | `shippingMethod`                                       | `"courier"` \| `"pickup"` \| `"digital"` |                                                                                                                 |
|                    | `serviceDetails`                                       | array, at least one                      | otherwise "please add at least one service"                                                                     |
|                    | `serviceDetails[].teethName`                           | integer                                  | a tooth (11-18, 21-28, 31-38, 41-48) or an arch (1, 2), otherwise "Unknown tooth or arch"                       |
|                    | `serviceDetails[].productId`                           | string                                   | not empty                                                                                                       |
|                    | `serviceDetails[].serviceType`, `.brand_type`, `.note` | string                                   | may be empty; server limit 500 characters each                                                                  |
|                    | `crownAndBridged`, `dentalImplant`                     | arrays of detail entries                 | 7.10                                                                                                            |

`OrderQuote` (`src/features/orders/pricing.ts`): `{ "lines": [{ "productId", "productName", "quantity", "unitPrice", "total" }], "subtotal", "rushFee", "total" }`, all amounts in cents (9.6).

Checkout session response:

| Field          | Type                                                      | Notes                                                                        |
| -------------- | --------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `checkoutId`   | string                                                    |                                                                              |
| `status`       | `"PENDING"` \| `"COMPLETED"` \| `"FAILED"` \| `"EXPIRED"` |                                                                              |
| `clientSecret` | string                                                    | Stripe client secret of the PaymentIntent; only while `PENDING`              |
| `quote`        | `OrderQuote`                                              | the amount that will be charged is `quote.total`                             |
| `currency`     | currency code                                             |                                                                              |
| `expiresAt`    | timestamp                                                 | 30 minutes after creation                                                    |
| `order`        | `Order`                                                   | only when `COMPLETED`                                                        |
| `error`        | `{ "code", "message" }`                                   | only when `FAILED`, for example `NO_CAPACITY`; the payment has been refunded |

`POST /checkout/sessions` runs every check of 9.8 before a PaymentIntent is created. `422 VALIDATION` messages, in the order the mock raises them: "Patient not found", "Dentist not found", "This service is not available", "`<product>` is ordered per `<unit>`", "Only one service can be ordered per tooth or arch", "The due date is earlier than the lab can deliver", "The order total must be greater than zero".

### 7.13 Payments

| Method | Path                   | Roles                                                  | Request  | Success                                                                                                            | Errors                   |
| ------ | ---------------------- | ------------------------------------------------------ | -------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------ |
| `GET`  | `/payments/saved-card` | every role except `serviceEmployee`                    | none     | `200` `{ "brand", "last4", "expMonth", "expYear" }` of the organisation's default Stripe payment method, or `null` |                          |
| `POST` | `/webhooks/stripe`     | public; authenticated by the `Stripe-Signature` header | raw body | `200`                                                                                                              | `400` on a bad signature |

The mock's `getSavedCard()` returns a complete test card (`SavedCard.card`) for autofill. A server never holds a card number, so the response is reduced to what Stripe exposes; the Payment Element offers saved payment methods itself. Card data is never sent to this API (10.1).

### 7.14 Payouts

| Method | Path               | Roles   | Request                                                                                                                                     | Success                                                                                                                                                                | Errors |
| ------ | ------------------ | ------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| `GET`  | `/payouts/orders`  | `admin` | `page`, `pageSize`, `year`, `month` (1-12, requires `year`), `labId` (matches the ordering **or** the service organisation), `payoutStatus` | `200` list of completed `Order`, unredacted                                                                                                                            |        |
| `GET`  | `/payouts/summary` | `admin` | `year`, `month`, `labId`, `payoutStatus`                                                                                                    | `200` `{ "count", "total", "tenPercent", "actualTotal", "currency", "byServiceLab": [{ "labId", "orderCount", "total", "paid", "unpaid" }] }`, amounts in cents (9.12) |        |
| `GET`  | `/payouts/export`  | `admin` | same filters                                                                                                                                | `200` `text/csv` with the columns of `payoutToCsv`                                                                                                                     |        |

Access: the `/payout` page is guarded for the platform `admin` (`superAdmin` group), so all three endpoints are `admin` only, as `listPayoutOrders()` is in the mock (1.4).

`listPayoutOrders()` returns all completed orders; the page filters them in the browser (`filterPayoutOrders`), adds them up (`getPayoutTotals`, `groupByServiceLab`) and exports them (`payoutToCsv`). The server offers the same filters as query parameters, a summary and an export, because none of that can be done in the browser once the list is paginated. The payout page also loads `GET /labs` for the lab filter and lab names. Setting the payout status is `PUT /orders/{orderNumber}/payout` (7.10).

### 7.15 Plans and billing

| Method | Path                      | Roles                         | Request                                            | Success                                                                                | Errors                                                                                                                                                                                        |
| ------ | ------------------------- | ----------------------------- | -------------------------------------------------- | -------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET`  | `/plans`                  | public                        | none                                               | `200` list of `Plan` (active plans, by `sortOrder`)                                    |                                                                                                                                                                                               |
| `GET`  | `/billing`                | `clientAdmin`, `serviceAdmin` | none                                               | `200` `BillingOverview`                                                                | `404 NOT_FOUND` ("This lab has no subscription")                                                                                                                                              |
| `POST` | `/billing/plan`           | `clientAdmin`, `serviceAdmin` | `{ "planId" }` (`planIdSchema`); `Idempotency-Key` | `200` `{ "overview": BillingOverview, "clientSecret": string \| null }`                | `422 VALIDATION` ("The lab is already on this plan"), `403 PLAN_LIMIT` ("The `<plan>` plan allows `<seats>` employees; this lab has `<used>`"), `403 EMAIL_NOT_VERIFIED`, `402 CARD_DECLINED` |
| `POST` | `/billing/setup-intent`   | `clientAdmin`, `serviceAdmin` | none                                               | `200` `{ "clientSecret" }` for saving a card with the Payment Element                  |                                                                                                                                                                                               |
| `POST` | `/billing/portal-session` | `clientAdmin`, `serviceAdmin` | none                                               | `200` `{ "url" }` of a Stripe customer portal session (update card, download invoices) |                                                                                                                                                                                               |

`Plan` response (`src/types/billing.ts`): `id` (the plan key: `starter`, `pro`, `enterprise`), `name`, `description`, `monthlyPrice` (cents), `seats` (number or `null`), `ordersPerMonth` (number or `null`), `features` (string array).

`BillingOverview`: `subscription` (`_id`, `labId`, `planId`, `startedAt`, `currentPeriodStart`, `currentPeriodEnd`), `plan`, `seatsUsed`, `ordersThisMonth`, `invoices` (newest first; each `_id`, `invoiceNo`, `labId`, `planId`, `amount`, `currency`, `last4`, `periodStart`, `periodEnd`, `createdAt`). `invoices` holds the newest 24.

`changePlan()` in the mock takes a card and charges it. The server takes only `planId`; `clientSecret` is set when Stripe needs the customer to confirm a payment (first paid plan, or authentication required) and `null` when the change is already effective. The flow is in 10.5; the limits are in 9.11.

### 7.16 Files

| Method   | Path                   | Roles                                                                                   | Request                                           | Success                                                                                                  | Errors                                                                       |
| -------- | ---------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `POST`   | `/files`               | any                                                                                     | `{ "name", "size", "type", "kind"?, "orderId"? }` | `201` `{ "file": OrderFile, "upload": { "partSize", "parts": [{ "partNumber", "url" }], "expiresAt" } }` | `422 VALIDATION` (type or size), `404 NOT_FOUND` (order), `507 STORAGE_FULL` |
| `POST`   | `/files/{id}/complete` | uploader                                                                                | `{ "parts": [{ "partNumber", "etag" }] }`         | `200` `OrderFile`                                                                                        | `404 NOT_FOUND`, `422 VALIDATION` (size mismatch, missing parts)             |
| `DELETE` | `/files/{id}`          | uploader                                                                                | none                                              | `204`; only for files not yet attached                                                                   | `404 NOT_FOUND`, `409 INVALID_TRANSITION` (attached)                         |
| `GET`    | `/files/{id}/download` | anyone who may see the order the file belongs to, or the uploader of an unattached file | none                                              | `200` `{ "url", "expiresAt" }`                                                                           | `404 NOT_FOUND`, `409 INVALID_TRANSITION` (not scanned yet or rejected)      |

| Field     | Type                                                   | Rule                                                                                                                                    |
| --------- | ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| `name`    | string                                                 | 1-255 characters; extension must be one of `pdf`, `jpg`, `jpeg`, `png`, `stl`, `ply`, `obj` (case-insensitive)                          |
| `size`    | integer                                                | 1 to 52,428,800 bytes (50 MB, `MAX_FILE_BYTES`)                                                                                         |
| `type`    | string                                                 | MIME type reported by the browser; may be empty                                                                                         |
| `kind`    | `"prescription"` \| `"scan"` \| `"photo"` \| `"other"` | optional; default from the extension as in `guessFileKind`: `stl`/`ply`/`obj` → `scan`, `jpg`/`jpeg`/`png` → `photo`, otherwise `other` |
| `orderId` | integer                                                | required for a chat attachment by a service role: the order whose chat it is for; the chat must be open                                 |

`OrderFile` response: `id`, `name`, `size`, `type`, `kind` (the wire type of `src/types/order.ts`; `url` is not used for stored files), plus the optional scan state `scan` (11.3). Details in section 11.

### 7.17 Notifications

| Method | Path                          | Roles | Request                                                                            | Success                                                 | Errors |
| ------ | ----------------------------- | ----- | ---------------------------------------------------------------------------------- | ------------------------------------------------------- | ------ |
| `GET`  | `/notifications`              | any   | `page`, `pageSize` (default 50, the mock's `MAX_NOTIFICATIONS`), `unread` (`true`) | `200` list of the caller's `Notification`, newest first |        |
| `GET`  | `/notifications/unread-count` | any   | none                                                                               | `200` `{ "count": number }`                             |        |
| `POST` | `/notifications/{id}/read`    | any   | none                                                                               | `204`; a foreign, unknown or already read id is a no-op |        |
| `POST` | `/notifications/read-all`     | any   | none                                                                               | `204`                                                   |        |

`Notification` response: `_id`, `userId`, `type`, `orderId` (number), `title`, `body`, `readAt` (`null` when unread), `createdAt`.

### 7.18 Settings

| Method | Path        | Roles   | Request          | Success          | Errors |
| ------ | ----------- | ------- | ---------------- | ---------------- | ------ |
| `GET`  | `/settings` | any     | none             | `200` `Settings` |        |
| `PUT`  | `/settings` | `admin` | `settingsSchema` | `200` `Settings` |        |

| Schema           | Field               | Type                                     | Rule                                                                                                                                                                  |
| ---------------- | ------------------- | ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `settingsSchema` | `autoCompleteHours` | string                                   | empty: "Auto-complete period is required"; not digits: "Auto-complete period must be a whole number"; outside 1-720: "Auto-complete period must be between 1 and 720" |
|                  | `rushFeePercent`    | string                                   | empty: "Rush fee is required"; not digits: "Rush fee must be a whole number"; outside 0-200: "Rush fee must be between 0 and 200"                                     |
|                  | `currency`          | `"USD"` \| `"CAD"` \| `"EUR"` \| `"GBP"` |                                                                                                                                                                       |

`Settings` response: `{ "autoCompleteHours": number, "rushFeePercent": number, "currency": string }`.

Behaviour: a new `rushFeePercent` or `currency` applies to quotes and checkout sessions created afterwards; existing orders and pending checkout sessions keep theirs. A new `autoCompleteHours` re-computes `autoCompleteAt` of every `DELIVERED` order (9.4), because the mock evaluates the current setting each time. Changing `currency` while orders in the old currency exist is allowed by the mock; see open question 6.

### 7.19 Other endpoints

| Method | Path                        | Roles   | Request                                                                                           | Success                             | Notes                                              |
| ------ | --------------------------- | ------- | ------------------------------------------------------------------------------------------------- | ----------------------------------- | -------------------------------------------------- |
| `POST` | `/newsletter/subscriptions` | public  | `newsletterSchema`: `{ "emailAddress" }` (`emailSchema`)                                          | `204`, also when already subscribed | Stored lower-cased; rate-limited per IP            |
| `POST` | `/realtime/tickets`         | any     | none                                                                                              | `200` `{ "ticket", "expiresAt" }`   | One-time ticket for the WebSocket handshake (12.3) |
| `GET`  | `/audit-logs`               | `admin` | `page`, `pageSize`, `actorId`, `organizationId`, `action`, `entityType`, `entityId`, `from`, `to` | `200` list of audit entries         | Server addition; no UI yet                         |
| `GET`  | `/health/live`              | public  | none                                                                                              | `200`                               | Process is up (outside `/api/v1`)                  |
| `GET`  | `/health/ready`             | public  | none                                                                                              | `200` or `503`                      | Database, Redis and object storage reachable       |

The analytics page computes its figures in the browser from `listOrders()` (`src/features/analytics/analytics.ts`). That keeps working through `GET /orders` while volumes are small; a server-side `GET /analytics/overview` should replace it before a lab reaches a few thousand orders (open question 19).

### 7.20 Function-to-endpoint map

Every export of every `src/features/*/api.ts`, in file order. "Internal" marks helpers that take the mock database as an argument; they are not network calls and become server-side service methods.

| File                    | Export                            | Endpoint or server counterpart                                                                                                                             |
| ----------------------- | --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `auth/api.ts`           | `MAX_FAILED_LOGINS`, `LOCKOUT_MS` | Constants of the lockout rule (5.2); server configuration                                                                                                  |
|                         | `login`                           | `POST /auth/login`                                                                                                                                         |
|                         | `signup`                          | `POST /auth/signup`                                                                                                                                        |
|                         | `PasswordResetMail` (type)        | Removed: the mail is sent, not returned (5.7)                                                                                                              |
|                         | `requestPasswordReset`            | `POST /auth/password/forgot`                                                                                                                               |
|                         | `resetPassword`                   | `POST /auth/password/reset`                                                                                                                                |
|                         | `getProfile`                      | `GET /auth/me`                                                                                                                                             |
|                         | `logout`                          | `POST /auth/logout`                                                                                                                                        |
|                         | `subscribeNewsletter`             | `POST /newsletter/subscriptions`                                                                                                                           |
|                         | `resetDemoData`                   | No endpoint, by design. Demo-only; replaced by `prisma db seed` in non-production environments (4.10). Remove the "reset demo data" control with the mock. |
| `users/api.ts`          | `listEmployees`                   | `GET /users`                                                                                                                                               |
|                         | `getEmployee`                     | `GET /users/{id}`                                                                                                                                          |
|                         | `createEmployee`                  | `POST /users`                                                                                                                                              |
|                         | `updateEmployee`                  | `PUT /users/{id}`                                                                                                                                          |
|                         | `updateProfile`                   | `PUT /auth/me`                                                                                                                                             |
|                         | `changePassword`                  | `POST /auth/me/password`                                                                                                                                   |
| `labs/api.ts`           | `Lab`, `ServiceCapacity` (types)  | Wire shape of 7.5; `ServiceCapacity` is internal                                                                                                           |
|                         | `listLabs`                        | `GET /labs`                                                                                                                                                |
|                         | `getLab`                          | `GET /labs/{id}`                                                                                                                                           |
|                         | `startSubscription`               | Internal: `BillingService.startSubscription()`, called by sign-up and `POST /labs`                                                                         |
|                         | `createLab`                       | `POST /labs`                                                                                                                                               |
|                         | `updateLab`                       | `PUT /labs/{id}`                                                                                                                                           |
|                         | `updateOwnLab`                    | `PUT /labs/own`                                                                                                                                            |
|                         | `pickServiceLab`                  | Internal: `OrganizationsService.pickServiceLab()` (9.3)                                                                                                    |
| `orders/api.ts`         | `findVisibleOrder`                | Internal: `OrdersService.findVisible()` through the scoped client (4.6)                                                                                    |
|                         | `listOrders`                      | `GET /orders`                                                                                                                                              |
|                         | `getOrder`                        | `GET /orders/{orderNumber}`                                                                                                                                |
|                         | `listPayoutOrders`                | `GET /payouts/orders`                                                                                                                                      |
|                         | `listOrderEvents`                 | `GET /orders/{orderNumber}/events`                                                                                                                         |
|                         | `quoteDraft`                      | Internal: `CheckoutService.quote()`; exposed through `POST /checkout/quote`                                                                                |
|                         | `assertOrderable`                 | Internal: `CheckoutService.assertOrderable()`; runs in `POST /checkout/sessions` and again when the order is created (9.8)                                 |
|                         | `insertOrder`                     | Internal: `CheckoutService.createOrderFromSession()`, run by the Stripe webhook (10.3)                                                                     |
|                         | `updateOrderStatus`               | `PATCH /orders/{orderNumber}/status`                                                                                                                       |
|                         | `updateOrderDetails`              | `PUT /orders/{orderNumber}/details`                                                                                                                        |
|                         | `cancelOrder`                     | `POST /orders/{orderNumber}/cancel`                                                                                                                        |
|                         | `setPayoutStatus`                 | `PUT /orders/{orderNumber}/payout`                                                                                                                         |
| `order-details/api.ts`  | `listMessages`                    | `GET /orders/{orderNumber}/messages`                                                                                                                       |
|                         | `sendMessage`                     | `POST /orders/{orderNumber}/messages`                                                                                                                      |
| `order-wizard/api.ts`   | `getQuote`                        | `POST /checkout/quote`                                                                                                                                     |
|                         | `checkout`                        | `POST /checkout/sessions`, then Stripe.js confirmation in the browser, then `GET /checkout/sessions/{id}` until `COMPLETED` (10.2)                         |
| `payments/api.ts`       | `SavedCard`, `Charge` (types)     | `SavedCard` shrinks to brand, last 4 and expiry; `Charge` is removed                                                                                       |
|                         | `getSavedCard`                    | `GET /payments/saved-card`                                                                                                                                 |
|                         | `chargeCard`                      | No endpoint, by design. Card data must not reach this API; the charge is confirmed by Stripe.js with the `clientSecret` (10.1). Delete the function.       |
| `pricing/api.ts`        | `listProducts`                    | `GET /products`                                                                                                                                            |
|                         | `getProduct`                      | `GET /products/{id}`                                                                                                                                       |
|                         | `createProduct`                   | `POST /products`                                                                                                                                           |
|                         | `updateProduct`                   | `PUT /products/{id}`                                                                                                                                       |
| `patients/api.ts`       | `listPatients`                    | `GET /patients`                                                                                                                                            |
|                         | `PatientRecord` (type)            | Response of `GET /patients/{id}`                                                                                                                           |
|                         | `getPatient`                      | `GET /patients/{id}`                                                                                                                                       |
|                         | `createPatient`                   | `POST /patients`                                                                                                                                           |
|                         | `updatePatient`                   | `PUT /patients/{id}`                                                                                                                                       |
| `dentists/api.ts`       | `listDentists`                    | `GET /dentists`                                                                                                                                            |
|                         | `getDentist`                      | `GET /dentists/{id}`                                                                                                                                       |
|                         | `createDentist`                   | `POST /dentists`                                                                                                                                           |
|                         | `updateDentist`                   | `PUT /dentists/{id}`                                                                                                                                       |
| `specifications/api.ts` | `listSpecifications`              | `GET /specifications`                                                                                                                                      |
|                         | `getSpecification`                | `GET /specifications/{id}`                                                                                                                                 |
|                         | `createSpecification`             | `POST /specifications`                                                                                                                                     |
|                         | `updateSpecification`             | `PUT /specifications/{id}`                                                                                                                                 |
|                         | `deleteSpecification`             | `DELETE /specifications/{id}`                                                                                                                              |
| `notifications/api.ts`  | `listNotifications`               | `GET /notifications`                                                                                                                                       |
|                         | `markNotificationRead`            | `POST /notifications/{id}/read`                                                                                                                            |
|                         | `markAllNotificationsRead`        | `POST /notifications/read-all`                                                                                                                             |
| `settings/api.ts`       | `getSettings`                     | `GET /settings`                                                                                                                                            |
|                         | `saveSettings`                    | `PUT /settings`                                                                                                                                            |
| `billing/api.ts`        | `getBillingOverview`              | `GET /billing`                                                                                                                                             |
|                         | `changePlan`                      | `POST /billing/plan`                                                                                                                                       |

Two helpers outside the `api.ts` files also become network calls: `storeFile()` and `loadFile()` in `src/lib/files.ts` map to `POST /files` + `POST /files/{id}/complete` and to `GET /files/{id}/download` (section 11).

---

## 8. Error contract

### 8.1 Shape

Every response with a status of 400 or above has this body and nothing else:

```json
{
  "error": {
    "code": "DUPLICATE_EMAIL",
    "message": "Email address already exist",
    "requestId": "0198c2e4-7a1b-7c3e-9f5d-2b6a4c8e1f00",
    "fields": [{ "path": "emailAddress", "message": "Email address already exist" }],
    "retryAfter": 42
  }
}
```

| Property     | Presence                                                       | Meaning                                                                                                    |
| ------------ | -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `code`       | always                                                         | Stable identifier the UI switches on (`isApiError(error, code)`). One of the codes in 8.2.                 |
| `message`    | always                                                         | Human-readable English text. For logs and as a fallback toast; the UI decides its own wording from `code`. |
| `requestId`  | always                                                         | Same value as the `X-Request-Id` response header.                                                          |
| `fields`     | `VALIDATION` from schema validation; optional on `DUPLICATE_*` | Per-field messages (8.3).                                                                                  |
| `retryAfter` | `ACCOUNT_LOCKED`, `RATE_LIMITED`                               | Seconds; also sent as the `Retry-After` header.                                                            |

Nothing else is ever sent: no stack trace, no SQL, no Prisma error text, no internal identifiers. The global exception filter logs the original error with the request id and maps it:

| Thrown                                                                 | Answer                                                                                                                                                                                                                                    |
| ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ApiException(code, message)` raised by a service                      | The code's status from 8.2                                                                                                                                                                                                                |
| Schema validation failure in the pipe                                  | `400 VALIDATION` with `fields`                                                                                                                                                                                                            |
| Malformed JSON, wrong content type, body larger than the limit         | `400 VALIDATION` (`413` for the size limit)                                                                                                                                                                                               |
| Unknown route                                                          | `404 NOT_FOUND`                                                                                                                                                                                                                           |
| Throttler rejection                                                    | `429 RATE_LIMITED`                                                                                                                                                                                                                        |
| Prisma unique-constraint violation that the service did not anticipate | `409` with the matching `DUPLICATE_*` code when the constraint is one of the known ones, otherwise `500 INTERNAL` (the Prisma error codes for unique violation and record-not-found are `P2002` and `P2025`; verify against current docs) |
| Anything else                                                          | `500 INTERNAL` with the message "Something went wrong"                                                                                                                                                                                    |

### 8.2 Codes

All seventeen codes of `API_ERROR_CODES` in `src/lib/api-error.ts`:

| Code                       | HTTP  | Raised when                                                                                                                                                                                                                                       | Message in the mock                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| -------------------------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `UNAUTHORIZED`             | `401` | No session cookie, or the session is unknown, expired or revoked, or its user or organisation is inactive.                                                                                                                                        | "You are not authorized"                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `UNAUTHORIZED`             | `403` | The caller is signed in but the role may not use the route (6.2), or `mustChangePassword` is still set (5.6). The mock uses the one code for both cases; the status tells them apart, and only `401` makes the frontend return to the login page. | "You are not authorized"                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `NOT_FOUND`                | `404` | The addressed resource does not exist **or is outside the caller's scope**: order, user, lab, product, patient, dentist, specification, file, subscription, checkout session.                                                                     | "Order not found", "User not found", "Lab not found", "Service not found", "Patient not found", "Dentist not found", "Specification not found", "This lab has no subscription"                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `VALIDATION`               | `400` | The body, query or path parameters fail their schema. Carries `fields`.                                                                                                                                                                           | (zod messages)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `VALIDATION`               | `422` | The request is well-formed but breaks a business rule that is not a state conflict.                                                                                                                                                               | "This role cannot be created by the current user"; "Patient not found" / "Dentist not found" (a referenced id that is not the organisation's); "This service is not available"; "`<product>` is ordered per `<unit>`"; "Only one service can be ordered per tooth or arch"; "The due date is earlier than the lab can deliver"; "The order total must be greater than zero"; "Carrier and tracking number are required"; "A finished order cannot be edited"; "The chat of this order is closed"; "Only completed orders are paid out"; "The lab is already on this plan"; "A card is required for a paid plan" (mock only) |
| `USER_NOT_FOUND`           | `401` | Login with an email that has no account. **Not sent by default**: the server answers `WRONG_PASSWORD` instead so that accounts cannot be enumerated (5.2). Sent only with `AUTH_REVEAL_UNKNOWN_EMAIL=true`.                                       | "No user found. Please create an account"                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `WRONG_PASSWORD`           | `401` | Login with a wrong password, an unknown email (default), or an account whose invitation is still pending.                                                                                                                                         | "Password is not correct"                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `INACTIVE_USER`            | `403` | Login with the right password for a user or organisation that is not `ACTIVE`.                                                                                                                                                                    | "INACTIVE user"                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `ACCOUNT_LOCKED`           | `429` | Login while the account is locked after five wrong passwords in a row; 60 seconds. With `retryAfter`.                                                                                                                                             | "Too many failed attempts. Try again in a minute"                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `DUPLICATE_EMAIL`          | `409` | Sign-up, employee or lab creation or update, profile update with an email another user has. Compared case-insensitively.                                                                                                                          | "Email address already exist" (users, sign-up, profile); "Lab Email already exist" (labs)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `INVALID_CURRENT_PASSWORD` | `400` | `POST /auth/me/password` with a wrong current password. Deliberately not `401`, which would sign the user out in the frontend.                                                                                                                    | "Invalid current password"                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `INVALID_TOKEN`            | `400` | A password-reset, email-verification or invitation token that is unknown, used or expired; a wrong TOTP or recovery code.                                                                                                                         | "This reset link is invalid or has expired"                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `DUPLICATE_TITLE`          | `409` | A specification title that already exists in the organisation (case-insensitive).                                                                                                                                                                 | "labId already exists" (legacy text)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `DUPLICATE_KEY`            | `409` | A product name (case-insensitive) or derived key that already exists.                                                                                                                                                                             | "A service with this name already exists"                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `INVALID_TRANSITION`       | `409` | A status change the caller may not make right now (9.1); cancelling a completed or cancelled order; deleting an attached file; cancelling a paid checkout session.                                                                                | "An order cannot go from `<from>` to `<to>` here"; "A `<status>` order cannot be cancelled"                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `PLAN_LIMIT`               | `403` | The lab's plan does not allow another employee, another order this month, or the smaller plan it wants to move to (9.11).                                                                                                                         | "The `<plan>` plan allows `<n>` employees"; "The `<plan>` plan allows `<n>` orders per month"; "The `<plan>` plan allows `<n>` employees; this lab has `<used>`"                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `NO_CAPACITY`              | `409` | No active service lab has free capacity for another order (9.3). Also the `error.code` of a checkout session that failed for this reason after payment.                                                                                           | "No service lab has capacity for another order"                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `CARD_DECLINED`            | `402` | A charge the **server** initiates is declined: an off-session subscription payment during a plan change. Declines of the order payment happen in the browser (Stripe.js) and are mapped to this code by the frontend (16.5).                      | "Your card was declined."                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `STORAGE_FULL`             | `507` | Reserved. In the mock it means the browser's storage quota is exhausted. The server raises it only if a per-organisation storage quota is introduced; until then uploads are limited per file only.                                               | "Browser storage is full: ..."                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |

Codes the server adds. Append them to `API_ERROR_CODES` when the fetch client is introduced:

| Code                 | HTTP  | Raised when                                                                                                      |
| -------------------- | ----- | ---------------------------------------------------------------------------------------------------------------- |
| `RATE_LIMITED`       | `429` | A throttler rejected the request. With `retryAfter`.                                                             |
| `CSRF`               | `403` | Missing or wrong `X-CSRF-Token`, or a foreign `Origin` (5.4). The frontend refetches the token once and retries. |
| `EMAIL_NOT_VERIFIED` | `403` | Checkout or plan change before the email address is verified (5.5).                                              |
| `MFA_REQUIRED`       | `401` | Password accepted, second factor still missing (5.9).                                                            |
| `INTERNAL`           | `500` | Unexpected server error.                                                                                         |

### 8.3 Validation errors

```json
{
  "error": {
    "code": "VALIDATION",
    "message": "Contact number must have at least 8 digits",
    "requestId": "0198c2e4-7a1b-7c3e-9f5d-2b6a4c8e1f00",
    "fields": [
      { "path": "contactNumber", "message": "Contact number must have at least 8 digits" },
      { "path": "serviceDetails.0.teethName", "message": "Unknown tooth or arch" }
    ]
  }
}
```

- `fields` has one entry per zod issue, in the order zod reports them. `path` is the issue path joined with dots; array positions are numbers. An issue on the whole body has `path: ""`.
- `message` is the zod issue message, unchanged. Because client and server run the same schema objects from `packages/contracts`, the wording in section 7 (for example "Email address is required", "Lab Capacity is required", "Passwords do not match", "please add at least one service") is identical on both sides. Do not rewrite these strings on the server; change them in the shared schema if the product wants different wording.
- The top-level `message` repeats the first field message, so a UI that only shows `error.message` still shows something useful.
- Implementation: `StandardSchemaValidationPipe` with an `exceptionFactory` that receives the issues and builds this body. Path segments may be objects with a `key` property; normalise them to strings.
- The frontend validates forms with the same schemas before sending, so users normally never see these responses; they exist for bypassed or outdated clients.
- Rules that need the database (uniqueness, references, state) are not schema issues: they produce their own code (`DUPLICATE_EMAIL`, ...) or `422 VALIDATION` without `fields`.

---

## 9. Business rules

The rules below are implemented, tested TypeScript in the frontend. Where a pure function exists (`getAllowedStatuses`, `canSendMessages`, `isOpenStatus`, `getAutoCompleteAt`, `getOrderQuote`, `getTurnaroundDays`, `getEarliestDueDate`, `isLimitReached`, the role helpers), import it from `packages/contracts` on the server instead of rewriting it; the existing vitest suites move with them.

### 9.1 Order lifecycle

Statuses (`ORDER_STATUSES`): `ASSIGNED`, `IN PROCESS`, `PENDING`, `DELIVERED`, `COMPLETED`, `CANCELLED`. An order is created as `ASSIGNED`. No transition ever leads back to `ASSIGNED`. `CANCELLED` is final. `COMPLETED` is final for the labs; platform staff can reopen it.

```mermaid
stateDiagram-v2
  state "IN PROCESS" as IN_PROCESS
  [*] --> ASSIGNED: payment confirmed
  ASSIGNED --> IN_PROCESS: service lab "Start"
  IN_PROCESS --> PENDING: service lab asks a question
  IN_PROCESS --> DELIVERED: service lab delivers
  PENDING --> IN_PROCESS: "Answered" (service or client lab)
  PENDING --> DELIVERED: service lab delivers
  DELIVERED --> COMPLETED: client lab "Accept" or auto-complete
  DELIVERED --> IN_PROCESS: client lab "Decline"
  COMPLETED --> IN_PROCESS: platform reopens
  ASSIGNED --> CANCELLED: platform cancels
  IN_PROCESS --> CANCELLED: platform cancels
  PENDING --> CANCELLED: platform cancels
  DELIVERED --> CANCELLED: platform cancels
  COMPLETED --> [*]
  CANCELLED --> [*]
```

The diagram shows the labs' path. Platform staff are not bound to it: see the first row of the table.

**Who may move an order where** (`getStatusTools` / `getAllowedStatuses` in `src/features/order-details/status/order-status.ts`). "Last message" refers to the newest chat message of the order; "lab role" means any client or service role, that is, not `admin` and not `employee`.

| From                                                          | To                                                                                     | Who                                                          | Precondition                                                                            |
| ------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------ | --------------------------------------------------------------------------------------- |
| `ASSIGNED`, `IN PROCESS`, `PENDING`, `DELIVERED`, `COMPLETED` | any of `IN PROCESS`, `PENDING`, `DELIVERED`, `COMPLETED` other than the current status | `admin`, `employee`                                          | none                                                                                    |
| `ASSIGNED`                                                    | `IN PROCESS`                                                                           | `serviceAdmin`, `serviceEmployee` ("Start")                  | none                                                                                    |
| `IN PROCESS`                                                  | `PENDING`                                                                              | service roles                                                | the chat has at least one message **and** the last message was written by a lab role    |
| `IN PROCESS`                                                  | `DELIVERED`                                                                            | service roles                                                | same                                                                                    |
| `PENDING`                                                     | `IN PROCESS`                                                                           | service roles ("Answered")                                   | at least one message in the chat was written by a client role (anywhere in the history) |
| `PENDING`                                                     | `DELIVERED`                                                                            | service roles                                                | the last message was written by a lab role                                              |
| `PENDING`                                                     | `IN PROCESS`                                                                           | `clientAdmin`, `clientEmployee` ("Answered")                 | the last message was written by a client role                                           |
| `DELIVERED`                                                   | `COMPLETED`                                                                            | client roles ("Accept")                                      | none                                                                                    |
| `DELIVERED`                                                   | `IN PROCESS`                                                                           | client roles ("Decline")                                     | none                                                                                    |
| `DELIVERED`                                                   | `COMPLETED`                                                                            | system                                                       | `autoCompleteHours` have passed since `deliveredAt` (9.4)                               |
| `ASSIGNED`, `IN PROCESS`, `PENDING`, `DELIVERED`              | `CANCELLED`                                                                            | `admin`, `employee`, through the cancel endpoint only (9.10) | none                                                                                    |

Everything else is `409 INVALID_TRANSITION`, including a change to the current status, any change of a `CANCELLED` order, a service role acting on a `DELIVERED` or `COMPLETED` order, and a client role acting on an `ASSIGNED` or `IN PROCESS` order. `CANCELLED` and `ASSIGNED` are never valid targets of `PATCH /orders/{orderNumber}/status`.

The message preconditions are evaluated from two columns kept on the order, so no chat history is loaded: `lastMessageRole` (null while the chat is empty) and `clientHasMessaged`. To call the shared `getAllowedStatuses` unchanged, pass it the equivalent history: an empty list when `lastMessageRole` is null; otherwise `[{ senderName: "clientAdmin" }]` if `clientHasMessaged`, followed by `{ senderName: lastMessageRole }`.

**Side effects of a status change** (`updateOrderStatus`), all in one transaction that first locks the order row (`SELECT ... FOR UPDATE`), because both the status and the chat columns are read to decide:

| When                                                                                            | Effect                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ----------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Before anything else                                                                            | Auto-complete guard (9.4): if the locked order is `DELIVERED` and its `autoCompleteAt` has passed, complete it first, in the same transaction, and evaluate the request against the `COMPLETED` order. The mock does this by running `completeDueOrders` at the start of every write.                                                                                                                                                                 |
| Target is `DELIVERED`                                                                           | If the shipping method is `courier`, `carrier` and `trackingNumber` must both be non-empty, else `422 VALIDATION`. Set `deliveredAt = now`, `shippingCarrier`, `trackingNumber` (empty strings when not sent), `shippedAt = now`, `autoCompleteAt = now + autoCompleteHours`. Append a `shipped` event (note `"<carrier> <trackingNumber>"` for courier, none otherwise) **before** the `status_changed` event. Schedule the auto-complete job (9.4). |
| Source is `DELIVERED`, target is neither `DELIVERED` nor `COMPLETED` (the delivery is declined) | `deliveredAt = null`, `autoCompleteAt = null` ("declined work is delivered again later"). Carrier, tracking number and `shippedAt` keep their values.                                                                                                                                                                                                                                                                                                 |
| Source is `DELIVERED`, target is `COMPLETED`                                                    | `deliveredAt` is **kept** ("accepted work keeps its delivery time"); `autoCompleteAt = null`.                                                                                                                                                                                                                                                                                                                                                         |
| Target is `COMPLETED`                                                                           | `completedAt = now`. Create the order's `Payout` row with status `unpaid` if it has none. `deliveredAt` is not touched: it stays null when platform staff complete an order that was never delivered.                                                                                                                                                                                                                                                 |
| Target is not `COMPLETED`                                                                       | `completedAt = null`.                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Source is `COMPLETED`                                                                           | The payout is reset: `status = unpaid`, `paidAt = null` ("work that is reopened has to be accepted, and paid out, again"). A former `deliveredAt` stays until the order is delivered again. See open question 10 for payouts that were really paid.                                                                                                                                                                                                   |
| Always                                                                                          | `status = target`, `updatedAt = now`. Append a `status_changed` event with `fromStatus`, `toStatus`, actor id and actor role. Notify the parties except the actor (12.1): type `status_changed`, title "Order #`<n>` is now `<status>`", body "The status changed from `<from>` to `<to>`.".                                                                                                                                                          |

Derived rules that depend on the status:

| Rule                                       | Statuses                                                                                  | Source                 |
| ------------------------------------------ | ----------------------------------------------------------------------------------------- | ---------------------- |
| Chat is open                               | `IN PROCESS`, `PENDING`, `DELIVERED`                                                      | `canSendMessages`      |
| Order occupies its service lab's capacity  | all except `COMPLETED`, `CANCELLED` (a delivered order still counts until it is accepted) | `isOpenStatus`         |
| Details may be edited                      | all except `COMPLETED`, `CANCELLED`                                                       | `updateOrderDetails`   |
| Order may be cancelled                     | all except `COMPLETED`, `CANCELLED`                                                       | `cancelOrder`          |
| Payout status may be set                   | `COMPLETED` only                                                                          | `setPayoutStatus`      |
| Order can be overdue                       | all except `DELIVERED`, `COMPLETED`, `CANCELLED`                                          | `isOverdue`            |
| Counts towards the plan's orders per month | all except `CANCELLED`                                                                    | `countOrdersThisMonth` |

`Order.updatedAt` changes on: creation, status change, detail edit, cancellation, auto-completion. It does **not** change on a chat message, a payout update, or a rename of the patient or dentist. The dashboard sorts by it.

### 9.2 Activity log

Events are appended in the same transaction as the change they describe and are never edited (`recordEvent` in `src/lib/mock/order-log.ts`).

| Event `type`      | Written by            | `fromStatus` / `toStatus` | `note`                                       | Actor                                              |
| ----------------- | --------------------- | ------------------------- | -------------------------------------------- | -------------------------------------------------- |
| `created`         | order creation        | – / `ASSIGNED`            | –                                            | the ordering user                                  |
| `status_changed`  | status change         | from / to                 | –                                            | the user                                           |
| `shipped`         | change to `DELIVERED` | –                         | "`<carrier>` `<trackingNumber>`" for courier | the user                                           |
| `details_updated` | detail edit           | –                         | –                                            | the user                                           |
| `cancelled`       | cancellation          | from / `CANCELLED`        | the reason                                   | the user                                           |
| `auto_completed`  | auto-completion       | `DELIVERED` / `COMPLETED` | –                                            | `null` (system)                                    |
| `payout_updated`  | payout status change  | –                         | `"paid"` or `"unpaid"`                       | the platform admin; visible to platform roles only |

### 9.3 Service-lab capacity and assignment

Rule (`withAvailableCapacity`, `pickServiceLab` in `src/features/labs/api.ts`):

- `availableCapacity = max(0, capacity − open orders)`, where open orders are the lab's orders whose status is neither `COMPLETED` nor `CANCELLED`.
- Candidates are organisations of type `SERVICE_LAB` that are `ACTIVE`, not deleted, have a capacity, and (server addition) whose owner has a verified email address.
- The order goes to the candidate with the **most free capacity**. Ties: the lab created first (the mock's stable sort over insertion order), then the lower id.
- If the best candidate has no free capacity, there is no capacity: `NO_CAPACITY`.

The check runs twice:

1. **When the checkout session is created**, without locks, as a fast refusal before any payment: total free capacity of all candidates, minus the number of other unexpired `PENDING` checkout sessions, must be above zero. Counting pending sessions is a soft reservation that keeps two customers from paying for the last slot.
2. **When the order is created** (payment confirmed), authoritatively, inside the order-creation transaction:

```sql
-- 1. Serialise assignments: lock the candidate labs in a fixed order.
SELECT id, capacity, "createdAt"
FROM "Organization"
WHERE type = 'SERVICE_LAB' AND status = 'ACTIVE' AND "deletedAt" IS NULL AND capacity IS NOT NULL
ORDER BY id
FOR UPDATE;

-- 2. Count open orders of those labs in one query (no N+1).
SELECT "serviceOrgId", count(*)::int AS open
FROM "Order"
WHERE "serviceOrgId" = ANY($1::uuid[]) AND status NOT IN ('COMPLETED', 'CANCELLED')
GROUP BY "serviceOrgId";

-- 3. Pick in application code, then INSERT the order with that "serviceOrgId".
```

Why this is race-free: every order-creation transaction takes the same row locks first, so two of them cannot both read the same free slot; the second waits and then sees the first one's order. Transactions that _free_ capacity (complete, cancel) do not take the lock and can only make the count smaller, which is safe. Locking in `id` order prevents deadlocks between assignments. The set of service labs is small, so the lock is cheap. Run both statements as tagged-template raw queries inside an interactive `$transaction`.

Alternatives, not recommended here: `SERIALIZABLE` isolation with retry on serialization failure (correct, but every order creation then needs a retry loop and the failure mode is harder to test); a stored `openOrderCount` column (fast, but every status change must maintain it and it drifts on any bug); one transaction-level advisory lock (`pg_advisory_xact_lock`) instead of the row locks (equivalent and even simpler; acceptable if preferred).

If step 2 finds no capacity although the customer has paid (a lab was deactivated or its capacity lowered in the meantime), the session fails with `NO_CAPACITY` and the payment is refunded automatically (10.3). Orders are not reassigned automatically when a lab is deactivated or its capacity lowered (open question 7).

### 9.4 Auto-complete

A delivered order completes on its own when the client lab does not respond within `Setting.autoCompleteHours` (default 72, range 1-720). The mock sweeps on every read and at the start of every order write (`completeDueOrders`), "so a stale page cannot act on an order that is over". The server uses a delayed job, a guard inside every order write, and never changes data in a `GET`.

1. On the change to `DELIVERED`: `autoCompleteAt = deliveredAt + autoCompleteHours` (`getAutoCompleteAt`), and a delayed job is added to the `order-auto-complete` queue with `delay = autoCompleteAt − now` and a deterministic `jobId` (`auto-complete-<orderId>-<deliveredAt in ms>`; BullMQ ignores a second job with an existing id; do not use `:` in custom job ids).
2. The handler locks the order and re-checks: if the status is not `DELIVERED`, or `autoCompleteAt` is null or still in the future, it does nothing. A job left over from an earlier delivery, or from before a settings change, is therefore harmless, and jobs never need to be removed.
3. Otherwise, in the same transaction: `status = COMPLETED`, `completedAt = autoCompleteAt`, `updatedAt = autoCompleteAt` (the moment the window ended, not the moment the job ran, as in the mock), `autoCompleteAt = null`, create the `Payout` row, append the `auto_completed` event with a null actor, and notify **all** parties (there is no actor to exclude): type `status_changed`, title "Order #`<n>` completed", body "The review period ended, so the order was completed automatically.".
4. When `autoCompleteHours` is changed, one statement recomputes `autoCompleteAt` for every `DELIVERED` order and a job re-schedules them. This reproduces the mock, which always applies the current setting.
5. A sweeper (BullMQ job scheduler, every 5 minutes) selects `DELIVERED` orders with `autoCompleteAt <= now()` and runs the same handler. It covers lost jobs, Redis restarts and step 4.
6. **Write guard.** A job can run late. Every order write (`PATCH .../status`, `PUT .../details`, `POST .../cancel`, `PUT .../payout`, and, as a server addition, `POST .../messages`) therefore locks the order row and, before evaluating the request, checks `status = DELIVERED AND "autoCompleteAt" <= now()`; if true it performs step 3 in the same transaction and then applies the request's rules to the completed order. The outcomes are those of the mock: a late "Decline" or a cancel answers `409 INVALID_TRANSITION`, a detail edit `422 VALIDATION` ("A finished order cannot be edited"), a chat message `422 VALIDATION` ("The chat of this order is closed"), and the payout of an order whose window has ended can be set at once.
7. **Reads.** `GET` requests do not write. To hide the gap between the due time and the job, the serializer may present a `DELIVERED` order whose `autoCompleteAt` has passed as `COMPLETED` with `completedAt = autoCompleteAt`; with the sweeper interval of 5 minutes this is optional.

### 9.5 Due date, turnaround, rush and time zones

- **Turnaround** (`getTurnaroundDays`): the largest `turnaroundDays` among the products of the order, in working days. For `rush` priority: `max(1, ceil(standard / 2))`. The mock's fallback of 5 days for unknown products cannot occur on the server, where an unknown product is a validation error.
- **Earliest due date** (`getEarliestDueDate`): today plus the turnaround in business days, Monday to Friday (`addBusinessDays` of date-fns; public holidays are not considered). A draft whose `dueDate` is earlier is refused: `422 VALIDATION` "The due date is earlier than the lab can deliver". The due date may be any later day, including a weekend.
- The rule is evaluated when the checkout session is created and not again when the payment is confirmed (the customer may pay after midnight).
- **Overdue** (`isOverdue`): `dueDate` is before today and the status is not `DELIVERED`, `COMPLETED` or `CANCELLED`.
- **Rush** affects three things only: turnaround (above), price (9.6), and the text of the `order_created` notification.
- The due date cannot be changed after the order is placed.

**Time zones.** The mock takes "today" and "this month" from the browser. The server must name the zone:

| Rule                                                                                     | Zone                                                 |
| ---------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| "Today" for the earliest due date, the future check of `dateOfBirth`, and overdue        | `Organization.timeZone` of the ordering organisation |
| "This calendar month" for the orders-per-month limit and `ordersThisMonth`               | `Organization.timeZone` of the lab                   |
| Subscription periods without Stripe (free plan): first to last day of the calendar month | `Organization.timeZone`                              |
| Year and month filters of the payout report                                              | `DEFAULT_TIME_ZONE` (the platform's zone)            |
| Everything stored                                                                        | UTC                                                  |

`Organization.timeZone` is set from the optional `timeZone` field at sign-up (the browser's `Intl.DateTimeFormat().resolvedOptions().timeZone`) or from `DEFAULT_TIME_ZONE`. Whose zone and whose holidays count is open question 11.

### 9.6 Pricing and rounding

`getOrderQuote` in `src/features/orders/pricing.ts`; all amounts are integer cents.

1. Each item costs the product's current `unitPrice`. One item is one tooth or one arch; there is no quantity field.
2. **Lines:** items are grouped by `productId`, in the order in which each product first appears: `quantity` = number of items, `total = quantity × unitPrice`.
3. `subtotal` = sum of the line totals.
4. `rushFee = round(subtotal × rushFeePercent / 100)` for `rush` priority, otherwise `0`. `round` is `Math.round` (half rounds up). In integer arithmetic: `floor((subtotal × rushFeePercent + 50) / 100)`.
5. `total = subtotal + rushFee`. It must be greater than zero.
6. The currency is `Setting.currency` at that moment. All four supported currencies have two decimal places, so the Stripe amount equals `total`.
7. The amount is always computed on the server from the catalogue. Prices, names and totals sent by a client are ignored (`serviceDraftSchema` does not even contain them).
8. No tax is added (open question 5). There are no discounts.
9. Products are priced by the admin in major units with at most two decimals (`"120.5"` → `12050`).

The quote, the rush percentage and the currency are fixed when the checkout session is created and are what the customer pays, even if a price or a setting changes before the payment is confirmed.

### 9.7 Catalogue snapshots

| Copied when the order is placed                  | Onto                                                                       | Reason                                                                                  |
| ------------------------------------------------ | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Product `key`, `name`, `unitPrice`, `detailForm` | each `OrderItem` (`serviceName`, `productName`, `unitPrice`, `detailForm`) | "Orders already placed keep the name and price they were placed with" (`updateProduct`) |
| Specification `title`, `description`             | `Order.specificationTitle`, `specificationDescription`                     | The specification may be edited or deleted later                                        |
| `rushFeePercent`, `currency`                     | `Order`                                                                    | Settings change                                                                         |
| Creator's role                                   | `Order.createdByRole` (`userName`)                                         | The user's role may change                                                              |
| Sender's role                                    | `Message.senderRole` (`senderName`)                                        | Drives the chat label and the status rules                                              |
| Actor's role                                     | `OrderEvent.actorRole`                                                     | History                                                                                 |

Not copied, deliberately: patient and dentist names. `updatePatient` and `updateDentist` rewrite the names on existing orders ("orders placed for them follow the new name"); the server gets the same result by joining (4.2).

### 9.8 Placing an order

Checks of `assertOrderable` and `resolveServices` (`src/features/orders/api.ts`), in this order, when a checkout session is created:

| #   | Check                                                                                                            | Failure                                                              |
| --- | ---------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| 1   | Role may place orders (`client` group)                                                                           | `403 UNAUTHORIZED`                                                   |
| 2   | Email address verified (server addition)                                                                         | `403 EMAIL_NOT_VERIFIED`                                             |
| 3   | The lab's orders this month are below the plan limit (9.11)                                                      | `403 PLAN_LIMIT`                                                     |
| 4   | `patientId` is a patient of the caller's organisation                                                            | `422 VALIDATION` "Patient not found"                                 |
| 5   | `dentistId` is a dentist of the caller's organisation                                                            | `422 VALIDATION` "Dentist not found"                                 |
| 6   | Every item's product exists and is active                                                                        | `422 VALIDATION` "This service is not available"                     |
| 7   | Every item's code fits the product's unit: arch code (1, 2) for `arch` products, tooth code for `tooth` products | `422 VALIDATION` "`<product name>` is ordered per `<unit>`"          |
| 8   | No tooth or arch code appears twice                                                                              | `422 VALIDATION` "Only one service can be ordered per tooth or arch" |
| 9   | `dueDate` is not before the earliest due date (9.5)                                                              | `422 VALIDATION` "The due date is earlier than the lab can deliver"  |
| 10  | Quote total is above zero                                                                                        | `422 VALIDATION` "The order total must be greater than zero"         |
| 11  | Files: every id is a complete, clean or pending-scan, unattached upload of the caller (server addition)          | `422 VALIDATION`                                                     |
| 12  | Detail entries reference items of the draft (9.9) (server addition)                                              | `422 VALIDATION`                                                     |
| 13  | A service lab has capacity (9.3, step 1)                                                                         | `409 NO_CAPACITY`                                                    |

What is stored when the payment is confirmed (`insertOrder`): status `ASSIGNED`; the ordering organisation and creator; the assigned service lab (9.3, step 2); patient, dentist; comments; the specification copy (an unknown or foreign `labSpecificationId` silently results in no specification); files; due date, priority; shipping method with empty carrier and tracking number; amounts, currency; the payment row with payer email (the ordering user's email), card last 4, payment-intent id, `paidAt`; no payout row yet; the items with their snapshots; the detail entries. Then a `created` event and the `order_created` notification to the parties except the creator: title "New order #`<n>`", body "A rush order is due on `<dueDate>`." or "A new order is due on `<dueDate>`.".

### 9.9 Editing an order

`updateOrderDetails`:

- **Who:** `admin`, `employee` for any order; `clientAdmin`, `clientEmployee` for their organisation's orders. Service roles: `403`.
- **When:** any status except `COMPLETED` and `CANCELLED`; otherwise `422 VALIDATION` "A finished order cannot be edited".
- **What:** `patientId` and `dentistId` (each must belong to the **order's** ordering organisation, also when platform staff edit), and the two detail lists, which replace the stored ones completely (delete and insert in one transaction).
- **Not editable after placement:** items, prices, files, due date, priority, shipping method, comments, specification. Whether any of these should become editable is open question 21.
- **Effects:** `updatedAt = now`, a `details_updated` event. No notification (the mock sends none).

Detail entries (both lists), server rules:

1. `teethName` must be the code of one of the order's items; the entry is stored on that item. `index` sent by the client is ignored and returned as the item's position.
2. At most one crown and bridge entry and one implant entry per item.
3. The object is validated with the shared schema, unknown keys rejected; an entry with no answers is not stored.
4. Which products offer which form: `Product.detailForm` is meant to decide this (`crownBridge`: crown and bridge details; `implant`: both; `none`: neither), but the current tab component offers the crown and bridge form for every item and the implant form by product key. The server therefore does not enforce it in v1 (open question 18).

### 9.10 Cancelling and refunding

`cancelOrder`: platform roles only; any status except `COMPLETED` and `CANCELLED` (otherwise `409 INVALID_TRANSITION`); the full amount is refunded.

1. Transaction (order row locked): `status = CANCELLED`, `cancelledAt = now`, `cancelReason = reason`, `deliveredAt = null`, `autoCompleteAt = null`, `updatedAt = now`; insert a `Refund` (`PENDING`, amount = amount paid minus amount already refunded, `requestedById`); append the `cancelled` event (`fromStatus`, `toStatus: CANCELLED`, `note: reason`); write the outbox event for the notification (`order_cancelled`, title "Order #`<n>` was cancelled", body "The order was cancelled and the payment refunded."). Commit.
2. The `refunds` queue calls Stripe to refund the PaymentIntent, with the refund's id as idempotency key (10.4). On success: `Refund.status = SUCCEEDED`, `stripeRefundId`, `Payment.refundedCents`, `Payment.status = REFUNDED`. On permanent failure: `Refund.status = FAILED`, an alert to the platform admins; the order stays cancelled.
3. The response of the cancel request is the cancelled order with `paymentInfo.refundId` and `refundedAt` already set (the refund row's id until Stripe's id is known), as in the mock.

Consequences: the order no longer occupies capacity, no longer counts towards the month's order limit, its chat closes, and it can never change again. A cancelled order cannot be re-opened; the customer places a new one. Refund policy once work has started is open question 4.

### 9.11 Plan limits

`src/features/billing/limits.ts`, `src/config/plans.ts`. Limits apply to labs. Platform staff have no plan and no limits (`findPlan` returns nothing for platform roles). A limit of `null` means unlimited; a limit is reached when `used >= limit` (`isLimitReached`).

| Limit                                    | Counted                                                                                                                                                              | Checked                                                  | Failure                                                                                |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Seats (`Plan.seats`)                     | Users of the organisation with the employee role, **including inactive ones**. The lab's admin does not count.                                                       | `POST /users`, after the role and duplicate-email checks | `403 PLAN_LIMIT` "The `<plan>` plan allows `<seats>` employees"                        |
| Orders per month (`Plan.ordersPerMonth`) | The lab's orders created in the current calendar month (9.5) whose status is not `CANCELLED`, plus (server addition) its other unexpired `PENDING` checkout sessions | `POST /checkout/sessions`                                | `403 PLAN_LIMIT` "The `<plan>` plan allows `<n>` orders per month"                     |
| Plan change to a smaller plan            | `seatsUsed > newPlan.seats`                                                                                                                                          | `POST /billing/plan`                                     | `403 PLAN_LIMIT` "The `<plan>` plan allows `<seats>` employees; this lab has `<used>`" |

Further rules of `changePlan`: the same plan again is `422 VALIDATION` "The lab is already on this plan". A lab over the new plan's monthly order limit can still switch (the mock checks seats only); it then cannot place further orders that month. Seat checks lock the organisation row (`FOR UPDATE`) so two simultaneous requests cannot both take the last seat. Service labs have subscriptions too; only the seat limit matters for them.

`BillingOverview.seatsUsed` and `ordersThisMonth` use the same two counts (without pending sessions).

### 9.12 Payout report, as implemented

`src/features/payout/payout.ts`. The report lists **completed** orders and adds up what the **client labs paid**; it does not compute what a service lab earns.

| Element           | Rule                                                                                                                                                              |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Access            | Platform `admin` only (`/payout` is guarded for the `superAdmin` group).                                                                                          |
| Rows              | Orders with status `COMPLETED`.                                                                                                                                   |
| Completed date    | `completedAt`, falling back to `updatedAt` (`getCompletedAt`). On the server `completedAt` is always set for completed orders.                                    |
| Year filter       | Calendar year of the complete date; empty covers every year.                                                                                                      |
| Month filter      | Month 1-12 of the complete date; only together with a year.                                                                                                       |
| Lab filter        | An organisation id; matches orders where it is the ordering organisation **or** the service lab (`involvesLab`).                                                  |
| Total amount      | `total` = sum of `paymentInfo.amount` (cents) of the listed orders.                                                                                               |
| "10% tax of" line | `tenPercent = round(total × 0.1)`, whole cents.                                                                                                                   |
| "Actual Total"    | `actualTotal = total + tenPercent`.                                                                                                                               |
| By service lab    | Per `serviceId`: `orderCount`, `total`, `paid` (sum of amounts of orders whose payout is `paid`), `unpaid` (the rest); largest total first (`groupByServiceLab`). |
| Export            | CSV with the columns Order ID, Client lab, Service lab, Completed, Amount, Currency, Payout, Paid out on (`payoutToCsv`).                                         |

The server reproduces exactly this in `GET /payouts/summary` with SQL aggregates (`SUM` returns `bigint`; convert explicitly). It does not interpret the figures. What the 10 % stands for, why it is _added_ to the total, and how a service lab's earnings derive from the order amount are open questions 1 and 2; `Payout.amountCents` stays null until they are answered. Orders in different currencies must not be added together: the summary groups by currency if more than one occurs.

### 9.13 Payout status

`setPayoutStatus`: `admin` only; the order must be `COMPLETED`, else `422 VALIDATION` "Only completed orders are paid out". `paid` sets `paidAt = now` and `markedById`; `unpaid` clears both. A `payout_updated` event with the note `paid` or `unpaid` is appended. No notification is sent and `Order.updatedAt` does not change. The reset on reopening is in 9.1.

---

## 10. Payments

### 10.1 Principles

1. **Card data never reaches this API.** The mock's card form (`cardSchema`, `chargeCard`, `TEST_CARD`, `DECLINED_CARD_NUMBER` in `src/lib/payment.ts` and `src/features/payments/api.ts`) is replaced by Stripe's Payment Element, which sends card details from the browser straight to Stripe. The API handles ids, amounts and the last four digits only. This keeps the PCI scope at the level Stripe documents for hosted fields (confirm the applicable self-assessment questionnaire with Stripe's guidance).
2. **The server decides the amount.** It is computed from the catalogue and the settings (9.6), never taken from the client.
3. **Stripe's webhook is the source of truth** for "the money arrived". A browser can close at any moment.
4. **Everything is idempotent:** our requests to Stripe carry idempotency keys (Stripe keeps a key for 24 hours on API v1), our handlers tolerate repeated and out-of-order webhooks, and the checkout request itself requires an `Idempotency-Key`.
5. **No health data goes to Stripe.** Descriptions and metadata contain the checkout session id, the organisation id and, once it exists, the order number. Never patient or dentist names.
6. One Stripe **Customer** per organisation (`Organization.stripeCustomerId`), created on first use. Pin the Stripe API version in the client constructor and upgrade it deliberately.

### 10.2 Order payment flow

```mermaid
sequenceDiagram
  autonumber
  participant B as Browser
  participant A as API
  participant S as Stripe
  participant W as Worker
  B->>A: POST /checkout/quote (draft)
  A-->>B: OrderQuote
  B->>A: POST /checkout/sessions (draft, Idempotency-Key)
  A->>A: checks of 9.8, quote, store CheckoutSession (PENDING)
  A->>S: create PaymentIntent (amount, currency, customer, metadata)
  S-->>A: PaymentIntent with client_secret
  A-->>B: checkoutId, clientSecret, quote
  B->>S: stripe.confirmPayment (Payment Element, clientSecret)
  S-->>B: succeeded, or error, or 3-D Secure redirect and return
  S->>A: webhook payment_intent.succeeded (signed)
  A->>A: verify signature, store WebhookEvent, enqueue
  A-->>S: 200
  W->>W: transaction: lock session, assign service lab, create Order and Payment
  W-->>B: WebSocket checkout.updated
  B->>A: GET /checkout/sessions/{id}
  A-->>B: COMPLETED with the Order
```

Details:

- **PaymentIntent** (step 5): `amount = quote.total`, `currency` (lower case), `customer`, `automatic_payment_methods: { enabled: true }`, `metadata: { checkoutSessionId, organizationId }`, idempotency key `checkout-<checkoutSessionId>`. Save the PaymentIntent id on the session. (Verify parameter names against the current Stripe API reference.)
- **Confirmation** (step 8) happens in the browser with `stripe.confirmPayment({ elements, clientSecret, confirmParams: { return_url } })`. A declined card is reported there; the frontend turns it into `ApiError("CARD_DECLINED")` so the existing error handling of the payment step keeps working. The customer can correct the card and confirm the same PaymentIntent again; no new session is needed.
- **3-D Secure** may redirect the browser away and back to `return_url` (`/orders/add?checkout=<id>`). The page then resumes at step 15. The wizard's draft therefore has to survive a reload, which it already does (the wizard store persists it).
- **Waiting** (steps 13-16): the frontend listens for `checkout.updated` and also polls `GET /checkout/sessions/{id}` every 2 seconds for at most 60 seconds. While a session is `PENDING` and its PaymentIntent id is known, that endpoint may retrieve the PaymentIntent from Stripe and, if it has succeeded, run the same creation routine as the webhook. This removes the dependence on webhook latency without a second code path.
- **Expiry:** a `PENDING` session expires after 30 minutes; the cleanup job cancels its PaymentIntent and marks it `EXPIRED`. Files referenced only by expired sessions become orphans (11.5).

### 10.3 Creating the order: on webhook, not on client confirmation

|                                                                                  | Create on client confirmation (browser calls "confirm" after `confirmPayment`)    | Create on webhook (**recommended**)                 |
| -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | --------------------------------------------------- |
| Browser closes, loses network, or is redirected for 3-D Secure and never returns | Customer is charged, no order exists                                              | Order is created anyway                             |
| Trust                                                                            | Server must re-fetch the PaymentIntent anyway; the client's word is worth nothing | Signed event from Stripe                            |
| Latency                                                                          | Immediate                                                                         | Usually a second or two; hidden by the waiting step |
| Duplicates                                                                       | Double click, retry, two tabs                                                     | Stripe retries, duplicate events                    |

Both paths need the same protection, so there is exactly one routine, `createOrderFromSession(checkoutSessionId, paymentIntent)`, used by the webhook worker and by the pull in `GET /checkout/sessions/{id}`:

1. Begin a transaction; `SELECT ... FOR UPDATE` the `CheckoutSession`.
2. If it is `COMPLETED` or `FAILED`, stop: the work is done (idempotency).
3. Verify the PaymentIntent: `status = succeeded`, amount and currency equal the session's.
4. Re-check what may have changed since the session was created: patient and dentist still exist and belong to the organisation; products still exist (inactive is tolerated: the customer has paid the quoted price); the organisation is active. Assign the service lab under lock (9.3).
5. Insert `Order`, `OrderItem`s with the snapshots stored in the session, detail rows, attach the files, insert `Payment` (payer email, card brand and last 4 from the PaymentIntent's charge), the `created` event and the notifications; set the session `COMPLETED`.
6. Commit; publish `checkout.updated` and `order.created`.
7. If step 4 fails (no capacity, organisation deactivated, referenced record gone): set the session `FAILED` with the error code, insert a `Refund` for the full amount, commit, and let the refund job return the money. The customer is told by WebSocket and email.

Invariant: **a succeeded PaymentIntent with a `checkoutSessionId` always ends in exactly one order or exactly one full refund.** The reconciliation job (10.8) checks it.

Other PaymentIntent events: `payment_intent.payment_failed` stores Stripe's decline code in `CheckoutSession.failureCode`; the session stays `PENDING` so the customer can retry; `payment_intent.canceled` marks it `EXPIRED`.

### 10.4 Refunds

- Triggered by order cancellation (9.10) and by a failed order creation (10.3). Always through a `Refund` row first, then Stripe, so that a crash between the two is recoverable.
- The `refunds` job calls `stripe.refunds.create({ payment_intent, amount, reason: "requested_by_customer", metadata: { refundId } })` with the refund's id as idempotency key (verify against the current API reference).
- The result is recorded from the API response and confirmed by Stripe's refund events (`charge.refunded` and the refund update events; verify the current event names). A refund can fail later (for example a closed card account): then `Refund.status = FAILED`, `failureReason` is stored and the platform admins are alerted to settle it manually.
- The model supports partial refunds (`amountCents`, `Payment.refundedCents`, `PARTIALLY_REFUNDED`); the current rules only issue full ones.
- Stripe's processing fee for the original charge is generally not returned on a refund (verify with the Stripe pricing for the account's country); the platform bears it. Relevant to open question 4.
- Disputes (`charge.dispute.created`): record in the audit log and alert the platform admins. No automatic handling.

### 10.5 Subscription billing

Plans are sold as monthly subscriptions through **Stripe Billing**. Each paid `Plan` has a Stripe Price (`Plan.stripePriceId`); the free plan has none and no Stripe subscription.

| Change                   | Server action                                                                                                                                                                                                                                                                                                                                                                        |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Free → paid              | Ensure the Stripe Customer. Create the subscription with `payment_behavior: "default_incomplete"` and expand `latest_invoice.confirmation_secret`; return its `client_secret` as `clientSecret`. Local `Subscription.status = INCOMPLETE`; the lab stays on its old plan until `invoice.paid` arrives, then the plan, period and status are updated and an `Invoice` row is written. |
| Paid → another paid plan | Update the Stripe subscription's item to the new price. If Stripe can charge the saved payment method, the change is effective at once and `clientSecret` is `null`; if authentication is needed, return the invoice's client secret. A declined off-session charge is `402 CARD_DECLINED`.                                                                                          |
| Paid → free              | Cancel the Stripe subscription and move the lab to the free plan. Immediately (as the mock does) or at the period end is open question 3.                                                                                                                                                                                                                                            |

Rules checked before any of this: 9.11 (same plan, seat count).

Webhook events to handle (names as documented by Stripe): `invoice.paid` (activate or renew: upsert `Invoice` with amount, currency, card last 4, period, hosted invoice URL; set `Subscription.status = ACTIVE` and the current period), `invoice.payment_failed` (`PAST_DUE`; email the lab admin), `customer.subscription.updated` (synchronise plan, status, period, `cancelAtPeriodEnd`), `customer.subscription.deleted` (move the lab to the free plan).

Differences from the mock that need a decision (open question 3):

- The mock bills calendar months and charges the full monthly price on every plan change, without proration. Stripe by default bills from the subscription's start date and prorates changes. Calendar-month billing is possible by anchoring the billing cycle (verify the current option names).
- The monthly order limit is counted per calendar month in the lab's time zone, independent of the billing period. That stays so regardless of the billing anchor.
- What a lab may still do while `PAST_DUE`. Default until decided: seven days of grace with the paid plan's limits, then the free plan's limits (existing employees keep their accounts; no new ones).

`BillingOverview.subscription.currentPeriodStart` / `End` come from Stripe for paid plans. For the free plan a daily job rolls the period to the next calendar month. `Invoice.invoiceNo` is the local sequence starting at 5001; Stripe's own invoice number and hosted page are available through `hostedInvoiceUrl` and the customer portal (`POST /billing/portal-session`).

### 10.6 Webhook endpoint: verification and replay protection

`POST /api/v1/webhooks/stripe`

1. Create the application with `NestFactory.create(AppModule, { rawBody: true })`; the signature is computed over the exact bytes Stripe sent, not over re-serialised JSON.
2. Verify with `stripe.webhooks.constructEvent(req.rawBody, req.headers["stripe-signature"], STRIPE_WEBHOOK_SECRET)`. Failure: `400`, nothing stored. The library also rejects events whose signed timestamp is too old (five minutes by default; verify), which blocks replays of captured requests.
3. Insert `WebhookEvent { id: event.id, type }`. A primary-key conflict means the event was already received: answer `200` and stop.
4. Enqueue a `stripe-webhook` job with the event id and answer `200` immediately. Never do the work inside the request: Stripe retries on slow or failed responses.
5. The job handler is idempotent on the business object as well (session status, refund status, invoice id), because Stripe can emit two distinct events for one change and does not guarantee order. When order matters, retrieve the current object from Stripe instead of trusting the payload.
6. On success set `processedAt` and `status = PROCESSED`; on error increment `attempts`, store `lastError`, and let BullMQ retry with backoff. Events that keep failing stay visible as `FAILED` and raise an alert.

The route is exempt from the session, CSRF and role guards and from the JSON body-size limit of the other routes (cap it at 1 MB). Use a separate signing secret per environment. In development the Stripe CLI forwards events (2.6).

### 10.7 Paying service labs

|                              | Manual ledger (**recommended for v1**)                                                                                                                                                                         | Stripe Connect                                                                                                                                                                                                                                   |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| How                          | The platform pays the service lab outside the system (bank transfer) and a platform admin marks the order's payout as paid. This is what the frontend implements today (`setPayoutStatus`, the payout report). | Each service lab onboards as a connected account (identity verification by Stripe). After completion the platform creates a transfer to the lab's account, linked to the order's charge (`source_transaction`) or grouped with `transfer_group`. |
| Money movement in our system | None                                                                                                                                                                                                           | Yes: transfers, reversals on reopen or refund, negative balances, payout schedules                                                                                                                                                               |
| Effort                       | Already specified: `Payout` rows, one endpoint                                                                                                                                                                 | Onboarding flow and UI, account status webhooks, transfer and reversal logic, reconciliation, support for labs in every country served                                                                                                           |
| Compliance                   | Platform's own accounting                                                                                                                                                                                      | Stripe handles identity checks and payouts; platform takes on Connect obligations                                                                                                                                                                |
| Prerequisite                 | None                                                                                                                                                                                                           | A defined rule for what a service lab earns per order, which does not exist (open questions 1 and 2)                                                                                                                                             |

Start with the manual ledger. The `Payout` model already carries `method`, `amountCents` and `stripeTransferId`, and `Organization.stripeConnectAccountId` exists, so Connect can be added without a schema redesign once the earning rule is defined and the volume justifies it. With Connect, "separate charges and transfers" is the fitting charge type, because the customer pays the platform at order time and the lab is paid only after completion.

### 10.8 Reconciliation

A daily job compares Stripe with the database for the last 7 days and reports differences to the platform admins (and as metrics):

| Check                                                                                | Action                                                |
| ------------------------------------------------------------------------------------ | ----------------------------------------------------- |
| Succeeded PaymentIntent with a `checkoutSessionId` but neither an order nor a refund | Run `createOrderFromSession`; alert if it still fails |
| `Payment` row whose PaymentIntent is not `succeeded`, or whose amount differs        | Alert                                                 |
| `Refund` in `PENDING` for more than one hour                                         | Re-enqueue; alert after 24 hours                      |
| Refund or dispute in Stripe without a local row                                      | Alert                                                 |
| Local subscription status, plan or period differs from Stripe                        | Synchronise from Stripe                               |
| `WebhookEvent` in `RECEIVED` or `FAILED` for more than 15 minutes                    | Re-enqueue; alert                                     |
| Sum of the day's payments minus refunds differs from Stripe's balance transactions   | Alert (monthly finance close)                         |

---

## 11. Files

### 11.1 What is accepted

From `src/lib/files.ts`:

| Rule              | Value                                                                                                                                                                                 |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Extensions        | `pdf`, `jpg`, `jpeg`, `png`, `stl`, `ply`, `obj` (case-insensitive)                                                                                                                   |
| Maximum size      | 50 MB per file (`MAX_FILE_BYTES = 50 * 1024 * 1024`)                                                                                                                                  |
| Kinds             | `prescription`, `scan`, `photo`, `other`; default by extension (`guessFileKind`)                                                                                                      |
| Frontend messages | "Files must be 50 MB or smaller"; "Only PDF, JPG, PNG, STL, PLY and OBJ files can be attached"; "There is no room left to store this file" (`STORAGE_FULL`); "Couldn't read the file" |

The frontend keeps checking type and size before uploading; the server checks again and does not trust the extension (11.3).

### 11.2 Upload: presigned multipart, directly to object storage

File bytes never pass through the API.

1. **Initiate** `POST /files` with name, size, type, kind. The server validates extension and size, inserts an `OrderFile` (`PENDING`, `organizationId`, `uploadedById`), generates `storageKey = org/<organizationId>/<yyyy>/<mm>/<fileId>` (the user's file name is never part of the key), starts a multipart upload with server-side encryption, and returns presigned URLs for the parts (part size 8 MiB, so at most 7 parts; valid 15 minutes).
2. **Upload:** the browser `PUT`s each part to its URL and keeps the `ETag` of each response. The bucket's CORS configuration allows `PUT` and `GET` from `APP_URL` only and exposes the `ETag` header.
3. **Complete** `POST /files/{id}/complete` with the part numbers and ETags. The server completes the multipart upload, reads the object's metadata, verifies that the stored size equals the declared size and does not exceed the limit (a presigned part URL cannot enforce the total size), sets `status = UPLOADED` and enqueues the scan. On a mismatch the object is deleted and the request fails with `422 VALIDATION`.
4. **Attach:** the file id is sent in `draft.files[]` at checkout or as `messageFile` with a chat message. The server sets `orderId` or `messageId` and `attachedAt`. Only complete, unattached files of the caller are accepted. Files named in a `PENDING` checkout session are attached when the order is created.

Use the AWS SDK for JavaScript v3 S3 client and presigner (works with MinIO and other S3-compatible stores; verify the current command names). `storeFile(file, kind)` in the frontend performs steps 1-3 and returns the `OrderFile`, exactly as today.

### 11.3 Content checks and malware scanning

- **Type sniffing** in the scan job, on the first bytes of the object: PDF (`%PDF-`), JPEG (`FF D8 FF`), PNG (`89 50 4E 47 0D 0A 1A 0A`), PLY (`ply`), binary STL (80-byte header plus a triangle count consistent with the file size) or ASCII STL (`solid`), OBJ (text with vertex or face lines). A file whose content does not match its extension is rejected like an infected one.
- **Malware scan:** the worker streams the object to the scanner (a ClamAV daemon or a vendor service). Clean: `status = CLEAN`, `scannedAt`, `sha256`. Infected or mismatched: `status = INFECTED`, the object is deleted, the uploader is notified, and the file is shown as rejected.
- **Downloads are only issued for `CLEAN` files.** Until the scan has finished, `GET /files/{id}/download` answers `409 INVALID_TRANSITION`. Scans normally take seconds; the `file.scanned` WebSocket event tells the UI. The wire `OrderFile` gains an optional `scan` field (`"pending"`, `"clean"`, `"rejected"`) so that file rows can show the state.
- An order or message may be saved while a file is still pending.
- If the scanner is unavailable, files stay pending and the job retries; nothing becomes downloadable unscanned.

### 11.4 Download: short-lived signed URLs after authorisation

`GET /files/{id}/download`:

1. Load the file through the scoped client: the caller must be allowed to see the order the file belongs to (directly or through its message), or be the uploader of a not-yet-attached file.
2. Write `file.download` to the audit log.
3. Return a presigned `GET` URL valid for 60 seconds, with a response `Content-Disposition: attachment; filename="<name>"` and the stored content type.

`loadFile(file)` in the frontend calls the endpoint and fetches the blob from the returned URL; the 3D viewer, image preview and download button keep working unchanged. The bucket is private, has no public access, and is never served from the application's origin, so an uploaded file can never execute as a page of the app. Signed URLs are bearer links: they are never stored, logged or sent by email.

### 11.5 Lifecycle and cleanup of orphans

| Situation                                                                                          | Action                                     | By                    |
| -------------------------------------------------------------------------------------------------- | ------------------------------------------ | --------------------- |
| `PENDING` for more than 24 hours (upload never completed)                                          | Abort the multipart upload, mark `DELETED` | `cleanup` job, hourly |
| Complete but unattached for more than 24 hours, and not referenced by a `PENDING` checkout session | Delete the object, mark `DELETED`          | `cleanup` job         |
| Incomplete multipart uploads the database does not know about                                      | Bucket lifecycle rule: abort after 1 day   | Object storage        |
| `INFECTED`                                                                                         | Delete the object at once                  | scan job              |
| Attached to an order                                                                               | Kept as long as the order (4.8)            | –                     |
| User removes a file before attaching (`DELETE /files/{id}`)                                        | Delete the object, mark `DELETED`          | request               |

Objects are encrypted at rest. Enable bucket versioning for recovery from accidental deletion. Record `sizeBytes` per organisation so that a storage quota (and with it `STORAGE_FULL`) can be introduced without a migration.

### 11.6 How `OrderFile` maps

| Wire field (`OrderFile` in `src/types/order.ts`) | Model                        | Notes                                                                                                                                                                          |
| ------------------------------------------------ | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `id`                                             | `OrderFile.id`               | In the mock: the IndexedDB key                                                                                                                                                 |
| `name`                                           | `name`                       | Display only                                                                                                                                                                   |
| `size`                                           | `sizeBytes`                  |                                                                                                                                                                                |
| `type`                                           | `mimeType`                   | `""` when the browser could not tell                                                                                                                                           |
| `kind`                                           | `kind`                       |                                                                                                                                                                                |
| `url`                                            | –                            | Only set by the mock for the bundled sample scan (`/assets/samples/...`). Stored files never have it; `loadFile` already prefers `url` when present and otherwise loads by id. |
| `scan` (new, optional)                           | derived from `status`        | 11.3                                                                                                                                                                           |
| `Order.files[]`                                  | rows with `orderId` set      |                                                                                                                                                                                |
| `Message.messageFile`                            | the row with `messageId` set | At most one file per message                                                                                                                                                   |

---

## 12. Notifications, email and real-time

### 12.1 Who is notified of what

Rule of `notifyOrderParties` (`src/lib/mock/order-log.ts`): **everyone who works on the order** (the members of the ordering organisation, the members of the service lab, and all platform staff), restricted to `ACTIVE` users, **except the person who caused the event**, each person once. For system events nobody is excluded.

| Trigger                                        | `type`            | `title`                          | `body`                                                                                                          | Excluded actor |
| ---------------------------------------------- | ----------------- | -------------------------------- | --------------------------------------------------------------------------------------------------------------- | -------------- |
| Order created (`insertOrder`)                  | `order_created`   | "New order #`<n>`"               | "A rush order is due on `<dueDate>`." for rush, else "A new order is due on `<dueDate>`."                       | the creator    |
| Status changed by a user (`updateOrderStatus`) | `status_changed`  | "Order #`<n>` is now `<status>`" | "The status changed from `<from>` to `<to>`."                                                                   | the user       |
| Auto-completed                                 | `status_changed`  | "Order #`<n>` completed"         | "The review period ended, so the order was completed automatically."                                            | nobody         |
| Chat message sent (`sendMessage`)              | `message`         | "New message on order #`<n>`"    | "`<label>` wrote a message." with the label from `getSenderLabel`: "Client Lab", "Service Lab" or "Admin panel" | the sender     |
| Order cancelled (`cancelOrder`)                | `order_cancelled` | "Order #`<n>` was cancelled"     | "The order was cancelled and the payment refunded."                                                             | the user       |

No notification is created for: detail edits, the `shipped` log entry (the status change that accompanies it notifies), payout updates, patient or dentist changes. Statuses in texts are written as on the wire (`IN PROCESS`).

**Texts never name the patient or the dentist**, because service labs receive them.

Implementation: the notification rows are inserted with one `createMany` in the same transaction as the change (one query selects the recipients: users of the two organisations and of the platform organisation). In that transaction an outbox event is written as well; after commit the relay hands it to the `notifications` queue, which pushes to the recipients' sockets and enqueues emails. Delivery can be retried without creating rows twice.

### 12.2 Email

Vendor is open: implement a `MailTransport` interface with one adapter (SMTP is enough to start; any transactional provider can replace it). Every mail is sent by the `email` queue from a named template with a plain-text and an HTML part. Links point to `APP_URL`. **No mail contains patient names, dentist names, chat text or file names**; order mails identify the order by number and link to it.

| Template                      | To                                              | Trigger                                                                                    |
| ----------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `verify-email`                | New lab admin; any user who changed their email | Sign-up, email change, resend                                                              |
| `welcome`                     | Lab admin                                       | Email verified                                                                             |
| `invitation-employee`         | Invited employee                                | `POST /users`, resend                                                                      |
| `invitation-lab`              | Admin of a lab created by the platform          | `POST /labs`, resend                                                                       |
| `password-reset`              | User                                            | `POST /auth/password/forgot`                                                               |
| `password-changed`            | User                                            | Password changed or reset                                                                  |
| `email-changed`               | Old address                                     | Email changed                                                                              |
| `account-deactivated`         | User                                            | User or organisation set to `INACTIVE`                                                     |
| `order-created`               | Service lab members, platform staff             | Order assigned                                                                             |
| `order-status-changed`        | Parties, except the actor                       | Status change                                                                              |
| `order-delivered`             | Ordering organisation                           | Status `DELIVERED`: review within `<autoCompleteHours>` hours; tracking number for courier |
| `order-auto-completed`        | Parties                                         | Auto-completion                                                                            |
| `order-message`               | Parties, except the sender                      | New chat message; at most one mail per order and recipient per 15 minutes                  |
| `order-cancelled`             | Parties                                         | Cancellation; the ordering organisation's version mentions the refund                      |
| `payment-receipt`             | Payer                                           | Order paid: amount, order number, card last 4                                              |
| `checkout-failed-refunded`    | Payer                                           | Payment taken but the order could not be created (10.3)                                    |
| `refund-failed`               | Platform admins                                 | Refund failed permanently                                                                  |
| `file-rejected`               | Uploader                                        | Scan rejected a file                                                                       |
| `subscription-invoice-paid`   | Lab admin                                       | `invoice.paid`                                                                             |
| `subscription-payment-failed` | Lab admin                                       | `invoice.payment_failed`                                                                   |
| `plan-changed`                | Lab admin                                       | Plan change effective                                                                      |
| `newsletter-confirm`          | Subscriber                                      | Newsletter sign-up (double opt-in)                                                         |

Which in-app notifications are also mailed, and whether users can switch them off, is open question 17. Until decided: the security and billing mails are always sent; the order mails are sent to everyone the in-app notification goes to. Handle the provider's bounce and complaint callbacks by flagging the address so that it is not mailed again.

### 12.3 Real-time

The frontend polls `listNotifications()` every 15 seconds (`POLL_INTERVAL_MS`) and listens to the browser's `storage` event for changes from other tabs. Both are replaced by a WebSocket gateway (`RealtimeModule`, socket.io through NestJS's gateway support; for more than one API instance add the Redis adapter so that events reach sockets on other instances; verify the current package names).

**Connection and authentication.** NestJS does not run guards on a gateway's connection handler, so authentication is done explicitly in `handleConnection`:

1. The client calls `POST /realtime/tickets` (session cookie and CSRF token, like any other request) and receives a random single-use ticket valid for 30 seconds, stored in Redis with the session id.
2. It connects and passes the ticket in the handshake's `auth` payload. The gateway redeems the ticket, checks the `Origin` header against `APP_URL`, loads the session, and disconnects on any failure.
3. The socket stores the session id. When that session is revoked or expires, the gateway disconnects the socket.

A ticket is used rather than the cookie alone because it works when the socket endpoint is on another origin, and because it cannot be obtained by a cross-site page.

**Rooms.** Joined by the server only:

| Room                   | Members                                                                                           | Joined                                                                                                                                                        |
| ---------------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `user:<userId>`        | All sockets of one user                                                                           | On connect                                                                                                                                                    |
| `org:<organizationId>` | All sockets of an organisation's users (the platform organisation's room is "all platform staff") | On connect                                                                                                                                                    |
| `order:<orderNumber>`  | Sockets currently showing that order                                                              | When the client emits `order.subscribe { orderId }` and the order is visible to the user through the scoped client; left on `order.unsubscribe` or disconnect |

**Server-to-client events.** Payloads sent to rooms that mix roles carry ids and statuses only; anything that is redacted per role is fetched over REST afterwards, so redaction stays in one place.

| Event                  | Room                                                                        | Payload                                                       | What the frontend does                                                                                          |
| ---------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `notification.created` | `user:<id>`                                                                 | `{ notification: Notification, unreadCount: number }`         | Put it at the top of the `["notifications"]` query data; update the badge                                       |
| `notifications.read`   | `user:<id>`                                                                 | `{ ids: string[] \| "all", unreadCount: number }`             | Keep other tabs and devices in step                                                                             |
| `order.created`        | `org:` rooms of the ordering organisation, the service lab and the platform | `{ orderId: number }`                                         | Invalidate `["orders"]`, `["labs"]`                                                                             |
| `order.updated`        | the same three `org:` rooms and `order:<n>`                                 | `{ orderId: number, status: OrderStatus, updatedAt: string }` | Invalidate `["orders"]` (which includes `["orders", n]` and the payout list), `["order-events", n]`, `["labs"]` |
| `message.created`      | `order:<n>`                                                                 | `{ orderId: number, message: Message }`                       | Append to `["messages", n]`                                                                                     |
| `checkout.updated`     | `user:<id>`                                                                 | `{ checkoutId: string, status: string, orderId?: number }`    | Resolve the waiting step of the checkout                                                                        |
| `billing.updated`      | `org:<id>`                                                                  | `{}`                                                          | Invalidate `["billing"]`                                                                                        |
| `file.scanned`         | `user:<uploader>` and `order:<n>`                                           | `{ fileId: string, scan: "clean" \| "rejected" }`             | Update the file row                                                                                             |
| `session.revoked`      | the session's sockets                                                       | `{}`                                                          | Clear the query cache and go to `/login`                                                                        |

The invalidations mirror what the mutation hooks already invalidate locally (`useInvalidateOrders` in `src/features/orders/queries.ts`); the socket extends them to the _other_ users.

**Reliability.** Events are not replayed after a disconnect. On every (re)connect the client refetches `["notifications"]` and the active order queries. Keep a slow poll of the notification list (every 2 minutes) as a safety net against silent socket failures.

**Unread counts.** `GET /notifications/unread-count` returns the exact number; pushes carry `unreadCount` too. The bell currently counts unread items in the loaded list (the newest 50), which under-counts beyond 50; switch it to the count when the socket is introduced.

---

## 13. Background jobs

BullMQ on Redis, run by the worker process. In NestJS: `BullModule.registerQueue(...)` from `@nestjs/bullmq`, one `@Processor('<queue>')` class extending `WorkerHost` per queue.

### 13.1 Queues

| Queue                 | Job                                                                                                                                                                                                           | Trigger                                                    | Attempts and backoff                                                                  | Idempotency                                                                                       |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `outbox`              | Relay: publish unpublished `OutboxEvent` rows to their queues, then set `publishedAt`                                                                                                                         | Job scheduler, every 2 seconds                             | Runs forever; a failed publish is retried on the next tick                            | At-least-once; consumers deduplicate                                                              |
| `notifications`       | Push a batch of notification rows to sockets; enqueue their emails                                                                                                                                            | Outbox                                                     | 5, exponential from 2 s                                                               | Push duplicates are harmless; email jobs carry a deterministic job id                             |
| `email`               | Render and send one mail                                                                                                                                                                                      | Other jobs, auth flows                                     | 8, exponential from 30 s; permanent provider errors (invalid address) are not retried | Job id = `<template>-<entity id>-<recipient id>`; BullMQ ignores a second job with an existing id |
| `order-auto-complete` | Complete one delivered order (9.4)                                                                                                                                                                            | Delayed job at delivery; sweeper scheduler every 5 minutes | 5, exponential from 10 s                                                              | Handler re-checks status and `autoCompleteAt` under lock                                          |
| `stripe-webhook`      | Process one stored Stripe event (10.6)                                                                                                                                                                        | Webhook request                                            | 10, exponential from 10 s                                                             | `WebhookEvent` row plus state checks on the business object                                       |
| `refunds`             | Create the refund at Stripe (10.4)                                                                                                                                                                            | Outbox (cancel, failed checkout)                           | 8, exponential from 30 s                                                              | Stripe idempotency key = refund id; handler skips refunds that are not `PENDING`                  |
| `file-scan`           | Sniff type, scan, set status (11.3)                                                                                                                                                                           | `POST /files/{id}/complete`                                | 5, exponential from 15 s                                                              | Skips files that are not `UPLOADED`                                                               |
| `billing`             | Roll free-plan periods to the next month; synchronise subscription state; apply the grace-period rule                                                                                                         | Job schedulers, daily                                      | 3, exponential from 1 min                                                             | Updates are conditional on the stored period                                                      |
| `reconciliation`      | Compare Stripe and the database (10.8)                                                                                                                                                                        | Job scheduler, daily                                       | 3                                                                                     | Read-mostly; repairs call idempotent routines                                                     |
| `cleanup`             | Orphaned uploads (11.5); expired checkout sessions (cancel the PaymentIntent); expired sessions, tokens and invitations; idempotency keys; read notifications older than 90 days; old webhook and outbox rows | Job scheduler, hourly                                      | 3                                                                                     | Every step is a conditional delete                                                                |

### 13.2 Rules for all jobs

1. **At-least-once.** Every handler must be safe to run twice and after a crash halfway. The patterns above are: re-check state under a row lock, unique keys, conditional updates, provider idempotency keys.
2. **Retries:** `attempts` plus `backoff: { type: "exponential", delay }`. Without `attempts` a failed job is not retried at all. Jobs that exhaust their attempts stay in the failed set (`removeOnFail` keeps them for 14 days), are counted in a metric, and raise an alert.
3. **Deduplication:** pass a deterministic `jobId` whenever the same work could be enqueued twice. Custom ids must not contain `:` and must not be purely numeric.
4. **Recurring work** uses job schedulers (`queue.upsertJobScheduler(id, repeatOptions, template)`), registered at worker start; upserting makes deploys idempotent.
5. **Payloads contain ids only.** No patient data, no message text, no tokens in Redis. The handler loads what it needs.
6. **Outbox first.** A job that must happen because of a database change is never enqueued directly from the request: the change and an `OutboxEvent` are committed together and the relay enqueues. Otherwise a crash between commit and enqueue loses the side effect, and an enqueue before commit can run against data that does not exist yet.
7. **Housekeeping:** `removeOnComplete: { age: 3600, count: 1000 }`; a concurrency limit per queue (emails 5, scans 2, webhooks 5, others 1-2); graceful shutdown that lets running jobs finish; Redis configured not to evict keys (verify BullMQ's current Redis requirements).
8. **Clocks:** delayed jobs depend on synchronised clocks between API and worker hosts.

---

## 14. Security and compliance checklist

Each item is a requirement with a checkable outcome. Items marked **(edge)** are configured on the reverse proxy or hosting platform, not in NestJS.

### 14.1 Transport and network

- [ ] TLS 1.2 or newer on every public endpoint; HTTP redirects to HTTPS **(edge)**. HSTS is already sent by the frontend (`next.config.ts`: `max-age=63072000; includeSubDomains; preload`); send the same header from the API origin when it differs.
- [ ] TLS between the application and PostgreSQL, Redis and object storage whenever they are not on a private network; certificate verification enabled.
- [ ] PostgreSQL, Redis, the malware scanner and the worker have no public address.
- [ ] `TRUST_PROXY` is set to the real number of proxy hops, so that the client IP used for rate limiting and the audit log cannot be forged with `X-Forwarded-For`.
- [ ] Request body limits: 100 kB for JSON, 1 MB for the Stripe webhook; request timeout 30 seconds **(edge and application)**.
- [ ] The API serves JSON only. It serves no HTML and no user-uploaded content.

### 14.2 Headers, content security policy and CORS

The frontend already sends `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, a `Permissions-Policy` and HSTS (`next.config.ts`). The comment in that file defers the content security policy to the edge proxy and points here.

API responses:

- [ ] `X-Content-Type-Options: nosniff`, `Cache-Control: no-store`, `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'`, `Referrer-Policy: no-referrer`. The `helmet` middleware covers these (verify its current defaults).
- [ ] No `Server` or `X-Powered-By` header.

Frontend documents **(edge)**: a starting policy, to be run as `Content-Security-Policy-Report-Only` first and tightened from the reports.

```text
default-src 'self';
script-src 'self' 'nonce-<per-request>' https://js.stripe.com;
style-src 'self' 'unsafe-inline';
img-src 'self' data: blob: https://*.stripe.com;
font-src 'self';
connect-src 'self' <API origin, if different> <WebSocket origin, if different> <object storage origin> https://api.stripe.com;
frame-src https://js.stripe.com https://hooks.stripe.com;
worker-src 'self' blob:;
object-src 'none';
base-uri 'self';
form-action 'self';
frame-ancestors 'none';
```

Notes:

- The Stripe sources are the ones Stripe lists for Stripe.js and the Payment Element; verify the current list in Stripe's security documentation before enforcing.
- `connect-src` must include the object storage origin, because uploads and downloads go from the browser straight to presigned URLs (section 11).
- `blob:` in `img-src` and `worker-src` is needed for file previews and the 3D viewer, which work on object URLs.
- Next.js emits inline scripts. A nonce-based `script-src` requires the nonce to be generated per request and passed to Next.js; check the content security policy guide shipped with the installed version (`node_modules/next/dist/docs`) for how this interacts with prerendered pages (`cacheComponents` is enabled in `next.config.ts`) before choosing between nonces and hashes.
- `Permissions-Policy` currently contains `payment=(self)`. If wallet payments (Apple Pay, Google Pay) are enabled in the Payment Element, check whether Stripe's frame origin must be added (verify against Stripe's documentation).

CORS (only when the API is on another origin than the frontend; 5.3):

- [ ] `Access-Control-Allow-Origin` is exactly `APP_URL`, never `*` and never a reflection of the request's `Origin`.
- [ ] `Access-Control-Allow-Credentials: true`; allowed methods `GET, POST, PUT, PATCH, DELETE`; allowed headers `Content-Type, X-CSRF-Token, Idempotency-Key, X-Request-Id`; exposed headers `X-Request-Id, Retry-After`.
- [ ] The bucket's CORS rule allows `PUT` and `GET` from `APP_URL` only and exposes `ETag`.

### 14.3 Rate limiting

`@nestjs/throttler` with Redis storage (so that limits hold across instances), keyed by client IP unless stated. The authentication limits are in 5.2. Starting values for the rest; all are configuration:

| Scope                                        | Key     | Limit                                                                                        |
| -------------------------------------------- | ------- | -------------------------------------------------------------------------------------------- |
| Every route (`default`)                      | IP      | 300 / minute                                                                                 |
| Authenticated routes                         | user id | 600 / minute                                                                                 |
| `POST /auth/email/resend`, invitation resend | user id | 3 / hour; 5 / day per invitation                                                             |
| `POST /checkout/sessions`                    | user id | 10 / 10 minutes                                                                              |
| `POST /checkout/quote`                       | user id | 60 / minute                                                                                  |
| `POST /files`                                | user id | 60 / 10 minutes, and at most 20 files in `PENDING` per user                                  |
| `POST /orders/{orderNumber}/messages`        | user id | 30 / minute                                                                                  |
| `POST /realtime/tickets`                     | user id | 30 / minute                                                                                  |
| `POST /newsletter/subscriptions`             | IP      | 5 / hour                                                                                     |
| `GET /payouts/export`, `GET /audit-logs`     | user id | 10 / minute                                                                                  |
| `POST /webhooks/stripe`                      | none    | exempt from the application throttler; signature-verified; optional IP allow-list **(edge)** |

A coarse IP limit and a connection limit at the edge protect the application from floods that should never reach Node.js. Every rejection is `429 RATE_LIMITED` with `Retry-After`.

### 14.4 Application security

- [ ] Every route is protected by the global `SessionGuard` unless explicitly marked `@Public()`. A test enumerates the registered routes and fails when a route has neither `@Roles` nor `@Public` metadata.
- [ ] Authorisation is enforced in three layers: role on the route (6.2), tenant scope in the Prisma extension (4.6), ownership and state in the service (6.4, section 9).
- [ ] All input is validated by a zod schema at the boundary (body, query, path). Identifiers are validated as UUIDs or integers before they reach Prisma.
- [ ] Database access only through Prisma or tagged-template `$queryRaw`. `$queryRawUnsafe` and `$executeRawUnsafe` are banned by a lint rule.
- [ ] Output: serializers build responses field by field from an explicit `select`; no entity is ever returned as loaded. Password hashes, token hashes, TOTP secrets and storage keys have no serializer field.
- [ ] Service-lab redaction (6.3) is applied in the query (`select`), not after loading.
- [ ] User-supplied text (names, notes, chat, file names) is stored as is and escaped on output: React escapes it in the frontend, email templates escape it, and the CSV export neutralises cells that begin with `=`, `+`, `-` or `@` (the frontend's `src/lib/csv.ts` is the reference for the format).
- [ ] File names are never used in storage keys or file system paths; downloads use `Content-Disposition: attachment`.
- [ ] Outbound requests go only to configured hosts (Stripe, mail, scanner, object storage). No endpoint fetches a URL supplied by a user.
- [ ] Mass assignment is impossible: services map validated fields to columns explicitly; `role`, `organizationId`, `status` and money fields are never taken from a body except where section 7 says so.
- [ ] Sessions: 5.3 and 5.10. Tokens of every kind (session, reset, verification, invitation, WebSocket ticket) come from `crypto.randomBytes`, are single-purpose, expire, and are stored hashed (tickets: in Redis, deleted on use).
- [ ] Secrets are compared with `crypto.timingSafeEqual`.
- [ ] Error responses follow section 8; nothing internal leaks.

### 14.5 Secrets and keys

- [ ] All secrets come from the environment, injected by the platform's secret store. None in the repository, the image, the logs or error reports. `.env` files are git-ignored; `.env.example` holds names and dummy shapes only.
- [ ] Startup validation (2.2) refuses to start with missing or malformed values, and refuses test-mode Stripe keys when `NODE_ENV=production` and live keys otherwise.
- [ ] Separate credentials per environment. The application's database role cannot alter the schema; the migration role can, and is used only in the deploy step.
- [ ] Stripe: a restricted key with only the permissions used; separate webhook secrets per environment.
- [ ] Rotation procedures are written down and tested for: database passwords, `STRIPE_*`, S3 keys, `CSRF_SECRET` (invalidates CSRF tokens only), `FIELD_ENCRYPTION_KEY` (needs re-encryption of TOTP secrets; store a key id with each ciphertext), `PASSWORD_PEPPER` (cannot be rotated without keeping the old value for verification; store a pepper version with each hash).

### 14.6 Logging without health data

Structured JSON logs (for example `pino`), one line per request: timestamp, level, request id, method, route **pattern** (`/orders/:orderNumber`, not the raw URL with its query string), status, duration, user id, organisation id, role.

Never logged:

- request or response bodies, and query strings (they contain search terms such as patient names);
- patient, dentist or user names, email addresses, phone numbers, dates of birth, notes, prescription comments, chat text, file names;
- cookies, the `Authorization`, `X-CSRF-Token` and `Stripe-Signature` headers, tokens, presigned URLs, passwords, client secrets.

Implementation: an allow-list serializer for request logging (log only the listed fields) plus redaction paths as a second line of defence. Errors are logged with their stack and the request id; validation errors are logged as field paths without values. Job logs carry job ids and entity ids only. The same rules apply to the error tracker (scrub request data before sending) and to traces (no query parameter values in spans).

### 14.7 Audit log

`AuditLog` records who did what to which record, when, and from where. It is append-only for the application role (4.7), readable through `GET /audit-logs` by the platform `admin`, and kept for six years by default (4.8).

| Field                                    | Content                                                                                                   |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `occurredAt`, `requestId`                | When, and the request that caused it                                                                      |
| `actorId`, `actorRole`, `organizationId` | Who (null actor for system jobs)                                                                          |
| `ip`, `userAgent`                        | From where                                                                                                |
| `action`                                 | A verb from the list below                                                                                |
| `entityType`, `entityId`                 | What                                                                                                      |
| `metadata`                               | Small JSON: **names of changed fields, old and new status values, ids. Never the values of health data.** |

Actions:

| Group                           | Actions                                                                                                                                                                                                                                                           |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Authentication                  | `auth.login`, `auth.login_failed`, `auth.locked`, `auth.logout`, `auth.password_changed`, `auth.password_reset_requested`, `auth.password_reset`, `auth.email_verified`, `auth.mfa_enabled`, `auth.mfa_disabled`, `auth.session_revoked`                          |
| Accounts                        | `user.invited`, `user.invitation_accepted`, `user.updated`, `user.role_changed`, `user.status_changed`, `organization.created`, `organization.updated`, `organization.status_changed`                                                                             |
| Health data, **reads included** | `patient.read`, `patient.list`, `patient.created`, `patient.updated`, `dentist.read`, `dentist.list`, `dentist.created`, `dentist.updated`, `order.read`, `order.list`, `order.details_updated`, `file.uploaded`, `file.download`, `message.list`, `message.sent` |
| Order workflow                  | `order.created`, `order.status_changed`, `order.cancelled`, `order.auto_completed`, `order.payout_updated`                                                                                                                                                        |
| Money                           | `checkout.created`, `payment.succeeded`, `refund.created`, `refund.failed`, `billing.plan_changed`, `payout.exported`                                                                                                                                             |
| Configuration                   | `settings.updated`, `product.created`, `product.updated`, `specification.created`, `specification.updated`, `specification.deleted`                                                                                                                               |
| Administration                  | `audit.read`, `erasure.performed`                                                                                                                                                                                                                                 |

Read events for lists record the filter names and the number of rows, not the rows. Writes are logged inside the transaction of the change; reads are logged by an interceptor after the response is built (asynchronously, through the outbox, so that logging cannot slow down or fail a read).

### 14.8 Encryption at rest and backups

- [ ] PostgreSQL storage, Redis persistence, object storage and all backups are encrypted at rest, with provider-managed keys at least.
- [ ] Field-level encryption (AES-256-GCM, `FIELD_ENCRYPTION_KEY`) for TOTP secrets. Password hashes: argon2id with a pepper (5.1).
- [ ] PostgreSQL: automated daily backups plus point-in-time recovery (continuous WAL archiving), kept 35 days, stored in a second location.
- [ ] Object storage: versioning enabled; a lifecycle rule expires non-current versions after 35 days.
- [ ] Redis is not a system of record: losing it loses queued jobs, which the outbox, the sweepers and the reconciliation job regenerate. Enable append-only persistence anyway, to keep delayed jobs across restarts.
- [ ] Restore drills: 15.7.

### 14.9 Dependencies and supply chain

- [ ] Lockfile committed; CI installs with the lockfile frozen.
- [ ] Automated dependency updates and vulnerability alerts; a dependency audit in CI that fails on high severity.
- [ ] Container images are built from a pinned minimal base, run as a non-root user with a read-only file system, and are scanned before deploy.
- [ ] Secret scanning on the repository.
- [ ] Before adding a dependency, check whether Node.js built-ins cover it (`node:crypto` for tokens, HMAC, AES and hashing; built-in `fetch`).

### 14.10 HIPAA and GDPR readiness

Engineering requirements that such regimes typically translate into. **This is not legal advice**; which laws apply depends on where the labs and their patients are, and must be confirmed by counsel (open questions 14 and 15).

The system stores health-related personal data: patient name, date of birth, gender, clinical notes, prescriptions, scans and photographs, and the link between a patient and a treatment.

| Requirement                                    | Where it is met                                                                                                                                                                                                                         |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unique user identification, no shared accounts | One `User` per person; invitations (5.6)                                                                                                                                                                                                |
| Access control by role and need to know        | 6.2; redaction of patient and dentist identity for service labs (6.3)                                                                                                                                                                   |
| Automatic logoff                               | 12-hour absolute session; an idle timeout is open question 16                                                                                                                                                                           |
| Audit controls, including read access          | 14.7                                                                                                                                                                                                                                    |
| Integrity                                      | Constraints (4.7), append-only events and audit log, file hashes (`sha256`)                                                                                                                                                             |
| Transmission security                          | 14.1                                                                                                                                                                                                                                    |
| Encryption at rest                             | 14.8                                                                                                                                                                                                                                    |
| Minimum necessary                              | Service labs never receive patient or dentist names; notifications, emails, logs, Stripe metadata and job payloads carry no health data (10.1, 12.1, 12.2, 13.2, 14.6)                                                                  |
| Agreements with processors (BAA / DPA)         | Needed with every vendor that stores or can read the data: hosting, database, object storage, email, error tracking, log storage, malware scanning. Choose vendors and plans that offer them. Stripe receives no health data by design. |
| Data residency                                 | The region of database, bucket, backups and logs is configuration; decide per market (open question 15)                                                                                                                                 |
| Right of access and portability                | An export job per organisation: patients, dentists, orders and files as an archive (not built in v1; the data model allows it)                                                                                                          |
| Right to erasure, retention limits             | 4.8: anonymisation procedures and purge jobs; an erasure ledger for restores                                                                                                                                                            |
| Rectification                                  | Patients, dentists and profiles are editable                                                                                                                                                                                            |
| Breach detection and notification              | Alerts of 15.6; the audit log to establish scope; an incident runbook with contacts and deadlines                                                                                                                                       |
| Consent for the newsletter                     | Double opt-in, unsubscribe link (open question 22)                                                                                                                                                                                      |
| Residual risk: free text and files             | Comments, chat messages, file names and file contents can contain patient identity and are shown to service labs unredacted (open question 13)                                                                                          |
| Access by platform staff                       | `admin` and `employee` see all tenants' data; their accounts should use the second factor (5.9) and their reads are audited                                                                                                             |
| Environments                                   | Production data is never copied to development or staging; those use the seed                                                                                                                                                           |

---

## 15. Testing, CI/CD, deployment, observability

### 15.1 Tests

| Layer             | Scope                                                                                                      | Tools                                                                                                  | Notes                                                                                                                                                          |
| ----------------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit              | Pure rules: status transitions, pricing, due date, plan limits, serializers and redaction, capacity choice | Vitest (already used by the frontend)                                                                  | The modules moved to `packages/contracts` bring their tests along.                                                                                             |
| Integration       | Services and controllers against real PostgreSQL and Redis                                                 | Vitest, Supertest, containers started per run                                                          | No mocking of Prisma. Each test file gets a fresh schema (`prisma migrate deploy` on an empty database), which also tests the migrations.                      |
| Contract          | Every response validates against the wire types                                                            | zod schemas for `src/types` in `packages/contracts`                                                    | Run inside the integration tests: parse each response body.                                                                                                    |
| External services | Stripe, mail, scanner, object storage                                                                      | Stripe test mode and webhook fixtures signed with a test secret; MinIO; a mail catcher; a fake scanner | Never call live services from CI.                                                                                                                              |
| End to end        | Frontend against the API                                                                                   | Playwright                                                                                             | Smoke paths: sign up, verify, place and pay an order with a Stripe test card, move it through every status, chat with a file, cancel with refund, change plan. |

The frontend's existing `api.test.ts` files (for example `src/features/auth/api.test.ts`, `src/features/users/api.test.ts`, `src/features/order-wizard/api.test.ts`) describe the mock's behaviour case by case. Port each case to an integration test of the corresponding endpoint; they are the most precise statement of expected behaviour that exists.

Tests that must exist before the first production deploy:

1. **Cross-tenant isolation.** Seed two client labs and two service labs with orders, patients, dentists, specifications, files, messages, notifications and invoices. For every registered route and every role, call it as a user of lab A with ids of lab B: the answer must be `404` (or `403` by role), and no response body may contain an id, name or number belonging to lab B. The route list is read from the NestJS router, so a new route cannot be forgotten.
2. **Role matrix.** For every route and each of the six roles, the outcome (allowed or `403`) equals the matrix of 6.2, which is kept as data in the test.
3. **Redaction.** As `serviceAdmin` and `serviceEmployee`, no response on any route that returns orders contains a patient or dentist id or name, a non-zero amount or unit price, the payer's email, card digits, or a transaction or refund id (6.3); no activity log contains a `payout_updated` entry; no notification names a patient.
4. **Status machine.** Every (role, from, to) triple against the table of 9.1; the courier rule for `DELIVERED`; `deliveredAt` kept on accept and cleared on decline.
5. **Concurrency.** Twenty parallel order creations against one remaining unit of capacity yield exactly one order (9.3). Two parallel status changes: one wins, one gets `409`. Two parallel deliveries of the same webhook event create one order.
6. **Payments.** Success, decline, 3-D Secure return, webhook before and after the client poll, duplicate webhook, out-of-order events, no capacity after payment (refund), cancel (refund), refund failure.
7. **Authentication.** Lockout timing, uniform login and forgot-password answers, session revocation on password change and deactivation, CSRF rejection, single use and expiry of invitation and reset tokens.
8. **Plan limits.** Seat and monthly order limits at the boundary, including the month change in the lab's time zone; sign-up always starts on the free plan.
9. **Auto-complete.** Fires at `autoCompleteAt`; does not fire when the order left `DELIVERED`; recomputation after a settings change; the write guard of 9.4 when the job is late.
10. **Files.** Size mismatch on completion, wrong extension, download before the scan, download across tenants, orphan cleanup.

### 15.2 Continuous integration

On every pull request, in this order (fail fast):

1. Install with a frozen lockfile.
2. `prisma validate`, `prisma generate`, and a drift check that the migrations produce the schema (4.9).
3. Lint, format check and type check (`tsc --noEmit`, strict) for `api`, `web` and `contracts`.
4. Unit tests.
5. Integration tests with PostgreSQL, Redis and MinIO service containers.
6. Build the API and worker image; scan it.
7. Dependency audit and secret scan.
8. On the main branch: deploy to staging and run the end-to-end suite there.

Branch protection: review required; migrations and anything under `modules/auth`, `modules/payments` and `prisma/` require a second reviewer.

### 15.3 Environments

| Environment | Data                           | Stripe                              | Mail                             | Purpose                                |
| ----------- | ------------------------------ | ----------------------------------- | -------------------------------- | -------------------------------------- |
| Local       | Seed (`ENABLE_DEMO_SEED=true`) | Test mode, Stripe CLI for webhooks  | Mail catcher                     | Development                            |
| CI          | Created per run                | Fixtures                            | Fake                             | Tests                                  |
| Staging     | Seed; never production data    | Test mode, its own webhook endpoint | Sandbox or restricted recipients | Release verification, end-to-end tests |
| Production  | Real                           | Live mode                           | Real                             |                                        |

Every environment has its own database, Redis, bucket, keys and secrets. Configuration differs only through environment variables.

### 15.4 Deployment and migrations

Artifacts: one container image for the API and the worker (different start commands), and the frontend build.

Order of a release:

1. Build and test the image (15.2).
2. **Migrate:** run `prisma migrate deploy` as a one-off job with `DATABASE_MIGRATION_URL`, before any new application instance starts. A failed migration stops the release. `migrate dev`, `migrate reset` and `db push` are never run against shared environments.
3. Roll out the API with a rolling or blue-green strategy. The readiness probe gates traffic. The old version keeps running against the already-migrated schema, which is why migrations must be backward compatible (4.9, rule 5).
4. Roll out the worker. On shutdown both processes stop accepting work, let in-flight requests and jobs finish (`enableShutdownHooks`, a termination grace period of at least 30 seconds), then close Prisma and Redis.
5. Deploy the frontend. API changes within `v1` are additive, so either order of frontend and API works.
6. Rollback means deploying the previous image. Schema changes are not rolled back; they are fixed forward with a new migration.

Sizing to start with: two API instances behind the load balancer (socket.io needs sticky sessions unless only the WebSocket transport is allowed; verify against its documentation), one worker instance (two for availability; BullMQ distributes jobs), managed PostgreSQL with `instances × pool size` kept below the server's connection limit, managed Redis with persistence.

### 15.5 Health checks

| Probe               | Checks                                                                                      | Used for                   |
| ------------------- | ------------------------------------------------------------------------------------------- | -------------------------- |
| `GET /health/live`  | The process responds                                                                        | Restarting a hung instance |
| `GET /health/ready` | `SELECT 1` on PostgreSQL, `PING` on Redis, bucket reachable; `503` otherwise                | Admitting traffic          |
| Worker heartbeat    | The worker writes a timestamp to Redis every 15 seconds; a small HTTP port exposes liveness | Restarting a hung worker   |

Probe responses contain statuses only: no versions, host names or error texts.

### 15.6 Observability

**Logs:** 14.6, shipped to a central store with access control and a retention of 30 to 90 days.

**Metrics** (Prometheus format or the platform's equivalent):

| Area      | Metrics                                                                                                                              |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| HTTP      | Request count and duration histogram by route pattern, method and status class                                                       |
| Database  | Pool in use and waiting, query duration, slow queries (over 200 ms)                                                                  |
| Queues    | Waiting, active, delayed, failed per queue; job duration; age of the oldest waiting job                                              |
| Outbox    | Unpublished rows and the age of the oldest                                                                                           |
| Webhooks  | Events received, processed, failed; processing delay                                                                                 |
| Business  | Orders created, checkout sessions by final status, payments, refunds by status, auto-completions, sign-ups, failed and locked logins |
| Files     | Uploads started and completed, scan duration, rejected files, files waiting for a scan                                               |
| Real-time | Connected sockets, tickets issued and rejected                                                                                       |

**Tracing:** OpenTelemetry for HTTP, Prisma, Redis and outbound calls, with the request id as a trace attribute; propagate the trace context into job payloads.

**Error tracking:** unhandled errors of API and worker with release, request id, user id and organisation id; request bodies, headers and cookies scrubbed (14.6).

**Alerts** (page someone):

| Condition                                     | Threshold to start with                                                    |
| --------------------------------------------- | -------------------------------------------------------------------------- |
| 5xx rate                                      | over 1 % for 5 minutes                                                     |
| p95 latency                                   | over 1 second for 10 minutes                                               |
| Readiness failing                             | any instance for 2 minutes                                                 |
| Failed jobs                                   | any in `refunds` or `stripe-webhook`; more than 10 in 10 minutes elsewhere |
| Oldest waiting job                            | over 5 minutes (`email`, `notifications`), over 15 minutes (`file-scan`)   |
| Outbox backlog                                | oldest unpublished row older than 1 minute                                 |
| Delivered orders past `autoCompleteAt`        | any older than 15 minutes                                                  |
| Reconciliation differences                    | any (10.8)                                                                 |
| Paid checkout session without order or refund | any older than 10 minutes                                                  |
| Login failures                                | sudden rise against the baseline (credential stuffing)                     |
| Database                                      | connections above 80 % of the limit; storage above 80 %; backup failure    |
| Certificates                                  | expiry within 14 days                                                      |

### 15.7 Backups and restore drills

- Targets to confirm with the owner: recovery point objective 5 minutes (point-in-time recovery), recovery time objective 4 hours.
- A restore drill every quarter: restore the latest backup into an isolated environment, check the migration status, run a consistency script (order, payment and file counts; every `OrderFile` in `CLEAN` has its object in the restored bucket), and record the time taken.
- After a restore from a backup, re-apply erasures from the erasure ledger (4.8) and run the reconciliation job (10.8) before reopening.
- The runbook for these steps lives in the repository and is updated after every drill.

---

## 16. Frontend integration guide

The frontend was built so that a server can replace the mock without touching the screens: components call hooks in `queries.ts`, hooks call functions in `api.ts`, and only those functions (plus `src/lib/session.ts`, `src/lib/files.ts`, `src/features/billing/limits.ts` and the notifications hook) know about the mock. This section lists every change on the frontend side.

### 16.1 Configuration

| Variable                             | Meaning                                                                                                                                                                                                                                                                            |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_API_URL`                | Already declared in `src/config/env.ts` (a URL or the empty string; default empty). **Origin** of the API without a path: empty when the API is served from the frontend's origin (recommended, 5.3), otherwise for example `http://localhost:4000`. The client appends `/api/v1`. |
| `NEXT_PUBLIC_APP_URL`                | Already declared. Must equal the API's `APP_URL`.                                                                                                                                                                                                                                  |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | New. Add it to the schema in `src/config/env.ts`.                                                                                                                                                                                                                                  |

When the API is on another site than the frontend, proxy it through Next.js so the browser sees one origin (5.3):

```ts
// next.config.ts (API_ORIGIN is a server-side variable, for example http://api.internal:4000)
async rewrites() {
  return [{ source: "/api/v1/:path*", destination: `${process.env.API_ORIGIN}/api/v1/:path*` }];
}
```

### 16.2 The fetch client

One module replaces `readDb` / `updateDb` / `latency` in every `api.ts`. It sends the session cookie, attaches the CSRF token, and converts the error contract of section 8 into the `ApiError` the UI already handles.

First extend `src/lib/api-error.ts`: append `RATE_LIMITED`, `CSRF`, `EMAIL_NOT_VERIFIED`, `MFA_REQUIRED` and `INTERNAL` to `API_ERROR_CODES`, and give `ApiError` an optional third constructor argument that keeps `status`, `fields`, `retryAfter` and `requestId`. Existing `new ApiError(code, message)` calls and `isApiError()` keep working.

```ts
// src/lib/api-client.ts
import { env } from "@/config/env";
import { API_ERROR_CODES, ApiError, type ApiErrorCode } from "@/lib/api-error";

const BASE_URL = `${env.NEXT_PUBLIC_API_URL}/api/v1`;

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
type Query = Record<string, string | number | boolean | undefined>;

interface RequestOptions {
  body?: unknown;
  query?: Query;
  /** `false` for public routes (login, sign-up, password reset): there is no session to bind a token to. */
  csrf?: boolean;
  idempotencyKey?: string;
  signal?: AbortSignal;
}

export interface Paginated<T> {
  data: T[];
  meta: { page: number; pageSize: number; total: number; totalPages: number };
}

interface ErrorBody {
  error: {
    code: string;
    message: string;
    requestId?: string;
    fields?: { path: string; message: string }[];
    retryAfter?: number;
  };
}

let csrfToken: string | null = null;

/** Call after login, sign-up and logout: the token is bound to the session. */
export function forgetCsrfToken(): void {
  csrfToken = null;
}

async function getCsrfToken(): Promise<string> {
  if (csrfToken === null) {
    const result = await send<{ csrfToken: string }>("GET", "/auth/csrf");
    csrfToken = result.csrfToken;
  }
  return csrfToken;
}

function isErrorBody(value: unknown): value is ErrorBody {
  if (typeof value !== "object" || value === null || !("error" in value)) return false;
  const { error } = value;
  return typeof error === "object" && error !== null && "code" in error && "message" in error;
}

function toErrorCode(code: string): ApiErrorCode {
  return API_ERROR_CODES.find((candidate) => candidate === code) ?? "INTERNAL";
}

async function send<T>(
  method: Method,
  path: string,
  options: RequestOptions = {},
  isRetry = false
): Promise<T> {
  const url = new URL(`${BASE_URL}${path}`, window.location.origin);
  for (const [key, value] of Object.entries(options.query ?? {})) {
    if (value !== undefined) url.searchParams.set(key, String(value));
  }

  const headers = new Headers({ Accept: "application/json" });
  if (options.body !== undefined) headers.set("Content-Type", "application/json");
  if (method !== "GET" && options.csrf !== false) {
    headers.set("X-CSRF-Token", await getCsrfToken());
  }
  if (options.idempotencyKey) headers.set("Idempotency-Key", options.idempotencyKey);

  const response = await fetch(url, {
    method,
    headers,
    credentials: "include",
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    signal: options.signal,
  });

  if (response.status === 204) return undefined as T;

  const isJson = response.headers.get("content-type")?.includes("application/json") ?? false;
  const payload: unknown = isJson ? await response.json() : null;
  if (response.ok) return payload as T;

  if (!isErrorBody(payload)) {
    throw new ApiError("INTERNAL", `Request failed with status ${response.status}`, {
      status: response.status,
    });
  }

  const { error } = payload;
  const code = toErrorCode(error.code);
  if (code === "CSRF" && !isRetry) {
    forgetCsrfToken();
    return send<T>(method, path, options, true);
  }
  throw new ApiError(code, error.message, {
    status: response.status,
    fields: error.fields,
    retryAfter: error.retryAfter,
    requestId: error.requestId,
  });
}

export const api = {
  get: <T>(path: string, options?: RequestOptions) => send<T>("GET", path, options),
  post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    send<T>("POST", path, { ...options, body }),
  put: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    send<T>("PUT", path, { ...options, body }),
  patch: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    send<T>("PATCH", path, { ...options, body }),
  delete: <T>(path: string, options?: RequestOptions) => send<T>("DELETE", path, options),
};

/** Loads every page of a list endpoint. Interim: see the notes below. */
export async function fetchAll<T>(path: string, query: Query = {}): Promise<T[]> {
  const items: T[] = [];
  let page = 1;
  let totalPages = 1;
  do {
    const result = await api.get<Paginated<T>>(path, { query: { ...query, page, pageSize: 100 } });
    items.push(...result.data);
    totalPages = result.meta.totalPages;
    page += 1;
  } while (page <= totalPages);
  return items;
}
```

Notes:

- The `as T` casts are the one place where the wire is trusted. In development, parse responses with the zod schemas of `packages/contracts` to catch drift.
- **`401`.** `AuthGate` already redirects to `/login` when the profile query fails. Add a global `onError` to the `QueryCache` and `MutationCache` in `src/lib/query-client.ts` that, for an `ApiError` with `status === 401` and code `UNAUTHORIZED`, clears the cache and navigates to `/login`. A `403 UNAUTHORIZED` (role) must not sign the user out: show the existing "not authorised" state.
- **`fetchAll` is interim.** The list functions return whole arrays today, and the screens filter, sort and paginate in the browser. `fetchAll` keeps that working on day one. Afterwards move the screens with potentially large lists to server-side paging, in this order: orders, payout, patients, notifications, dentists, employees, labs. Their hooks then take `{ page, pageSize, search, sort, ... }`, include the parameters in the query key, and return `Paginated<T>`.
- **`Idempotency-Key`.** Generate one `crypto.randomUUID()` per user intent (one click on "Pay", "Change plan", "Cancel order"), keep it across automatic retries, and discard it when the user changes the input.
- **Retries.** TanStack Query must not retry `4xx` answers. Retry `429` only after `retryAfter`.
- **Server components.** All data access runs in client components today (`"use client"` in every `queries.ts`). The client above uses `window` and therefore stays client-only. Should a server component need data later, it must forward the incoming `Cookie` header itself.

### 16.3 Replacing the `api.ts` bodies

Function names, parameters and return types stay, except where the table says otherwise, so `queries.ts` and the components do not change. The client-side `schema.parse(input)` calls stay as a first line of defence.

```ts
// src/features/orders/api.ts (after)
export async function listOrders(): Promise<Order[]> {
  return fetchAll<Order>("/orders");
}

export async function getOrder(orderId: number): Promise<Order> {
  return api.get<Order>(`/orders/${orderId}`);
}

export async function updateOrderStatus(
  orderId: number,
  input: UpdateOrderStatusInput
): Promise<Order> {
  return api.patch<Order>(`/orders/${orderId}/status`, updateOrderStatusSchema.parse(input));
}

export async function setPayoutStatus(orderId: number, status: PayoutStatus): Promise<Order> {
  return api.put<Order>(`/orders/${orderId}/payout`, { status: payoutStatusSchema.parse(status) });
}
```

| File                                                            | What changes beyond "call the endpoint of 7.20"                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `auth/api.ts`                                                   | `login`, `signup`: `csrf: false`; no `startSession()`; call `forgetCsrfToken()` afterwards. The redirect to `/billing` after a sign-up with a paid plan stays as it is (`signup-form.tsx`). `getProfile`: `GET /auth/me`. `logout`: becomes `async`, calls `POST /auth/logout`, then `forgetCsrfToken()`; callers clear the query cache as they do now. `requestPasswordReset`: returns `Promise<void>`; delete `PasswordResetMail`, `demo-inbox.tsx` and its use in `forgot-password-form.tsx`; the screen says that a link has been sent if an account uses the address. `resetDemoData`, `useResetDemoDataMutation` and the demo account picker (`demo-accounts.tsx`) are removed from production builds. `MAX_FAILED_LOGINS` and `LOCKOUT_MS` are no longer needed by the client; show `retryAfter` from the `ACCOUNT_LOCKED` error instead. New functions: `verifyEmail(token)`, `resendVerification()`, `getInvitation(token)`, `acceptInvitation(input)`, with the pages `/verify-email` and `/accept-invitation`. Login must handle `MFA_REQUIRED` once the second factor has a UI. |
| `users/api.ts`                                                  | `createEmployee` returns `{ account }` without `temporaryPassword` (16.4). `listEmployees` is `fetchAll("/users")`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `labs/api.ts`                                                   | `createLab` returns `{ account }`. `startSubscription`, `pickServiceLab` and `ServiceCapacity` are deleted (server-side).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `orders/api.ts`                                                 | `findVisibleOrder`, `quoteDraft`, `assertOrderable`, `insertOrder` and the private helpers (`visibleOrders`, `toVisibleOrder`, `completeDueOrders`, `readOrdersDb`, `resolveServices`, ...) are deleted. `cancelOrder` sends an `Idempotency-Key`. `listPayoutOrders` is `fetchAll("/payouts/orders")` until the payout page uses the server's filters, summary and export (7.14).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `order-details/api.ts`                                          | `sendMessage`: unchanged signature; the attached file has been uploaded by `storeFile` before.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `order-wizard/api.ts`                                           | `getQuote`: `POST /checkout/quote`. `checkout` changes (16.5).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `payments/api.ts`                                               | `chargeCard` and `Charge` are deleted. `getSavedCard` returns the reduced `SavedCard` or `null`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `billing/api.ts`                                                | `changePlan({ planId })` without `card`; returns `{ overview, clientSecret }` (16.5).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `notifications/api.ts`                                          | `listNotifications`: the first page of `GET /notifications` (50 items), not `fetchAll`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `pricing`, `patients`, `dentists`, `specifications`, `settings` | Bodies only. List functions use `fetchAll`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |

Other places that read the mock directly:

| Place                                 | Change                                                                                                                                                                    |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/lib/roles.ts`, `getLabId(user)`  | Return `user.labId`. Query keys that use it (`employees`, `specifications`) keep working.                                                                                 |
| `src/features/billing/limits.ts`      | Deleted: `assertSeatAvailable` and `assertOrderAllowed` run on the server. The usage figures the UI shows come from `BillingOverview`.                                    |
| `src/features/analytics/analytics.ts` | Keeps computing from `listOrders()` for now (7.19, open question 19).                                                                                                     |
| `src/features/payout/*`               | Keeps computing from `listPayoutOrders()` and `useLabsQuery()`; switch to `GET /payouts/summary` and `GET /payouts/export` when the list is paged.                        |
| Auto-complete                         | The UI derives its countdown from `deliveredAt` and the `autoCompleteHours` setting; nothing to change. The order flips to `COMPLETED` through the `order.updated` event. |

### 16.4 Wire type changes

Everything else in `src/types` is unchanged.

| Type                                                                     | Change                                                                                                                                                                                                                                                                                                  |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PublicUser` (`src/types/user.ts`)                                       | Add `labId: string` and `emailVerified: boolean`. `createId` stays (the creator's user id) but is no longer used to find the lab.                                                                                                                                                                       |
| `CreatedAccount<T>` (`src/lib/mock/accounts.ts`)                         | Becomes `{ account: T }` and moves out of the mock folder; `temporaryPassword` is removed. Delete `src/components/shared/temporary-password-dialog.tsx` and its use in `add-user-form.tsx` and `add-lab-form.tsx`; show "An invitation was sent to `<email>`" and a "Resend invitation" action instead. |
| `User` (the stored shape with `password`, `failedLogins`, `lockedUntil`) | No longer exists on the client; only `PublicUser` does.                                                                                                                                                                                                                                                 |
| `SavedCard` (`src/features/payments/api.ts`)                             | `{ brand: string; last4: string; expMonth: number; expYear: number }`; no `card`.                                                                                                                                                                                                                       |
| `Charge`, and `CardInput` as API input                                   | Removed.                                                                                                                                                                                                                                                                                                |
| `OrderFile` (`src/types/order.ts`)                                       | Optional `scan?: "pending" \| "clean" \| "rejected"` (11.3).                                                                                                                                                                                                                                            |
| `PasswordResetMail`                                                      | Removed.                                                                                                                                                                                                                                                                                                |
| `ApiErrorCode`                                                           | Five new codes (8.2).                                                                                                                                                                                                                                                                                   |
| Lists                                                                    | `Paginated<T>` envelope on the wire; unwrapped by `fetchAll` until the screens page.                                                                                                                                                                                                                    |
| Ids                                                                      | `_id` values are UUIDs instead of 24-character hex strings. Nothing in the frontend may depend on their length or format.                                                                                                                                                                               |
| `orderId`                                                                | Unchanged: the order number, an integer from 1001.                                                                                                                                                                                                                                                      |
| Checkout                                                                 | New types `CheckoutSession` and `ChangePlanResult` (7.12, 7.15).                                                                                                                                                                                                                                        |

### 16.5 Card form to Stripe Elements

The shared card form (`src/components/shared/card-form.tsx`; `cardSchema`, `TEST_CARD`, `DECLINED_CARD_NUMBER` and the Luhn check in `src/lib/payment.ts`) is replaced by Stripe's Payment Element in both places that use it: the wizard's payment step (`order-wizard/components/payment-step.tsx`) and the plan dialog (`billing/components/plan-payment-dialog.tsx`). Use the official `@stripe/stripe-js` and `@stripe/react-stripe-js` packages (verify the current component and hook names in their documentation).

Order payment:

```ts
// 1. When the payment step opens (or on "Pay"): create the session.
const session = await api.post<CheckoutSession>(
  "/checkout/sessions",
  { draft },
  { idempotencyKey }
);

// 2. Render <Elements stripe={stripePromise} options={{ clientSecret: session.clientSecret }}>
//    with <PaymentElement /> inside. On submit:
const result = await stripe.confirmPayment({
  elements,
  confirmParams: {
    return_url: `${env.NEXT_PUBLIC_APP_URL}/orders/add?checkout=${session.checkoutId}`,
  },
  redirect: "if_required",
});
if (result.error) {
  // Declines and card validation problems are reported by Stripe.js, not by our API.
  throw new ApiError("CARD_DECLINED", result.error.message ?? "Your card was declined.");
}

// 3. Wait for the server to confirm through the webhook:
//    GET /checkout/sessions/{id} every 2 s, for up to 60 s.
const order = await waitForOrder(session.checkoutId);
```

- Mapping Stripe.js errors to `ApiError("CARD_DECLINED")` keeps the payment step's existing error handling (`isApiError(error, "CARD_DECLINED")`) unchanged. Show Stripe's message: it is written for the customer.
- `waitForOrder` resolves with `session.order` on `COMPLETED`, throws `ApiError(session.error.code, ...)` on `FAILED` (for example `NO_CAPACITY`: the payment was refunded), and on timeout tells the user that the payment was received and the order will appear shortly, then opens the order list. A `checkout.updated` socket event short-cuts the polling.
- After a 3-D Secure redirect the page loads with `?checkout=<id>`: skip to step 3. The wizard's persisted draft (`order-wizard/store.ts`) is cleared only when the order exists.
- The `checkout` function keeps its `Promise<Order>` result but takes `{ draft, stripe, elements }` instead of `{ draft, card }` (or is split into `createCheckoutSession` and `confirmCheckout`); the mutation hook in `order-wizard/queries.ts` is adjusted accordingly and invalidates the same keys as today.
- The quote shown before payment still comes from `getQuote`; the amount charged is `session.quote.total`. If they differ (a price changed in between), show the new total before confirming.

Plan change: call `changePlan({ planId })`. When `clientSecret` is `null` the change is done; otherwise confirm it with the Payment Element in the plan dialog and refetch `["billing"]` when `billing.updated` arrives (or after a short poll). The saved-card hint uses `getSavedCard()`; card management moves to the Stripe customer portal (`POST /billing/portal-session`).

Test cards: the mock's `4242 4242 4242 4242` (success) and `4000 0000 0000 0002` (declined) are Stripe's own test numbers and behave the same in Stripe test mode.

### 16.6 Session handling

`src/lib/session.ts` is deleted. There is nothing to store: the cookie is invisible to JavaScript.

| Today                                                 | With the server                                                                                                    |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `startSession(userId, token)` in `login` and `signup` | The server sets the cookie                                                                                         |
| `getSessionUserId()` decides whether a session exists | `GET /auth/me` succeeds or answers `401`; `AuthGate` renders from the profile query's state (loading, user, error) |
| `requireSessionUserId()` throws `UNAUTHORIZED`        | The server answers `401 UNAUTHORIZED`                                                                              |
| `endSession()` in `logout`                            | `POST /auth/logout`                                                                                                |
| Expiry after `SESSION_LIFETIME_MS`                    | The server expires the session; the next request answers `401`                                                     |
| The `storage` event keeps tabs in step                | The `session.revoked` socket event; otherwise the next request                                                     |

Guest-only pages (`/login`, `/signup`) decide with the same profile query whether to redirect a signed-in user. `RoleGuard`, `PasswordGate` and `needsLabDetails()` keep working from `PublicUser`. Add a banner for `emailVerified === false` with a "Resend" action.

### 16.7 Files

In `src/lib/files.ts` only `storeFile` and `loadFile` change; the checks, `guessFileKind`, `describeFileError` and `downloadBlob` stay. `src/lib/mock/file-store.ts` (IndexedDB) is deleted.

```ts
interface InitiatedUpload {
  file: OrderFile;
  upload: { partSize: number; parts: { partNumber: number; url: string }[]; expiresAt: string };
}

export async function storeFile(file: File, kind?: FileKind, orderId?: number): Promise<OrderFile> {
  // The extension and size checks stay as they are today, then:
  const { file: record, upload } = await api.post<InitiatedUpload>("/files", {
    name: file.name,
    size: file.size,
    type: file.type,
    kind: kind ?? guessFileKind(file.name),
    orderId,
  });

  const parts: { partNumber: number; etag: string }[] = [];
  for (const part of upload.parts) {
    const start = (part.partNumber - 1) * upload.partSize;
    const response = await fetch(part.url, {
      method: "PUT",
      body: file.slice(start, start + upload.partSize),
    });
    const etag = response.headers.get("ETag");
    if (!response.ok || !etag) throw new ApiError("INTERNAL", `${file.name} could not be uploaded`);
    parts.push({ partNumber: part.partNumber, etag });
  }

  return api.post<OrderFile>(`/files/${record.id}/complete`, { parts });
}

export async function loadFile(file: OrderFile): Promise<Blob> {
  const source = file.url ?? (await api.get<{ url: string }>(`/files/${file.id}/download`)).url;
  const response = await fetch(source);
  if (!response.ok) throw new ApiError("NOT_FOUND", `${file.name} could not be downloaded`);
  return response.blob();
}
```

- Requests to presigned URLs carry **no** credentials and no custom headers.
- `orderId` is passed by the chat's attach button (`order-details/components/message-box.tsx`); the wizard (`order-wizard/components/upload-fields.tsx`) omits it.
- A file removed from the wizard before checkout calls `DELETE /files/{id}`.
- Show progress per part and the scan state (`file.scan`); disable preview and download until it is `clean`.
- For large scans, prefer handing the signed URL to the browser (a download link) or streaming it into the 3D loader over holding a 50 MB `Blob` twice in memory.

### 16.8 Real-time

In `src/features/notifications/queries.ts`: remove `POLL_INTERVAL_MS` with its `refetchInterval`, and the `storage` listener (`isDbStorageEvent`); set a slow fallback interval (2 minutes).

Add one provider below `AuthGate` that owns the socket:

1. `POST /realtime/tickets`, then connect with the ticket in the handshake's `auth` payload.
2. On each server event, update the TanStack Query cache as listed in 12.3. The keys are those of `src/lib/query-keys.ts`.
3. On reconnect: get a new ticket, then invalidate `["notifications"]` and the active order queries.
4. The order detail page emits `order.subscribe { orderId }` on mount and `order.unsubscribe` on unmount.
5. On `session.revoked`, or a connection rejected for authentication: clear the cache and go to `/login`.
6. Disconnect on logout.

The bell's unread badge uses `unreadCount` from the events and `GET /notifications/unread-count`.

### 16.9 What is deleted

| Path                                                                                                                      | Reason                                                                                                                                                               |
| ------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/lib/mock/*` (`db.ts`, `seed.ts`, `guards.ts`, `accounts.ts`, `order-log.ts`, `file-store.ts`, `id.ts`, `latency.ts`) | The server is the data layer. Until then they are the reference: `seed.ts` for the server's seed (4.10), `guards.ts` for section 6, `order-log.ts` for 9.2 and 12.1. |
| `src/lib/session.ts`                                                                                                      | 16.6                                                                                                                                                                 |
| Card validation in `src/lib/payment.ts`, `src/components/shared/card-form.tsx`                                            | 16.5                                                                                                                                                                 |
| `src/features/billing/limits.ts`                                                                                          | Server-side                                                                                                                                                          |
| `src/features/auth/components/demo-inbox.tsx`, `demo-accounts.tsx`                                                        | Demo only; may stay behind a development flag for local work against the seed                                                                                        |
| `src/components/shared/temporary-password-dialog.tsx`                                                                     | Invitations                                                                                                                                                          |
| `src/test/setup.ts`, `src/test/helpers.ts` (mock database set-up) and the `api.test.ts` files                             | The behaviour they test moves to the server's integration tests (15.1). Keep the tests of pure modules.                                                              |

The modules that move to `packages/contracts` (2.4) are then imported from there instead of from `@/types`, `@/lib` and the feature folders; a path alias keeps the import statements stable.

### 16.10 Suggested order of migration

The mock and the server can coexist per feature, because each `api.ts` is switched on its own. Authentication has to be first: every other call needs the session.

1. `api-client.ts`, `api-error.ts`, environment; `auth` (login, profile, logout, sign-up, forgot and reset password) and `AuthGate`.
2. `users` and `labs` (with invitations), `settings`.
3. `pricing`, `patients`, `dentists`, `specifications`.
4. Files (`storeFile`, `loadFile`).
5. `orders`: reads (list, detail, events), then status changes, detail edits, cancel, payout.
6. `order-wizard` and `payments` with Stripe in test mode.
7. `order-details` (chat).
8. `notifications`, then the socket provider.
9. `billing` with Stripe Billing.
10. Delete the mock; move lists to server-side paging; analytics and payout summaries from the server.

While both exist, a feature still on the mock cannot see data created through the server, and the other way round; switch dependent features together (steps 5 and 6, for example).

---

## 17. Open questions for the product owner

Decisions the code cannot answer. Each has a default the server implements until the owner decides, so none of them blocks the start of development; the ones marked **blocking** must be settled before production.

| #   | Question                                                                                                                                                                                                                                                                                                                                                                                                                                             | Why it matters                                                                                                                 | Default until decided                                                                                                                                                                                                                      |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | **What is the "10% tax of" line on the payout page?** `src/features/payout/payout.ts` computes `tenPercent = round(total × 0.1)` and `actualTotal = total + tenPercent`. Is it a tax, a platform commission, or a leftover of the old application? Should it be added to, or deducted from, what a service lab receives?                                                                                                                             | It defines what the platform owes its service labs.                                                                            | The summary endpoint reproduces the two numbers exactly as the page does; no money is moved on their basis (9.12).                                                                                                                         |
| 2   | **What does a service lab earn per order**, and may service labs see amounts at all? Today they see neither prices nor payments, and no earning rule exists.                                                                                                                                                                                                                                                                                         | Needed for payout amounts, for Stripe Connect, and for any earnings view for service labs. **Blocking for automated payouts.** | `Payout.amountCents` stays empty; a payout is a paid / unpaid flag set by the platform admin (10.7).                                                                                                                                       |
| 3   | **Plans.** Are the prices and limits in `src/config/plans.ts` final (Starter 0 / 2 seats / 20 orders; Pro 49.00 / 10 / 200; Enterprise 199.00 / unlimited)? The file calls them placeholders. Calendar-month billing without proration (as the mock does), or Stripe's default anniversary billing with proration? A trial period? When does a downgrade take effect? What may a lab still do when a renewal payment fails?                          | Determines the Stripe Billing configuration and the plan-limit rules. **Blocking for paid plans.**                             | The values of the file; every lab starts on the free plan and pays when it upgrades (decided, 5.5); Stripe's defaults for proration; downgrade immediate; seven days of grace when past due (10.5).                                        |
| 4   | **Refund policy.** Cancelling always refunds the full amount, whatever work has been done, and only platform staff can cancel. Should there be partial refunds or a cancellation fee once an order is `IN PROCESS`? May a client lab cancel its own order before work starts? Who bears the payment processor's fee on refunds?                                                                                                                      | Money and dispute handling.                                                                                                    | Full refund; platform staff only (9.10).                                                                                                                                                                                                   |
| 5   | **Tax.** Must sales tax, VAT or GST be charged on orders and subscriptions, and shown on invoices? In which jurisdictions?                                                                                                                                                                                                                                                                                                                           | Prices, invoices, Stripe Tax configuration, legal compliance. **Blocking where tax applies.**                                  | No tax is computed. Amounts are treated as final.                                                                                                                                                                                          |
| 6   | **Currency.** One platform currency is set in the settings and can be changed while orders in the old currency exist. Is one currency for all labs intended, or a currency per lab or per order? What should a currency change do to the catalogue prices?                                                                                                                                                                                           | Catalogue prices are single integers without a currency of their own.                                                          | One platform currency; each order, payment and invoice stores the currency it was made in; changing the setting affects new quotes only and converts nothing (7.18).                                                                       |
| 7   | **Capacity and assignment.** When every service lab is full, the order is refused (`NO_CAPACITY`). Should there be a waiting list or manual assignment by platform staff instead? Should clients choose a service lab, or assignment consider specialisation or location? What happens to the open orders of a service lab that is deactivated: reassign, or leave?                                                                                  | Core workflow; lost sales when capacity is short.                                                                              | Automatic assignment to the lab with the most free capacity; refusal when none; no reassignment (9.3).                                                                                                                                     |
| 8   | **Dentists and patients as users.** Dentists and patients are records of a client lab. Will dentists get logins (to place prescriptions), or patients a portal?                                                                                                                                                                                                                                                                                      | Roles, tenancy and consent would change substantially.                                                                         | No. Six roles only.                                                                                                                                                                                                                        |
| 9   | **Remakes and warranty.** A delivered or completed order that has to be redone: a new paid order, a free remake linked to the original, a reopening? A client can send a `DELIVERED` order back to `IN PROCESS`, and platform staff can reopen a `COMPLETED` one; are those the remake path, and how often may they be used?                                                                                                                         | Status machine, pricing, payout of the service lab.                                                                            | Only what exists: decline from `DELIVERED` and reopening by platform staff, without limit; no remake entity (9.1).                                                                                                                         |
| 10  | **Payout visibility and corrections.** Should service labs see their payout status and a statement? (The order's `payout` field currently reaches both labs; the report does not.) Reopening a completed order resets its payout to unpaid: what if the money has really been sent?                                                                                                                                                                  | Ledger integrity; trust of the service labs.                                                                                   | As implemented: the `payout` field is on every order response, the report is for the platform `admin` only, and reopening resets the flag without any money movement (6.3, 9.1, 9.13).                                                     |
| 11  | **Time zones and working days.** Due dates, "overdue", the monthly order limit and payout months depend on a calendar. Whose: the ordering lab's, the service lab's, the platform's? Should turnaround skip public holidays?                                                                                                                                                                                                                         | Off-by-one-day errors across zones; realistic due dates.                                                                       | Each organisation has a time zone (from the browser at sign-up); lab-related rules use the ordering lab's zone, platform reports use `DEFAULT_TIME_ZONE`; turnaround counts Monday to Friday without holidays, as the frontend does (9.5). |
| 12  | **Lab identity.** A lab is one admin account: its name is the admin's name, its email and phone are the admin's. Should a lab have several admins, a contact separate from the admin's login, a person's name for the admin, a way to transfer ownership?                                                                                                                                                                                            | The schema already separates `Organization` and `User`; the API still mirrors the old coupling.                                | One owner per lab; lab name and owner name are kept identical (3.4).                                                                                                                                                                       |
| 13  | **Health data reaching service labs.** Names are hidden from service labs, but prescription comments, item notes, detail-form texts, chat messages, file names and the files themselves (scans, photographs, PDFs) are shown unredacted and can identify a patient. Is that acceptable under the agreements with the service labs, or must content be reviewed, warned about, or restricted?                                                         | Privacy compliance; contracts between the parties. **Blocking for production with real patients.**                             | As implemented: structured identity fields are hidden, free content is not (6.3). The UI should warn against putting names in comments.                                                                                                    |
| 14  | **Legal framework.** Terms of service, privacy policy, and data processing or business associate agreements between the platform, the labs and the vendors. Must users accept terms at sign-up, and must the acceptance be recorded? Must an email address be verified before the first sign-in rather than before the first payment?                                                                                                                | Sign-up flow, stored consent, vendor choice. **Blocking for production.**                                                      | No acceptance is recorded; verification is required before checkout and plan change only (5.5).                                                                                                                                            |
| 15  | **Retention and residency.** How long are orders, files, chats, audit logs and backups kept? In which country or region must data be stored? Are there markets with stricter rules?                                                                                                                                                                                                                                                                  | Purge jobs, hosting region, backup policy. **Blocking for production.**                                                        | 10 years for orders and their files, 6 years for the audit log, 35 days for backups, one region chosen at deployment (4.8).                                                                                                                |
| 16  | **Sign-in policy.** (a) May the login screen say that an email has no account (the mock does), or must it give one answer for both cases? (b) Passwords are limited to 20 characters by the forms; raise the limit? (c) Emailed invitations, or temporary passwords shown to the admin as today? (d) An idle timeout shorter than the 12-hour session? (e) Is a second factor mandatory for platform staff, and optional or mandatory for lab users? | Security posture and a few screens.                                                                                            | (a) one answer; (b) 20, as the shared schema says; (c) invitations; (d) none; (e) available, not enforced (section 5).                                                                                                                     |
| 17  | **Notifications and email.** Which events are also sent by email, and can users switch categories off? Should service labs be notified when a payout is marked paid? Should detail edits notify the service lab (today they do not)?                                                                                                                                                                                                                 | Email volume; preference storage and UI.                                                                                       | Every in-app notification is also emailed, without preferences; nothing for payouts and detail edits (12.1, 12.2).                                                                                                                         |
| 18  | **Detail forms.** Which product offers which detail form is a product attribute (`detailForm`). Are the option lists of the crown-and-bridge and implant forms fixed (then the server should reject unknown values), or expected to change often? Are any fields mandatory for certain products?                                                                                                                                                     | Validation strictness; whether JSON storage is enough or columns are needed for reporting.                                     | All detail fields optional; values are length-checked strings; at most one entry of each form per ordered item (9.9).                                                                                                                      |
| 19  | **Analytics.** The analytics page computes everything in the browser from the full order list. Which figures are needed, for which roles, over which periods?                                                                                                                                                                                                                                                                                        | A server-side endpoint is needed before order volumes grow.                                                                    | The page keeps working through `GET /orders`; no server-side analytics in v1 (7.19).                                                                                                                                                       |
| 20  | **Onboarding of service labs.** Anyone can sign up as a service lab. Must the platform vet and approve a service lab before it receives orders? Who sets its capacity?                                                                                                                                                                                                                                                                               | Quality and fraud control; order content goes to these labs.                                                                   | A self-registered service lab has no capacity and receives nothing until a platform admin sets one, which acts as the approval (5.5).                                                                                                      |
| 21  | **Editing after placement.** After checkout a client can change the patient, the dentist and the detail forms, but not the services, teeth, due date, priority, shipping method, comments or files. Should those be editable, and how are price differences then charged or refunded?                                                                                                                                                                | Order edit endpoint, payments.                                                                                                 | Only what exists (9.9). Additional files can be sent through the chat.                                                                                                                                                                     |
| 22  | **Newsletter.** Is double opt-in required, where do the addresses go (an email marketing provider?), and how do people unsubscribe?                                                                                                                                                                                                                                                                                                                  | Consent law; integration.                                                                                                      | Addresses are stored in `NewsletterSubscriber` with a confirmation mail; nothing else is sent to them by this system.                                                                                                                      |

---

## 18. Frontend additions after this specification

Sections 1 to 17 describe the frontend as it was when they were written. Since then the frontend
gained the screens below, all on the demo data layer. Where this section and an earlier one
disagree about what **the mock** does, this section is right; what **the server** has to do is
unchanged unless a row says "new".

### 18.1 What changed in the mock

| Topic                | Before                               | Now                                                                                                                                                                     |
| -------------------- | ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Storage key          | `dental-lab:db:v2`                   | `dental-lab:db:v3`                                                                                                                                                      |
| Accounts by an admin | Temporary password shown once        | Invitation as in 5.6: `createEmployee()` and `createLab()` return `CreatedAccount` with the invitation link, shown on screen in place of the email (`InvitationDialog`) |
| Email verification   | Not present                          | As in 5.5. `sendVerificationEmail()` returns the "mail" for the screen; paid plans and placing orders answer `EMAIL_NOT_VERIFIED` until confirmed                       |
| Terms                | Not present                          | `signupSchema` and `acceptInvitationSchema` require `acceptTerms: true`; the account stores when the terms were accepted                                                |
| Second factor        | Not present                          | TOTP as in 5.9 (`src/lib/totp.ts`, RFC 6238). Not yet in the mock: recovery codes, and the password check of `POST /auth/mfa/disable` (the mock asks for a code only)   |
| Sessions             | One session per browser, not listed  | Listed and revocable as in 5.10                                                                                                                                         |
| Audit log            | Not present                          | Written by the mock for sign-ins and administrative changes; page `/audit-log`                                                                                          |
| Subscription         | One invoice on upgrade, no renewal   | Card on file, renewal each month, `past_due` with a grace period of `PAST_DUE_GRACE_DAYS` (7) and then a fall back to the free plan (`billing/limits.ts`)               |
| Plans                | Constants in `src/config/plans.ts`   | Stored rows, seeded from the constants, editable by the platform admin; each plan has `capabilities`                                                                    |
| File scan            | Not present                          | `OrderFile.scan` (`pending`, `clean`, `infected`); a file can be opened only when `isFileAvailable()`                                                                   |
| `mustChangePassword` | Set for accounts created by an admin | No longer set by anything in the mock; the field and `PasswordGate` remain for the case described in 5.6                                                                |

### 18.2 New functions and their endpoints

Endpoints marked **new** are not in section 7 and have to be added to it. The others exist there.

| File              | Function                                               | Endpoint                                                                      | Access                                  |
| ----------------- | ------------------------------------------------------ | ----------------------------------------------------------------------------- | --------------------------------------- |
| `auth/api.ts`     | `sendVerificationEmail`                                | `POST /auth/email/verification` (5.5)                                         | any                                     |
|                   | `verifyEmail`                                          | `POST /auth/email/verify` (5.5)                                               | public                                  |
|                   | `getInvitation`, `acceptInvitation`                    | `GET /auth/invitations/{token}`, `POST /auth/invitations/accept`              | public                                  |
|                   | `resendInvitation`                                     | **new** `POST /users/{id}/invitation`                                         | whoever may edit the account            |
|                   | `unsubscribeNewsletter`                                | **new** `DELETE /newsletter/subscriptions` with `{ emailAddress }`            | public                                  |
| `security/api.ts` | `setupMfa`, `enableMfa`, `disableMfa`                  | `/auth/mfa/*` (5.9)                                                           | any                                     |
|                   | `listSessions`, `revokeSession`, `revokeOtherSessions` | `GET /auth/sessions`, `DELETE /auth/sessions/{id}`, `DELETE /auth/sessions`   | any                                     |
| `audit/api.ts`    | `listAuditLogs`                                        | `GET /audit-logs` (7.19)                                                      | `admin`                                 |
| `users/api.ts`    | `deleteEmployee`                                       | **new** `DELETE /users/{id}`                                                  | admin of the same lab                   |
|                   | `updateNotificationPreferences`                        | **new** `PATCH /auth/me/notification-preferences`                             | any                                     |
| `labs/api.ts`     | `deleteLab`                                            | **new** `DELETE /labs/{id}`                                                   | `admin`                                 |
| `patients/api.ts` | `deletePatient`                                        | **new** `DELETE /patients/{id}`                                               | ordering roles                          |
| `dentists/api.ts` | `deleteDentist`                                        | **new** `DELETE /dentists/{id}`                                               | ordering roles                          |
| `pricing/api.ts`  | `deleteProduct`                                        | **new** `DELETE /products/{id}`                                               | `admin`                                 |
| `orders/api.ts`   | `updateOrderRequest`                                   | **new** `PATCH /orders/{orderNumber}/request`                                 | client lab of the order, platform staff |
|                   | `reassignOrder`                                        | **new** `POST /orders/{orderNumber}/reassign` with `{ serviceLabId, reason }` | platform staff                          |
|                   | `getRemakeInfo`                                        | **new** `GET /orders/{orderNumber}/remake`                                    | whoever may read the order              |
|                   | `requestRemake`                                        | **new** `POST /orders/{orderNumber}/remake` with `{ reason }`                 | client lab of the order, platform staff |
| `billing/api.ts`  | `listPlans`                                            | `GET /plans` (7.15)                                                           | public                                  |
|                   | `updatePlan`                                           | **new** `PATCH /plans/{id}`                                                   | `admin`                                 |
|                   | `getEntitlements`                                      | **new** `GET /billing/entitlements`, or a field of `GET /auth/me`             | any                                     |
|                   | `savePaymentMethod`, `removePaymentMethod`             | `POST /billing/setup-intent` and the Stripe customer portal (7.15, 16.5)      | lab admins                              |
|                   | `getSubscriptionReport`                                | **new** `GET /billing/subscriptions`                                          | `admin`                                 |
| `contact/api.ts`  | `sendContactMessage`                                   | **new** `POST /contact-messages`                                              | public                                  |
|                   | `listContactMessages`, `deleteContactMessage`          | **new** `GET /contact-messages`, `DELETE /contact-messages/{id}`              | platform staff                          |

The input of every function is validated by the zod schema beside it (`schemas.ts` of the
feature); the server validates with the same schemas (7.1).

### 18.3 Rules behind the new functions

The mock enforces each of these in `api.ts`, and each has tests beside it. The server enforces
them again. Three error codes were added to `src/lib/api-error.ts` and belong in section 8:
`EMAIL_NOT_VERIFIED` (`403`), `FEATURE_LOCKED` (`403`) and `IN_USE` (`409`); `MFA_REQUIRED` is
the one of 5.9.

**Deleting records.** A record that other records depend on is not deleted; the mock answers
`409 IN_USE` and the screens suggest switching it off instead:

| Record   | Cannot be deleted when                                                                                              |
| -------- | ------------------------------------------------------------------------------------------------------------------- |
| Employee | Never blocked: an employee created by the caller can always be deleted; orders keep the name they recorded          |
| Lab      | It has orders or subscription invoices. Deleting a lab deletes its employees, patients, dentists and specifications |
| Patient  | An order refers to the patient                                                                                      |
| Dentist  | An order refers to the dentist                                                                                      |
| Service  | An order contains the service                                                                                       |

On the server "delete" is the soft delete of 4.9 (`deletedAt`), not the removal of the row.

**Cancelling.** A client lab may cancel its own order while the order is `ASSIGNED`, with a
reason; the payment is refunded in full (9.5). Once the lab has started, only platform staff
cancel. Service labs never cancel.

**Changing the request.** While an order is `ASSIGNED`, its client lab and platform staff may
change the due date, the comments, the shipping method and the attached files
(`updateOrderRequestSchema`). The due date may not be earlier than the service allows (9.2).
Teeth and services are not changed this way, because they set the price that was paid; for those
the order is cancelled and placed again. After the lab has started the answer is
`409 INVALID_TRANSITION`.

**Reassigning.** Platform staff move an order that is `ASSIGNED`, `IN PROCESS` or `PENDING` to
another active service lab with free capacity (`NO_CAPACITY` otherwise). The order returns to
`ASSIGNED`, both labs are notified, and the order's activity shows a `reassigned` event with the
reason. Capacity (9.3) is counted for the new lab from that moment.

**Remakes.** Within `Settings.remakeWindowDays` (default 30, editable on `/settings`) after an
order was completed, its client lab or platform staff may request one remake with a reason. The
remake is a new order with the same patient, dentist, teeth, services and service lab, a total
of zero and no payment, linked through `Order.remakeOf`; the original shows the link. A remake
cannot itself be remade, and it pays the service lab nothing in the payout report. If the lab
has no free capacity the answer is `NO_CAPACITY`. New on the server: columns `remakeOfId` and
`remakeReason` on `Order`, `remakeWindowDays` on `Settings`, and the order event types
`reassigned` and `remake_created`. Whether a remake is free in every case, and who pays the
service lab for it, are business decisions; the rule here is the default.

**Plan capabilities.** A plan lists `capabilities`: `analytics`, `csvExport`, `scanViewer`. The
mock computes analytics and the CSV file in the browser, so there the gate is in the UI only
(`useCapability`). On the server it must be enforced: `GET /analytics/*` and the export
endpoints answer `403 FEATURE_LOCKED` when the caller's lab lacks the capability. Platform staff
have every capability.

**Editing plans.** `PATCH /plans/{id}` changes name, description, price, limits, capabilities
and the selling points. Limits apply at once; a new price applies from the next renewal and is
never charged for a period already paid. With Stripe, a price change creates a new Stripe Price
and moves subscriptions at their renewal (10).

**Renewal.** The mock renews when the app is opened: a due subscription with a card creates an
invoice and a new period; without a usable card it becomes `past_due`, the lab's admins are
notified, and after the grace period the lab moves to the free plan. On the server this is driven
by Stripe webhooks (10) and not by a job of our own.

**Notification preferences.** Per user, one switch each for new orders, status changes, messages
and cancellations (`User.notificationPreferences`). A switched-off kind is not written to the
bell and, on the server, not emailed. Security mail (password changed, new sign-in) is always
sent.

**File scan.** A new file is `pending` and cannot be opened; the mock marks it `clean` shortly
afterwards, or `infected` when its name contains `eicar`, which stands in for the scanner of
section 11.

**Contact messages.** Public and unauthenticated: rate-limit by IP as for the newsletter (14),
add a CAPTCHA if abuse appears, and treat the text as untrusted. The form asks people not to
include patient data.

### 18.4 Pages added

`/verify-email`, `/accept-invitation`, `/terms`, `/privacy`, `/contact`, `/unsubscribe` (public);
`/billing/invoice/[invoiceNo]`, `/payout-status`, `/subscriptions`, `/plans`, `/audit-log`,
`/support` (signed in). The emails of 12 link to `/verify-email`, `/accept-invitation` and
`/unsubscribe?email=...`.

### 18.5 Client-side error reports

`src/lib/report-error.ts` posts `{ message, stack, source, path, userAgent, occurredAt }` as JSON
to `NEXT_PUBLIC_ERROR_REPORT_URL` when that is set. Either point it at the monitoring service of
15.6 or add **new** `POST /client-errors` (public, rate-limited, body capped at 16 kB, stored as
a log line only).

### 18.6 Browser tests

`e2e/` holds Playwright tests of the main journeys against the demo data. When a feature moves to
the server they run against a seeded test environment (4.10) instead; the "mail" links they read
from the screen then come from the mail catcher of the test environment.
