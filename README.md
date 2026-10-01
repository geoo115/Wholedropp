# Wholedropp

UK B2B wholesale marketplace: independent retailers order from several
specialty suppliers in one place, with split carts (one order per
supplier), a built-in buy-now-pay-later credit line, UK VAT, Stripe card
payments and driver delivery confirmed by a one-time code.

Go API (Chi, PostgreSQL, Redis) + Next.js frontend, in one repo.

![Go](https://img.shields.io/badge/go-1.27-blue)
![Next.js](https://img.shields.io/badge/next.js-15-black)
![PostgreSQL](https://img.shields.io/badge/postgres-15-blue)

## Engineering decisions and trade-offs

The interesting part of this codebase is where money and stock move under
concurrency. Each point below names the code and the test that proves it.

**Money is integer pence.** Totals, VAT and commission are computed in
`int64` pence with half-up rounding (`core.MulRatePence`) and converted to
pounds only at the edges; the schema uses `NUMERIC`. *Trade-off:* the Go
structs still carry `float64` pounds for the existing API contract; a
`Money` type would remove the conversions.

**Stock can't be oversold.** Deduction is one conditional statement inside
the order transaction:
`UPDATE products SET stock_qty = stock_qty - $1 WHERE id = $2 AND stock_qty >= $1`,
then `RowsAffected` (`core.deductStockTx`). No lock is held across round
trips, and under READ COMMITTED the losing transaction re-checks the
predicate after the winner commits. I chose it over `SELECT ... FOR UPDATE`
(two round trips holding a row lock) and over optimistic versioning
(needs a retry loop) because a decrement only needs "is there enough".
*Proof:* `TestPlaceOrder_ConcurrentBuyersCannotOversell`: 20 buyers race
for 5 units through the real service, exactly 5 win and the losers hold no
credit.

**Every money movement is applied exactly once.** Three patterns, chosen
per case:
- *Conditional UPDATE* when the check is on a single row: payout requests
  (`balance >= $1`), BNPL credit reservation, loyalty redemption,
  invoice settlement (`status IN ('pending', ...)`).
- *`SELECT ... FOR UPDATE` plus a status-guarded UPDATE* when several
  facts must be read before deciding: delivery confirmation (credits the
  vendor once), order cancellation (stock, credit and invoice returned
  once), card payment confirmation, group-buy capacity.
- *Constraints* when the database can enforce it: one open refund per
  order (partial unique index), offline-sync idempotency (`UNIQUE
  client_order_id`, and a unique violation returns the existing order),
  order and refund numbers from sequences.

Each has a concurrency test on real Postgres (10 parallel delivery
confirmations, 5 parallel payout requests, 6 parallel redemptions, ...).

**Card payments follow Stripe's real lifecycle**
(`core/order_payment.go`, `handlers/stripe_webhook.go`):
- The cart is kept until the webhook confirms capture, so an abandoned
  payment doesn't lose it.
- `payment_intent.payment_failed` is *not* terminal: Checkout lets the
  buyer retry, so stock stays reserved. `checkout.session.expired` is
  terminal and releases it.
- Webhooks are delivered at least once. Applied event IDs are stored in
  `stripe_events`, and an event is recorded only after it was applied, so
  failures are retried, not dropped.
- Repeated "Pay" clicks reuse the open Checkout Session (created under a
  row lock), so one order can't be charged twice.
- Sessions expire after 30 minutes and a job releases unpaid card orders
  after 2 hours.

**Refunds are a state machine.** `pending → processing → completed |
approved | rejected`, every transition a conditional UPDATE. Only the
request that moves a refund to `processing` moves money. Stripe is
called outside any database transaction (no row locks held across a
network call) with idempotency key `refund-<id>`, so a retry after a
timeout can't refund twice.

**Auth.** Access and refresh tokens live only in HttpOnly cookies.
Refresh-token rotation is one conditional UPDATE. A token replayed more
than 10 s after rotation is treated as theft and revokes every session
(a replay inside 10 s is treated as two tabs racing). Password change
and suspension take effect immediately (`token_version` plus a session
cache that admin changes invalidate). Public signup can only create
buyers and sellers. Phone-OTP login is off by default; when enabled,
codes are hashed, capped at 5 guesses, and throttled per phone.

**Edge.** `middleware.RealIP` honours `X-Forwarded-For` only from
trusted proxies (Caddy on the Docker network), so rate limits can't be
dodged with a spoofed header. Login and signup are limited to 20 per 15
minutes per IP, and everything else to 100 per minute. State-changing
requests need a same-site `Origin`/`Referer` (CSRF). The API refuses to
start with a wildcard CORS origin in production or with a duplicate
route (`cmd/api/strict_router.go`).

**Background work.**
- Side effects (emails, Xero sync, loyalty points, voice transcription)
  run on a bounded worker pool (`platform/background`) that never blocks
  a request, recovers panics and is drained on shutdown. *Trade-off:*
  delivery is at most once; an outbox table would be the next step for
  side effects that must not be lost.
- Scheduled jobs take a Postgres advisory lock and record
  `job_runs.last_run_at`, so with several replicas a job runs once per
  period, and a deploy doesn't re-send the daily reminders.

## Architecture

```
Browser / Capacitor app
        │
        ▼
     Caddy (:80/:443, the only public entry point)
     ┌──────┴──────┐
     ▼             ▼
 Next.js 15    Go API (Chi)            cmd/api: wiring, router, shutdown
 (:3000)        │                      internal/handlers: HTTP only
                │                      internal/core: business logic + SQL
                ├── PostgreSQL 15      internal/payments: Stripe client
                ├── Redis 7 (session + product cache)
                ├── Stripe (Checkout + webhooks)
                ├── WebSocket hub (live order/chat events)
                ├── background worker pool + scheduled jobs
```

## Tech stack

| Layer | Technology |
|---|---|
| Backend | Go 1.27 (module minimum 1.26), Chi, `database/sql` on the pgx driver, slog |
| Data | PostgreSQL 15, Redis 7, golang-migrate |
| Payments | Stripe Checkout + webhooks, Hokodo (B2B credit checks, sandbox) |
| Frontend | Next.js 15, React 19, TypeScript, Tailwind CSS |
| Testing | `go test -race`, testcontainers-go (real Postgres), httptest, k6 |
| Infra | Docker Compose, Caddy, GitHub Actions (lint, tests, govulncheck, gitleaks, migration drill) |

## Getting started

Prerequisites: Docker, Go 1.26+, Node.js 20+, and a current `psql`
(15.14+, 16.10+ or 17.6+: the schema dump uses `\restrict`).

```bash
git clone https://github.com/geoo115/Wholedropp.git && cd Wholedropp

# 1. Configure: set POSTGRES_PASSWORD and a 32+ character JWT_SECRET
cp .env.example .env

# 2. Start Postgres, Redis, the API (127.0.0.1:8080), the storefront and Caddy (:80)
docker compose up -d --build

# 3. Create the schema, apply migrations, load demo data
#    (migrations assume schema.sql is loaded first)
set -a; . ./.env; set +a
export DATABASE_URL="postgres://postgres:$POSTGRES_PASSWORD@127.0.0.1:5435/buyinggroup?sslmode=disable"
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f backend/database/schema.sql
cd backend
go run ./cmd/migrate up
SEED_FILE=database/seed_data.sql go run ./cmd/seed
```

Open http://localhost. Demo accounts from the seed data (local only):

| Role | Email | Password |
|---|---|---|
| Admin | `admin@wholedropp.com` | `Admin@123` |
| Seller | `james@freshfarm.co.uk` | `Vendor@123` |

New buyers register from the storefront. Drivers are created by an admin.

**Optional local AI (voice ordering):** `docker compose --profile
local-ai up -d` starts Ollama; set `OPENAI_BASE_URL=http://ollama:11434/v1`
and `OPENAI_MODEL=llama3.1`, or `VOICE_MOCK=true` for a canned result.
Speech-to-text needs a whisper.cpp binary (`WHISPER_BINARY_PATH`).

## Testing

```bash
cd backend
go test -short -race ./...   # unit tests only, no Docker
go test -race ./...          # + integration tests (starts PostgreSQL 15 in Docker)
golangci-lint run            # config in backend/.golangci.yml
```

- **Integration tests** (`internal/testutil/pgtest`) start one Postgres
  container per test binary, load `schema.sql` and every migration into a
  template database, and give each test its own clone. They exercise the
  real services: concurrency races, Stripe event replays, refund retries,
  OTP brute force, IDOR checks, scheduler locking.
- **Unit tests** cover handlers through small consumer-side interfaces
  (`httptest` + fakes), middleware (CSRF, trusted-proxy IP, file
  serving), the webhook processor, the worker pool and the router
  (duplicate routes).
- **Coverage** with integration tests: about 18% of `internal/` overall,
  50–71% of the files where money moves (order placement and payment,
  refunds, credit, cart). Handlers outside the order path and the
  admin/vendor dashboards are still thin.
- **Load:** `backend/tests/load/checkout-spike.js` (k6) at 100 concurrent
  buyers on a laptop: 0% errors, p95 6.5 ms. Details and caveats in
  [`backend/tests/load/RESULTS.md`](backend/tests/load/RESULTS.md).

CI (`.github/workflows/deploy.yml`) runs lint, unit and integration tests,
a fresh-install migration drill, `govulncheck`, `gitleaks` and the
frontend lint and build before publishing images to GHCR. Deploying over
SSH is a manual step (`workflow_dispatch`).

## API overview

All endpoints are under `/api/v1`. Auth is by HttpOnly cookie, or a
bearer token for non-browser clients.

| Area | Examples |
|---|---|
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh` |
| Catalog | `GET /products`, `GET /products/{id}`, `GET /vendors` |
| Cart / orders | `GET /cart`, `POST /orders`, `POST /orders/sync` (offline), `POST /orders/{id}/checkout`, `POST /orders/{id}/verify-delivery` |
| Credit | `GET /credit`, `GET /credit/invoices` |
| Seller | `PATCH /seller/orders/{id}/status`, `POST /seller/payouts/request`, `POST /seller/refunds/{id}/approve` |
| Driver | `POST /driver/jobs/accept`, `POST /driver/deliveries/{id}/complete` |
| Admin | `PUT /admin/users/{id}/credit-limit`, `POST /admin/credit/invoices/{id}/mark-paid`, `POST /admin/disputes/{id}/resolve` |

Stripe webhooks: `POST /webhook/stripe` (signature-verified, exempt from
the CSRF check).

## Known limitations

Deliberately listed rather than hidden:

- About 290 database calls outside the money path (admin dashboards,
  vendor product management, reviews) don't take a `context` yet.
- `UpdateProduct` writes the submitted `stock_qty` back, so an edit can
  overwrite a concurrent order's deduction (a lost update). It should
  send a delta or use optimistic versioning.
- Vendor commission summaries join commissions to invoices and can
  double-count. The CSV product import ignores unparsable prices.
- BNPL invoices are settled by an admin after a bank transfer. There is
  no online invoice payment, and loyalty "credit" rewards deduct points
  but don't yet apply the credit.
- Voice ordering turns speech into an item list; it doesn't match items
  to catalogue products.
- The admin audit-log page is a placeholder (no audit table yet).
- WebSocket typing/read events aren't scoped to conversation partners,
  and sockets aren't closed on logout.
- `vendors.balance` has no `CHECK (balance >= 0)`. The payout path
  enforces it, but the database doesn't.
- Phone-OTP login has no SMS provider; it is disabled by default.
- Frontend: ~350 lint warnings (explicit `any`, unescaped quotes in JSX)
  are tracked as warnings, not yet fixed.
- `frontend/package.json` uses npm `overrides` to pin patched `postcss`
  (next@15 bundles an old copy) and `serialize-javascript` (service-worker
  build tooling). Upgrading to Next 16 would remove the first one.

## Project structure

```
backend/
  cmd/api/          wiring, router (strict: no duplicate routes), graceful shutdown
  cmd/migrate/      golang-migrate CLI
  cmd/seed/         demo data loader
  database/         schema.sql, versioned migrations, seed data
  internal/core/    business logic and SQL (orders, payments, refunds, credit, auth, ...)
  internal/handlers/  HTTP layer
  internal/payments/  Stripe client and webhook verification
  internal/jobs/      scheduled jobs (advisory-locked)
  internal/platform/  database pool, Redis, background worker pool
  internal/middleware/  CSRF, trusted-proxy IP, logging, body limits
  internal/testutil/pgtest/  real-Postgres test harness
  tests/load/       k6 script and recorded results
frontend/src/
  app/              Next.js routes (checkout, seller, driver, admin, ...)
  context/, lib/, components/
```
