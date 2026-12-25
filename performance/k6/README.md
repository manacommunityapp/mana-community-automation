# Mana Community Hub — k6 Load Testing Scripts

All scripts enforce a **safe-target guard** (`localhost`, `127.0.0.1`, `dev.*`, `staging.*` only) so production endpoints cannot be hit accidentally.

## Prerequisites
Install [k6](https://grafana.com/docs/k6/latest/set-up/install-k6/).

## Scripts
- **`smoke.js`** — Health, RSA public-key, and unauthenticated 401 contract baseline (`p50 < 250ms`, `p95 < 600ms`, `p99 < 1200ms`).
- **`api-throughput.js`** — Ramping API batch throughput profile against notices, events, health, and auth endpoints.
- **`sports-live-scoring.js`** — Concurrent live-score viewer simulation (`K6_PEAK_VUS` configurable up to 10,000 in an isolated staging cluster).
- **`concurrent-bookings.js`** — Simultaneous same-slot booking race probe (verifies zero 5xx errors and conflict handling).

## Usage
```bash
k6 run -e K6_BASE_URL=http://127.0.0.1:8092 performance/k6/smoke.js
k6 run -e K6_BASE_URL=https://staging.example.com -e K6_BEARER_TOKEN=$TOKEN -e K6_TARGET_VUS=50 performance/k6/api-throughput.js
k6 run -e K6_BASE_URL=https://staging.example.com -e K6_BEARER_TOKEN=$TOKEN -e K6_PEAK_VUS=500 performance/k6/sports-live-scoring.js
k6 run -e K6_BASE_URL=https://staging.example.com -e K6_BEARER_TOKEN=$TOKEN -e K6_RESOURCE_ID=5 performance/k6/concurrent-bookings.js
```

> Do not claim 10,000-user capacity until `sports-live-scoring.js` / `api-throughput.js` have been executed on a representative isolated staging environment with DB/Redis/CPU/JVM monitoring.
