# DentalLab project brief

DentalLab is a web platform where dental laboratories order work from each other. A **client lab** sends a digital prescription with files and 3D scans and pays by card. A **service lab** makes the work and delivers it. The **platform team** runs the service in between: labs, prices, payouts and settings.

**Status:** the web application works from sign-up to payout on demo data stored in the browser. The server and database are fully specified but not built yet, so the product cannot take real orders or real money today.

- Part 1 describes the product and needs no technical knowledge.
- Part 2 is for developers.
- Part 3 shows what is done, what is missing and which decisions are open.

## Contents

- [Part 1: Product](#part-1-product)
  - [Who uses it](#1-who-uses-it)
  - [How an order works](#2-how-an-order-works)
  - [Features](#3-features)
  - [Services and prices](#4-services-and-prices)
  - [Subscription plans](#5-subscription-plans)
  - [Main business rules](#6-main-business-rules)
- [Part 2: Technical](#part-2-technical)
  - [Stack and architecture](#7-stack-and-architecture)
  - [Code structure](#8-code-structure)
  - [Pages and access](#9-pages-and-access)
  - [Data model](#10-data-model)
  - [Quality checks](#11-quality-checks)
  - [Run it](#12-run-it)
- [Part 3: Status](#part-3-status)
  - [Done, simulated, not built](#13-done-simulated-not-built)
  - [Roadmap](#14-roadmap)
  - [Decisions needed from the owner](#15-decisions-needed-from-the-owner)

---

## Part 1: Product

### 1. Who uses it

There are three sides, each with an admin and employees.

| Side        | Role                 | What they do                                                                                                                                                                           |
| ----------- | -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Platform    | Super Admin          | Sees every order. Manages labs, platform employees, services and prices, payouts and settings. Can cancel an order with a refund.                                                      |
| Platform    | Super Employee       | Sees and supports every order, and can cancel with a refund. No access to lab or employee management, prices, analytics, payouts or settings.                                          |
| Client lab  | Client Lab           | The lab's own account. Places and pays for orders, accepts or declines the work, manages patients, dentists, employees, the lab's specifications and its subscription. Sees analytics. |
| Client lab  | Client Lab Employee  | Places and follows orders, and manages patients, dentists and specifications. No access to employees, analytics or billing.                                                            |
| Service lab | Service Lab          | The lab's own account. Receives orders, does the work, delivers it, and manages its employees and subscription. Sees analytics without amounts.                                        |
| Service lab | Service Lab Employee | Works on the orders assigned to the lab.                                                                                                                                               |

Each lab sees only its own orders. Dentists and patients are records kept by the client lab; they do not sign in.

### 2. How an order works

1. **Prescription.** The client lab chooses the patient and dentist, picks teeth on a chart (or a whole upper or lower arch), selects the service for each, and adds shade or implant details, files, a due date and a shipping method.
2. **Payment.** The price is calculated from the service list. The client lab pays by card, and the order is created only after the payment succeeds.
3. **Assignment.** The platform gives the order to the service lab with the most free capacity.
4. **Work.** The service lab starts the order. Both labs use the order's chat for questions and files.
5. **Delivery.** The service lab marks the order as delivered. Courier deliveries need a carrier and tracking number.
6. **Review.** The client lab accepts the work, or declines it and sends it back. Without an answer, the order completes by itself after 72 hours.
7. **Payout.** The platform admin records that the service lab has been paid.

```mermaid
stateDiagram-v2
  state "IN PROCESS" as IN_PROCESS
  [*] --> ASSIGNED: Client lab pays
  ASSIGNED --> IN_PROCESS: Service lab starts
  IN_PROCESS --> PENDING: Service lab has a question
  PENDING --> IN_PROCESS: Question answered
  IN_PROCESS --> DELIVERED: Service lab delivers
  PENDING --> DELIVERED: Service lab delivers
  DELIVERED --> COMPLETED: Client lab accepts, or 72 hours pass
  DELIVERED --> IN_PROCESS: Client lab declines
  ASSIGNED --> CANCELLED: Platform cancels
  IN_PROCESS --> CANCELLED: Platform cancels
  PENDING --> CANCELLED: Platform cancels
  DELIVERED --> CANCELLED: Platform cancels
  COMPLETED --> [*]
  CANCELLED --> [*]
```

The diagram shows the normal path. Platform staff can also correct a status by hand, including reopening a completed order. A service lab can set an order to pending or delivered only when the last message in its chat was written by one of the two labs.

### 3. Features

#### Ordering

- Order form with tooth chart, arch selection and card payment
- Standard or rush priority, with the earliest possible due date worked out from the services
- Order form in one view with a live summary: what is still missing, the price lines, the total and the earliest due date
- Dashboard that says what to do next: orders that need attention, counters that filter the list, the split by status and the orders due on each of the next seven days
- Search, filters (status, rush, overdue), sorting, grid and table views, and spreadsheet (CSV) export
- Opening an order by its number from any page, and a progress track on each order with the next step in words
- Printable work ticket and invoice

#### Dental tools

- Detail forms for crown and bridge work and for implants, filled in per tooth
- 3D viewer for STL, PLY and OBJ scans, directly in the browser
- Tooth numbers shown in FDI, Universal or Palmer notation, chosen by each user
- Patient records with case history, dentist records, and reusable lab specifications; each record page opens with its key facts

#### Communication

- Chat with attachments on every order
- Notifications for new orders, status changes, messages and cancellations
- Activity log on every order: what changed, when, and who did it

#### Lab and team management

- Sign-up for client and service labs with acceptance of the terms, email confirmation, and password reset
- Employee accounts by invitation link, which can be switched off or deleted
- Two-step sign-in with an authenticator app, and a list of active sessions that can be signed out
- Notification preferences per user
- Capacity setting per service lab

#### Money

- Subscription plans with usage overview, card on file, monthly renewal, a grace period after a failed payment, and invoices; the billing page shows the next charge, how much of each limit is left and what every other plan costs more or less
- Plan features: analytics, CSV export and the 3D viewer are unlocked by plan
- Payout status for service labs, without amounts
- Payout report by month and lab, with paid and unpaid marking and CSV export
- Full refund when an order is cancelled

#### Platform administration

- Service list with prices and turnaround times
- Settings for the rush fee, the review period, the remake period and the currency
- Plans: names, prices, limits and unlocked features can be edited
- Subscriptions: recurring revenue, plan and payment state per lab, all invoices
- Audit log of sign-ins and administrative changes
- Support inbox for messages from the contact form
- Reassigning an open order to another service lab
- Deleting labs, employees, patients, dentists and services that are not in use
- Analytics over 3, 6 or 12 months: orders and revenue or spend per month with the change against the month before, orders by status, top services, average turnaround and on-time rate

#### Public site

- Landing page with pricing and newsletter sign-up
- Terms of service, privacy policy, contact form and newsletter unsubscribe
- One-time notice about what the site stores in the browser
- Light and dark theme on every page, following the device or chosen by the user
- One design for the landing page, the sign-in pages and the app, usable from phone width upwards; on a phone the menu opens from the top bar

### 4. Services and prices

These nine services come with the demo data. The platform admin can change them, add new ones or switch them off. Prices are per tooth or per arch.

| Service         | Type      | Priced per | Price   | Turnaround (working days) |
| --------------- | --------- | ---------- | ------- | ------------------------- |
| Crown           | Fixed     | Tooth      | $120.00 | 5                         |
| Bridge          | Fixed     | Tooth      | $150.00 | 7                         |
| Implant         | Implant   | Tooth      | $320.00 | 10                        |
| Veneer          | Fixed     | Tooth      | $140.00 | 6                         |
| Inlay / Onlay   | Fixed     | Tooth      | $110.00 | 5                         |
| Full denture    | Removable | Arch       | $450.00 | 12                        |
| Partial denture | Removable | Arch       | $380.00 | 10                        |
| Night guard     | Appliance | Arch       | $90.00  | 4                         |
| Clear aligner   | Appliance | Arch       | $250.00 | 8                         |

### 5. Subscription plans

> The prices and limits below are placeholders. The owner has to set the real ones before launch.

| Plan       | Price per month | Employee accounts | Orders per month |
| ---------- | --------------- | ----------------- | ---------------- |
| Starter    | Free            | 2                 | 20               |
| Pro        | $49.00          | 10                | 200              |
| Enterprise | $199.00         | Unlimited         | Unlimited        |

- Every lab starts on Starter. A paid plan begins once it is paid for.
- The order limit affects client labs only, because service labs do not place orders.
- Only the two limits in the table are enforced. The pricing page also lists analytics, CSV export and the 3D viewer under Pro, but the application does not restrict them by plan yet.

### 6. Main business rules

| Rule            | How it works                                                                                                                                                                              |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Assignment      | Free capacity is a service lab's capacity minus its open orders. The lab with the most free capacity gets the order. If no lab has room, the order is refused before the card is charged. |
| New service lab | A service lab that signs up itself has no capacity, so it receives no orders until the platform admin sets one.                                                                           |
| Due date        | The earliest due date follows the slowest service in the order, counted in working days (Monday to Friday).                                                                               |
| Rush            | Halves the turnaround, rounded up, and adds 25% to the order price. The percentage is a setting.                                                                                          |
| Price changes   | Orders keep the names and prices they were placed with.                                                                                                                                   |
| Review period   | A delivered order completes by itself after 72 hours. The period is a setting.                                                                                                            |
| Cancelling      | Only platform staff can cancel, and only before completion. The full amount is refunded and the order stays on record.                                                                    |
| Privacy         | Service labs never see the patient's or dentist's name, or what the client paid. Comments, chat messages and files are not filtered, so a name written there is visible to them.          |
| Accounts        | Switching off a lab also blocks all of its employees.                                                                                                                                     |

---

## Part 2: Technical

### 7. Stack and architecture

| Layer           | Today                                                                | Planned (specified in [BACKEND.md](BACKEND.md)) |
| --------------- | -------------------------------------------------------------------- | ----------------------------------------------- |
| Web application | Next.js 16 (App Router), React 19, TypeScript in strict mode         | Same                                            |
| Interface       | Tailwind CSS 4, shadcn/ui on Base UI, Recharts, three.js             | Same                                            |
| State and forms | TanStack Query 5, Zustand, react-hook-form with zod                  | Same                                            |
| API             | Functions in the browser that behave like the future endpoints       | NestJS, REST and WebSocket                      |
| Data            | One JSON document in `localStorage`                                  | PostgreSQL with Prisma                          |
| Files           | IndexedDB in the browser                                             | S3-compatible object storage                    |
| Jobs            | Overdue deliveries are completed whenever orders are read or changed | Redis with BullMQ                               |
| Payments        | Simulated card check                                                 | Stripe                                          |
| Email           | None; the reset link is shown on screen                              | Transactional email provider (not chosen)       |

Every feature reads and writes data only through its own `src/features/<feature>/api.ts`. These functions check input, roles and business rules themselves, so moving to the real server means replacing the function bodies. Most screens, forms and queries stay as they are; the main exceptions are the card form, which becomes Stripe's, and session handling, which moves to a secure cookie.

```mermaid
flowchart LR
  UI["Pages and components"] --> Q["queries.ts<br/>TanStack Query"]
  Q --> A["api.ts<br/>validation, roles, rules"]
  A -->|today| M[("Browser storage<br/>demo data")]
  A -.->|planned| S["NestJS API"]
  S -.-> P[("PostgreSQL")]
```

### 8. Code structure

```text
src/
  app/          Routes: a thin page around a feature component
  features/     One folder per feature: api, queries, schemas, logic, components
  components/   Shared interface parts, layout and shadcn/ui
  config/       Site details, environment variables, subscription plans
  lib/          Roles, session, formatting, tooth numbering, CSV
    mock/       Demo database, seed data and file store
  types/        Data model shared by the whole application
docs/           This brief and the backend specification
```

Conventions and the full folder description are in the [README](../README.md#project-layout).

### 9. Pages and access

The application has 47 pages. The groups used below:

| Group in this table | Roles in the code                                    |
| ------------------- | ---------------------------------------------------- |
| Public              | No sign-in needed                                    |
| Everyone            | All six roles                                        |
| Ordering roles      | `admin`, `employee`, `clientAdmin`, `clientEmployee` |
| Admins              | `admin`, `clientAdmin`, `serviceAdmin`               |
| Lab admins          | `clientAdmin`, `serviceAdmin`                        |
| Platform admin      | `admin`                                              |
| Platform staff      | `admin`, `employee`                                  |
| Service lab admin   | `serviceAdmin`                                       |

| Route                      | Page                                                  | Access                     |
| -------------------------- | ----------------------------------------------------- | -------------------------- |
| `/home`                    | Landing page                                          | Public                     |
| `/login`                   | Sign in                                               | Public                     |
| `/signup`                  | Lab sign-up                                           | Public                     |
| `/forgot-password`         | Request a reset link                                  | Public                     |
| `/reset-password`          | Choose a new password                                 | Public                     |
| `/verify-email`            | Confirm an email address                              | Public                     |
| `/accept-invitation`       | Choose a password for an invited account              | Public                     |
| `/terms`                   | Terms of service                                      | Public                     |
| `/privacy`                 | Privacy policy                                        | Public                     |
| `/contact`                 | Contact form                                          | Public                     |
| `/unsubscribe`             | Stop the newsletter                                   | Public                     |
| `/`                        | Dashboard with the order list                         | Everyone                   |
| `/order/[orderId]`         | Order details, chat, files, status, activity          | Everyone (own orders)      |
| `/order/[orderId]/print`   | Work ticket                                           | Everyone (own orders)      |
| `/order/[orderId]/invoice` | Order invoice                                         | Ordering roles             |
| `/orders/add`              | New order                                             | Ordering roles             |
| `/patients`                | Patient list                                          | Ordering roles             |
| `/patients/add`            | New patient                                           | Ordering roles             |
| `/patients/[patientId]`    | Patient with case history                             | Ordering roles             |
| `/dentists`                | Dentist list                                          | Ordering roles             |
| `/dentists/add`            | New dentist                                           | Ordering roles             |
| `/dentists/[dentistId]`    | Edit dentist                                          | Ordering roles             |
| `/lab-specification`       | Lab specifications                                    | Ordering roles             |
| `/lab-specification/add`   | New specification                                     | Ordering roles             |
| `/lab-specification/[id]`  | Edit specification                                    | Ordering roles             |
| `/users`                   | Employees                                             | Admins                     |
| `/users/add`               | New employee                                          | Admins                     |
| `/users/[userId]`          | Edit employee                                         | Admins                     |
| `/analytics`               | Analytics (no amounts for service labs)               | Admins                     |
| `/lab/details`             | Own lab details                                       | Admins                     |
| `/billing`                 | Plan, usage, card on file and invoices                | Lab admins                 |
| `/billing/invoice/[no]`    | Subscription invoice                                  | Lab admins, platform admin |
| `/payout-status`           | Payout status of completed orders                     | Service lab admin          |
| `/subscriptions`           | Subscriptions and revenue                             | Platform admin             |
| `/plans`                   | Edit plans                                            | Platform admin             |
| `/audit-log`               | Audit log                                             | Platform admin             |
| `/support`                 | Support inbox                                         | Platform staff             |
| `/lab`                     | Labs                                                  | Platform admin             |
| `/lab/add`                 | New lab                                               | Platform admin             |
| `/lab/[userId]`            | Edit lab                                              | Platform admin             |
| `/price`                   | Services and prices                                   | Platform admin             |
| `/price/add`               | New service                                           | Platform admin             |
| `/price/[productId]`       | Edit service                                          | Platform admin             |
| `/payout`                  | Payout report                                         | Platform admin             |
| `/settings`                | Platform settings                                     | Platform admin             |
| `/me`                      | My profile, notifications, two-step sign-in, sessions | Everyone                   |
| `/me/password`             | Change password                                       | Everyone                   |

"Own orders" means the orders placed by the client lab or assigned to the service lab. Platform staff can open every order.

### 10. Data model

| Record        | What it holds                                                                                             | Belongs to                         |
| ------------- | --------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| User          | Account, role and status. A lab is the account of its admin; employees point to that account              | A lab or the platform              |
| Order         | Services per tooth or arch, detail forms, files, due date, priority, shipping, payment, payout and status | One client lab and one service lab |
| Product       | Service with unit, price, turnaround and detail form                                                      | Platform                           |
| Patient       | Name, date of birth, gender, notes                                                                        | One client lab                     |
| Dentist       | Name, clinic, contact details, licence number                                                             | One client lab                     |
| Specification | Reusable instructions a lab attaches to its orders                                                        | One client lab                     |
| Message       | Chat message with an optional file                                                                        | One order                          |
| Order event   | Entry of the activity log; entries are only added                                                         | One order                          |
| Notification  | Something that happened on an order, read or unread                                                       | One user                           |
| Subscription  | The plan a lab is on and its billing period                                                               | One lab                            |
| Invoice       | Charge for a subscription period                                                                          | One lab                            |
| Settings      | Review period, rush fee percentage, currency                                                              | Platform                           |

Amounts are stored as whole cents, and teeth as FDI (ISO 3950) numbers. The types are in `src/types/`. The planned PostgreSQL schema separates labs from users and is written out in full in [BACKEND.md, section 4](BACKEND.md#4-database).

### 11. Quality checks

Results of the checks run on 27 December 2026:

| Check                                      | Result                                                                                           |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| Type check (TypeScript, strict)            | No errors                                                                                        |
| Lint (ESLint)                              | No findings                                                                                      |
| Tests (Vitest)                             | 690 passed in 29 files, none failed                                                              |
| Browser tests (Playwright, Chromium)       | 27 passed, none failed                                                                           |
| Production build                           | Passed                                                                                           |
| Text contrast (axe), light and dark        | No finding on 42 pages in either theme                                                           |
| Phone width (390 px)                       | None of 41 pages is wider than the screen                                                        |
| Lighthouse on `/home` and `/login`, mobile | 100 for accessibility, best practices and SEO (measured on 25 December 2026, not repeated since) |

The tests cover the business logic and the data rules: prices, due dates, status changes, access per role, plan limits, sign-in and payouts. The browser tests in `e2e/` walk through the main journeys in Chromium against the production build. The CI workflow runs lint, type check, tests and build on every push to `main` and on pull requests; the browser tests are run with `yarn test:e2e` and are not part of the workflow yet.

### 12. Run it

Requires a current Node.js LTS release and Yarn 1.

```powershell
yarn install
Copy-Item .env.example .env.local
yarn dev
```

Open <http://localhost:3000/home>. The demo accounts for every role and the test card are listed in the [README](../README.md#demo-accounts).

---

## Part 3: Status

### 13. Done, simulated, not built

"Simulated" means the screen and its rules work, but only inside one browser. Data is not shared between people or devices.

| Area                       | Status      | Detail                                                                                                   |
| -------------------------- | ----------- | -------------------------------------------------------------------------------------------------------- |
| Screens and workflows      | Done        | All 47 pages, for all six roles                                                                          |
| Business rules             | Done        | Enforced in the data layer and tested; the server has to enforce them again                              |
| Backend specification      | Done        | Architecture, database schema, API, security, payments and integration steps in [BACKEND.md](BACKEND.md) |
| Shared data                | Simulated   | Stored in the browser                                                                                    |
| Sign-in and security       | Simulated   | Session end, lockout and role checks work, but passwords are stored unprotected in the browser           |
| Card payments and refunds  | Simulated   | Nothing is charged or refunded; only test cards may be used                                              |
| Subscription billing       | Simulated   | Card on file, monthly renewal and the grace period after a failed payment run when the app is opened     |
| Plan features              | Simulated   | Analytics, CSV export and the 3D viewer are hidden by plan in the browser only                           |
| File storage               | Simulated   | Up to 50 MB per file, stored in the browser                                                              |
| Email                      | Simulated   | Reset, confirmation and invitation links are shown on screen instead of being sent                       |
| Two-step sign-in, sessions | Simulated   | Real authenticator codes are checked, but the secret is stored in the browser; no recovery codes yet     |
| Malware scan of files      | Simulated   | Every file passes after a short delay, unless its name contains "eicar"                                  |
| Audit log, support inbox   | Simulated   | Records of one browser                                                                                   |
| Error monitoring           | Prepared    | Errors go through one function; a monitoring address has to be configured                                |
| Notifications              | Simulated   | Work between tabs of one browser                                                                         |
| Payout                     | Record only | Marks an order as paid; no money is sent                                                                 |
| Server, database, hosting  | Not built   | Specified                                                                                                |
| Privacy policy and terms   | Draft       | Template texts with a "draft" notice until a lawyer has reviewed them (`src/config/legal.ts`)            |
| Remakes                    | Done        | Free remake by the same lab within the remake period; the rule is a default the owner should confirm     |
| Dark theme                 | Done        | Follows the device or the user's choice; printed pages stay light                                        |
| Phone layout               | Done        | Checked at 390 px; wide tables scroll sideways inside their card. Tablet widths were not checked         |
| Translations               | Not built   | Need a choice of languages                                                                               |
| Paging on the server       | Not built   | Lists are paged in the browser; comes with the backend                                                   |
| Sign-in for dentists       | Not built   | Needs a decision on the roles                                                                            |

**Do not enter real patient data or real card numbers until the backend is live.**

### 14. Roadmap

The steps build on each other. Each feature moves from demo data to the server on its own, so progress can be tested along the way. The technical order is explained in [BACKEND.md, section 16.10](BACKEND.md#1610-suggested-order-of-migration).

1. **Foundation:** server, database, sign-in, sign-up and password reset by email
2. **Organisation:** labs, employees and settings
3. **Master data:** services, patients, dentists and specifications
4. **Files:** secure upload and download, with malware scanning
5. **Orders and payment:** order list, status changes, checkout with Stripe in test mode, refunds and payouts
6. **Communication:** chat, notifications and live updates
7. **Subscriptions:** recurring billing with Stripe
8. **Launch preparation:** remove the demo layer, security and privacy review, backups, monitoring, legal pages

### 15. Decisions needed from the owner

These six questions block the launch, in full or in part. Development can start without the answers, because the specification defines a default for each.

| Question                                                                                      | Blocks                      |
| --------------------------------------------------------------------------------------------- | --------------------------- |
| What does a service lab earn per order, and may it see amounts?                               | Automated payouts           |
| What are the final plan prices, limits and billing rules?                                     | Paid plans                  |
| Must tax be charged on orders and subscriptions, and in which countries?                      | Launch wherever tax applies |
| May service labs receive comments, chat messages and files that could identify a patient?     | Launch with real patients   |
| Which terms, privacy policy and data agreements apply, and must users accept them at sign-up? | Launch                      |
| How long is data kept, and in which country is it stored?                                     | Launch                      |

One more needs an early answer: the payout page adds a "10% tax" line that came from the previous application. Whether it is a tax, a commission or a leftover is not known.

The complete list of 22 questions, with the reason and the default for each, is in [BACKEND.md, section 17](BACKEND.md#17-open-questions-for-the-product-owner).
