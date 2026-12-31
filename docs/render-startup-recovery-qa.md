# Render startup recovery — 1 January 2027

## Observed hosted incident

The owner reported a server error when signing in to the production Vercel frontend after locally replacing the password field of two test records. The new frontend is READY, but the configured Render API returned `API is running...` (HTTP 200) at its root and HTTP 404 at `/healthz`. This is the pre-upgrade response, not database readiness.

Owner-supplied Render application logs show that the old `nodemon index.js` deployment started on port 5000 and connected to MongoDB. The subsequent `node index.js` deployment exited status 1 with only `College API startup failed; check database connection and required configuration`, followed by the old deployment returning. Later port scanning timed out. The exact new-deployment failure reason is **not established** by these logs; possible causes include configuration and slow database discovery. Do not disable startup checks or expose raw driver diagnostics.

## Verified corrective changes

- Configuration failures identify only the rejected setting (PORT, MONGO_URL, JWT_SECRET or FRONTEND_ORIGINS) and its expected format. No environment value, secret, URI, raw driver message or stack trace is logged.
- Startup separates application initialization, invalid database URI, authentication rejection when surfaced by the driver, and generic database connection failure. A connection failure remains an actionable but not definitive diagnosis.
- Startup uses at most three bounded 5-second Mongo discovery attempts (200 ms between attempts), keeping the original runtime selection/connect limits of 5/3 seconds. The API still does not listen before MongoDB has connected. Database outage/readiness and SIGTERM handling remain unchanged.
- Reproduced a genuine cold-dependency failure on the prior exact source `0d57a2cedbf333e95b981fb806891d2606fc8dee` against a fresh disposable loopback DB: delaying database startup for 7 seconds caused the old API to exit status 1. The corrective test waits without listening and verifies Mongo-backed readiness after the same controlled delay. This does not prove the production failure has the same cause.

## Render configuration checklist

Keep the existing database URI private and do not replace it with the example QA URI. Verify the service uses the intended GitHub repository and main branch, root directory `server`, frozen dependency install (`npm ci`), start command `npm start`, Node 24, and Render's assigned port. `HOST` if explicitly configured must bind to `0.0.0.0`; no loopback-only production binding. `MONGO_URL` must be the intended MongoDB URI; JWT_SECRET must be at least 32 characters; set `FRONTEND_ORIGINS` to the exact production HTTPS origin (no trailing slash). New token format requires re-login. Do not print environment values, old passwords, or customer details. Confirm recovery point/backup, compatible schema and isolated synthetic staging before rollout. After a verified deployment, `/livez` must return JSON `{"status":"alive"}` and `/healthz` must return JSON `{"status":"ready"}`; HTTP 200 text alone is insufficient. Only then verify authorized test account sign-in.

No live Render settings, Mongo records or production write were changed in this corrective slice.

## Actual local verification

Node 24/npm 11, official MongoDB 7.0.24 archive SHA-256 checked. 23 backend unit/controller tests, 17 real disposable MongoDB HTTP tests, two production entrypoint integration tests (unreachable DB and invalid configuration fail closed; readiness/outage/recovery/shutdown; cold delayed DB remains unbound then becomes ready) passed; the prior cold test failed as expected. Invalid example origin/URI values were absent from startup logs. Backend npm audit reports zero known findings at scan time. No production endpoint mutation.

Frontend unchanged; 11 Vitest tests, strict ESLint, actual Vite build and full npm audit (zero known findings) passed. Total **53 automated tests** across all four test groups. Vite reports the pre-existing chart chunk size warning; it is not hidden.

### CI follow-up

Draft CI 53036907061 demonstrated that increasing the driver selection timeout globally could cause the existing outage test to time out. The correction limits the extended grace to startup attempts only while restoring the established short runtime selection/connect limits. Actual hosted root cause still awaits configuration/deployment verification.

Local recheck after retry-only correction: 23 unit +17 real Mongo HTTP +2 real startup tests passed; startup tests completed in 36.18 seconds, including 7.996-second cold dependency recovery. Frontend unchanged and earlier same-tree 11 tests/build/lint/audit passed.
