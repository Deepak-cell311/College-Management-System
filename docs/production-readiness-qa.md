# College API readiness and dependency security — 30 December 2026

This document records the earlier backend slice. The subsequent [frontend modernization QA](frontend-modernization-qa.md) supersedes the old 77-finding CRA audit and frontend build commands.

## Verified defect and fixes

At candidate `826dff4` the real Node entrypoint returned HTTP 200 "API is running..." while its disposable MongoDB address was unreachable, and `/healthz` was 404. The server listened before its database connection resolved. The production command used a development watcher; an unused cron module and payment dependencies remained. The audit of its installed server runtime graph reported 17 known findings (3 critical, 9 high, 5 moderate).

- The backend now loads configuration before use, validates the port, database URI prefix, signing secret (minimum 32 characters), and exact browser origin allowlist. It connects to MongoDB before listening and exits nonzero on failed startup without printing credentials or raw driver diagnostics. `npm start` uses Node directly. No keep-alive cron.
- Liveness (`/livez`) means the process is running. Readiness (`/healthz` and `/`) pings MongoDB, returns JSON 200 only if ready, otherwise 503 with Retry-After and no-store. API requests fail closed once the connection is unavailable; automatic reconnection is the driver's behavior. An operation already in flight can still have an uncertain outcome; this is not a transaction guarantee or a global retry policy.
- Exact CORS allowlist denies unknown Origin, permits known preflight Authorization/Content-Type and only the listed methods. Calls without Origin are still authenticated as appropriate; CORS is not authorization. JSON/form requests are bounded at 128 KiB; malformed/overlarge requests receive generic 400/413.
- The existing three profile routes authenticate role/identity before multipart parsing, then check posted identity. The parser bounds one accepted image to 5 MiB, two small fields and three parts, plus a parse timeout. No temporary upload files. JPEG/PNG/WebP MIME and initial signature checked, provider image resource type and allowed formats set. The signature test is only a preliminary check, not full decoding or malware scanning. Tests substitute a fake provider and verify the actual Mongo profile record; no real cloud upload. Actual provider availability, image privacy, aggregate rate limits and orphan asset cleanup remain deployment/work items.
- Removed unused direct body-parser, cron, node-cache, nodemon and Razorpay packages and stale server pnpm lock. Updated compatible transitive fixes, then explicitly upgraded Mongoose to 9.14.1 (MongoDB driver 7.10.1) to address the remaining critical SRV-validation advisory GHSA-qmhq-mh7j-xr7c. Express 4.22.3. Updated deprecated return-document option. Backend npm runtime audit after install: **zero known findings at scan time**, not a security certification.
- Frontend audit remains open: **77 findings** (4 critical, 43 high, 19 moderate, 11 low), including legacy CRA build/development tooling and direct runtime dependencies. No claim that the whole project is vulnerability-free. Do not force-upgrade the frontend graph without regression tests.
- Server Dockerfile uses the same pinned Node 24.24 bookworm image as CI, frozen production install, non-root runtime, healthcheck and direct entrypoint. Local Compose no longer passes payment secrets to the browser or backend. Docker/Compose actual build/run was not exercised in this slice.

## Repeatable local setup

Use Node 24.24 and npm 11.21, an **empty disposable MongoDB 7.0.24 database** and a randomly generated JWT secret. Do not reuse any production URI or real personal data.

```bash
cd server
npm ci --ignore-scripts
npm test
export MONGO_URL='mongodb://127.0.0.1:27029/college_local'
export JWT_SECRET="$(openssl rand -hex 40)"
export FRONTEND_ORIGINS='http://localhost:3000,http://127.0.0.1:3000'
export NODE_ENV=development
npm start
# second terminal: curl -i http://127.0.0.1:5000/healthz
```

In a separate terminal, `cd frontend; npm ci --ignore-scripts; REACT_APP_API_URL=http://127.0.0.1:5000 npm start`. Login needs fictional seeded users; use the disposable fixture and browser QA in [member-role-qa.md](member-role-qa.md). The real production configuration must use an exact HTTPS frontend origin and a protected database connection. Cloudinary credentials are optional for non-upload flows; do not expose secrets in frontend configuration.

## Actual verification

Node 24.24.0, npm 11.21.3, checksum-verified MongoDB 7.0.24 archive, Chromium 158. All tests against disposable local processes, never the existing deployed database.

| Check | Result |
| --- | --- |
| Backend unit/model-double tests | 19/19 PASS |
| Genuine Mongo role/HTTP integration with production app | 14/14 PASS |
| Real production child process + disposable database | 1/1 PASS: weak JWT and unreachable DB fail startup without listening; actual DB stop makes readiness/API 503 while liveness 200; restart restores readiness; SIGTERM clean exit |
| Multipart profile routes | Unauthorized 401, other identity 403, spoofed content 400, >5 MiB 413; three valid fictional images persisted with fake provider, no password returned |
| CORS and bounded body | Allowed preflight 204, lookalike origin 403, 140 KiB JSON 413, malformed JSON 400, unknown route 404 |
| Frontend Jest | 7/7 PASS |
| Strict CRA production build | PASS |
| Desktop 1440 and mobile 390 browser workflows | PASS using real production API app mounted in local fixture; login, role-scoped attendance save/readback, AI study support, demo-fee persistence and uncertain response recovery, admin guard, no tested overflow |
| Backend npm runtime audit | 0 known findings |
| Frontend npm dependency audit | 77 known findings, unresolved |
| Docker/hosted deployment | Not run in this local slice |

Total **41 automated tests**, plus strict build and two browser scenarios. CI runs the two backend integration files using the pinned official Mongo archive and rechecks the backend audit. See [workflow](../.github/workflows/verify-role-boundaries.yml).

Before release: verify live connection/backup recovery, actual Render root/start command/Node version/health path and exact allowed production origin, provision isolated staging backend/database with fictional users, confirm HTTPS frontend/API full journey, validate provider settings only with authorized synthetic test assets, test rollback and coordinate the frontend/backend rollout. Do not merge solely because the preview builds or because local tests pass. No real payments; fee simulations are not official receipts.
