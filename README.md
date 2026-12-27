# DentalLab

Order management for dental labs. Client labs send digital prescriptions with files and 3D scans,
pay by card, and follow each order; service labs produce and deliver the work; platform staff manage
labs, the service catalogue, payouts and settings.

This repository is the web frontend. It runs end to end on demo data stored in the browser, so no
server is needed to try it. The backend it is designed for is specified in
[docs/BACKEND.md](docs/BACKEND.md).

New here? [docs/PROJECT_BRIEF.md](docs/PROJECT_BRIEF.md) explains the product, its status and the open
decisions.

## Stack

- Next.js 16 (App Router, Cache Components), React 19, TypeScript in strict mode
- Tailwind CSS 4 and shadcn/ui (base-nova style on Base UI)
- TanStack Query 5 for data, Zustand for the order wizard, react-hook-form with zod for forms
- Recharts for analytics, three.js for the 3D scan viewer
- Vitest for tests, ESLint and Prettier for code style

## Getting started

Requires a current Node.js LTS release and Yarn 1.

```powershell
yarn install
Copy-Item .env.example .env.local
yarn dev
```

Open <http://localhost:3000>. The landing page is at `/home` and the sign-in page at `/login`.

## Commands

| Command             | What it does                      |
| ------------------- | --------------------------------- |
| `yarn dev`          | Start the development server      |
| `yarn build`        | Build for production              |
| `yarn start`        | Serve the production build        |
| `yarn lint`         | Run ESLint                        |
| `yarn typecheck`    | Run the TypeScript compiler       |
| `yarn test`         | Run the test suite once           |
| `yarn test:watch`   | Run tests in watch mode           |
| `yarn test:e2e`     | Run the browser tests (see below) |
| `yarn format`       | Format all files with Prettier    |
| `yarn format:check` | Check formatting without writing  |

CI (`.github/workflows/ci.yml`) runs lint, typecheck, tests and the build on pushes to `main` and on
pull requests.

## Demo accounts

The password for every account is `123456`. The sign-in page lists the accounts and has a
"Reset demo data" button that restores the original data.

| Email                            | Role                                   |
| -------------------------------- | -------------------------------------- |
| `admin@dentallab.com`            | Platform admin                         |
| `employee@dentallab.com`         | Platform employee                      |
| `client@dentallab.com`           | Client lab admin                       |
| `client.employee@dentallab.com`  | Client lab employee                    |
| `bright@dentallab.com`           | Second client lab admin                |
| `service@dentallab.com`          | Service lab admin                      |
| `service.employee@dentallab.com` | Service lab employee                   |
| `crownmasters@dentallab.com`     | Second service lab admin               |
| `newlab@dentallab.com`           | Lab that has not completed its details |
| `inactive@dentallab.com`         | Deactivated account                    |

Demo payments accept the test card `4242 4242 4242 4242` with any future expiry date and any
security code. No email is sent: the password reset link is shown in a "Demo inbox" panel.

## Project layout

```text
src/
  app/            Routes. Pages are thin: a role guard around a feature component.
  components/
    ui/           shadcn/ui components (generated, not formatted by Prettier)
    shared/       Building blocks used by several features (tables, states, scan viewer)
    layout/       App shell, sidebar, navigation items
    order-forms/  Prescription, service and tooth detail fields shared by the wizard and order editing
  config/         Site details, environment variables, subscription plans
  features/       One folder per feature (see below)
  hooks/          Shared hooks
  lib/            Formatting, roles, session, CSV, teeth numbering, validation
    mock/         Browser-stored demo database, seed data, file store
  test/           Test setup and helpers
  types/          Data model shared by the whole app
```

A feature folder holds:

- `api.ts` — async functions that validate input with zod, check the caller's role and throw
  `ApiError`. This is the only place that reads or writes data.
- `queries.ts` — TanStack Query hooks around `api.ts`.
- `schemas.ts` — zod schemas for forms and API input.
- pure logic files with their tests beside them (for example `orders/pricing.ts`).
- `components/` — components private to the feature.

## Demo data layer

All data lives in the browser:

- Records are stored in `localStorage` under `dental-lab:db:v3` and seeded on first load.
- Uploaded files are stored in IndexedDB (`dental-lab:files`).
- The session is stored in `localStorage` and ends after 12 hours.

Business rules that a server must enforce are already enforced in `api.ts`, not in components:
role and tenant scoping, the order status state machine, plan limits, login lockout, and automatic
completion of delivered orders. Money is stored in integer cents, and teeth are stored in FDI
(ISO 3950) notation and converted for display only.

## Connecting a backend

Each exported function in `src/features/*/api.ts` maps to one endpoint in
[docs/BACKEND.md](docs/BACKEND.md). To switch a feature to the real API, replace the body of its
`api.ts` functions with `fetch` calls to `NEXT_PUBLIC_API_URL` and keep the function signatures;
queries, forms and components do not change. Plan prices and limits in `src/config/plans.ts` are
placeholders to be replaced with the real offer.

## Browser tests

`e2e/` holds Playwright tests of the main journeys: sign-up with email confirmation, invitations,
two-step sign-in, billing and plan gating, changing, cancelling, reassigning and remaking an order,
and the public pages. They run against the production build, each test in a fresh browser profile:

```bash
yarn build
yarn test:e2e
```

The first run on a new machine needs the browser once: `yarn playwright install chromium`.

## Before launch

- **Legal texts.** `/terms` and `/privacy` show a template from `src/config/legal.ts` under a
  "draft" notice. Have a lawyer adapt the text, fill in the company details and set
  `reviewed: true`.
- **Error monitoring.** Errors are reported through `src/lib/report-error.ts`. Set
  `NEXT_PUBLIC_ERROR_REPORT_URL` to have them posted to a monitoring service or to the backend.
- **Site details.** Support email and social links in `src/config/site.ts` are empty and are left
  out of the pages until they are filled in.
- **Plan gating.** Analytics, CSV export and the 3D viewer are hidden by plan in the UI only. The
  backend has to enforce the same capabilities (docs/BACKEND.md, section 18).

## Themes

The app has a light and a dark theme. By default it follows the device; the menu in the top bar
(and on the sign-in pages and in the footer of the public pages) switches between System, Light
and Dark, and the choice is kept in `localStorage` under `dental-lab:theme`. A script in `<head>`
(`src/lib/theme.ts`) sets `data-theme` on `<html>` before the first paint, so pages never flash
in the wrong theme. Printed pages are always light.

All colours are tokens in `src/app/globals.css`; the dark theme only gives them other values.
When adding UI, use the tokens (`bg-surface`, `text-ink`, `text-brand-fg`, `border-rule`, ...)
instead of `bg-white`, `text-black` or hex values, and both themes work without further changes.

## Design

One brand covers the landing page, the sign-in pages and the app: porcelain-white surfaces, a
deep petrol-teal brand colour (`brand`, `brand-solid`, `sidebar`) and one warm amber accent
(`wax`) that marks the current place: the active menu item, section labels, the main action on
dark bands. Headings use Bricolage Grotesque (`font-heading`), text IBM Plex Sans, and
identifiers such as order and tooth numbers IBM Plex Mono (`font-mono`), like a printed lab
work ticket. Status colours are dark enough for white text. The sample work ticket on the
landing and sign-in pages (`ticket-mock.tsx`) is drawn in markup and shows made-up data.

The dashboard opens with what to do next: a greeting with the number of orders that need
attention, four figures that filter the list when pressed, a "Needs your attention" list
(overdue, waiting for acceptance or to be started, rush, due soon; rules in
`src/features/orders/attention.ts`), the split of orders by status and the open orders due on
each of the next seven days. The top bar opens an order by its number from any page, and an
order page shows a progress track with the next step in words.

The other pages follow the same idea. The new-order form keeps a summary beside the fields with
what is missing, the price and the earliest due date. List pages show counts, avatars and rows
that open the record. A record page (`record-page.tsx`) starts with the record's name and key
facts, then the edit form in a card. Analytics has a 3, 6 or 12 month switch and compares the
current month with the one before; its bars use one colour (`chart-series`) chosen to read on
both themes. Billing leads with the current plan and the next charge.

Below 640 px the sidebar is a menu opened from the top bar (`useIsPhone` in
`src/components/layout/use-is-compact.ts`); between 640 and 1024 px it is an icon rail.

## Not included yet

Translations. Lists are filtered, sorted and paged in the browser; paging on the
server comes with the backend.
