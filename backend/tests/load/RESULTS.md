# Load & Proof Results

Recorded evidence, with how to reproduce each result.

## 1. Inventory race (service layer) — PASS

- **Test:** `TestPlaceOrder_ConcurrentBuyersCannotOversell`
  (`internal/core/order_placement_integration_test.go`)
- **Method:** 20 buyers place an order for 1 unit at the same time through
  the real `OrderService` path (pricing, credit reservation, conditional
  stock UPDATE) against PostgreSQL 15 started by testcontainers.
- **Invariant:** exactly 5 orders succeed, 15 get `ErrInsufficientStock`,
  stock ends at 0, and the losers hold no reserved credit (their
  transactions rolled back).
- **Reproduce** (needs Docker):
  ```bash
  go test ./internal/core/ -run TestPlaceOrder_ConcurrentBuyersCannotOversell -race -count=5 -v
  ```

## 2. HTTP spike (k6) — PASS (local stack, not a capacity claim)

- **Script:** `checkout-spike.js` in this directory.
- **Profile:** setup registers 100 buyers; ramp to 20 VUs (1m), spike to
  100 VUs (2m), ramp down (1m). Each iteration: list products, product
  detail, add to cart, read cart (cart cleared every 5th iteration),
  then 2–4 s think time. Every VU has its own account and its own client
  IP (X-Forwarded-For from a trusted peer, as behind Caddy).
- **Pass criteria:** error rate < 1%, p95 latency < 800 ms.
- **Recorded:** 2026-10-01 on a developer laptop (14 cores, 62 GB),
  one API container + PostgreSQL 15 + Redis 7 in Docker, k6 in Docker
  with host networking, seed data loaded.

| Metric | Result |
|---|---|
| Requests | 15,297 (≈59 req/s with think time) |
| Failed requests | 0.00% |
| Checks passed | 100% (15,297 / 15,297) |
| Latency p50 / p95 / p99 / max | 0.86 ms / 6.5 ms / 15.1 ms / 195 ms |
| Peak VUs | 100 |

- **What the first run found:** product detail returned 500 on 100% of
  requests (NULL `original_price` scanned into a float64). Fixed and
  covered by `TestGetProduct_MinimalProductLoads`; the numbers above are
  from the run after the fix.
- **Rate limits under the same setup:** one client IP gets 100 requests
  per minute then 429; the 21st login attempt in 15 minutes gets 429.
- **Not measured:** order placement throughput (covered by the race
  tests in `internal/core`), multi-instance behaviour, real network
  latency. Run against staging before quoting capacity.
- **Reproduce:**
  ```bash
  docker run --rm -i --network host grafana/k6 run \
    -e BASE_URL=http://127.0.0.1:8080 - < backend/tests/load/checkout-spike.js
  ```

## 3. Fresh-install migration drill — PASS

- **Method:** empty PostgreSQL 15 → `psql -f database/schema.sql` →
  `go run ./cmd/migrate up` → `go run ./cmd/migrate version`.
- **Recorded:** 2026-09-30 — `Version: 39, Dirty: false`; re-run
  2026-10-01 with migrations 040–044 — `Version: 44, Dirty: false`.
- `migrate up` alone on an empty database fails at 001: the migrations
  assume `schema.sql` is loaded first (the README's setup steps do this).
- This drill caught and fixed four real breakages (003 duplicate FKs,
  009/035 duplicate indexes, 012 dropping a PK backing index, 021 ALTERing
  a view). The CI `migrate-dry-run` job repeats it on every push.

## 4. Backup/restore drill — PASS

- **Method:** migrated DB → canary row → `scripts/backup-db.sh` → drop +
  recreate database → `scripts/restore-db.sh` into a scratch DB.
- **Recorded:** 2026-09-30 — canary row present in restored copy
  (`users: 1`), scratch DB dropped on exit.
- Note: use the scripts' `DB_CONTAINER` mode in compose deployments so
  client/server major versions match (a v17 `pg_dump` against a v15
  server fails on `transaction_timeout`).
