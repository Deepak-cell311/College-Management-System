# Frontend modernization and security — 31 December 2026

Candidate based on 99977d39df07538b565a8f7423282d2504d6d3b3, PR #2. No production data or live writes. This is a verification of a candidate, not a declaration of production readiness.

## Changes and reason

| Evidence / issue | Change |
| --- | --- |
| Baseline full frontend npm audit: 77 known findings (4 critical, 43 high, 19 moderate, 11 low); direct axios, postcss, react-router-dom, react-scripts | Removed CRA/react-scripts (obsolete development/webpack graph), switched to Vite 8.4.6 / React plugin 6.4.0 and Vitest 5.1.2. Axios 1.23.0, React Router 7.18.8, PostCSS 8.5.35 and compatible transitive fixes, stable npm lock. Removed unused frontend packages including JWT/dotenv, old testing dependencies and scaffolding. No forced audit upgrade. |
| New graph initially 8 findings | Compatible frozen-lock audit fix reduced this to zero. Final npm full audit 0 known; server runtime npm audit separately 0 known. Results are date-stamped and not a guarantee against other vulnerabilities. |
| Tracked obsolete payment configuration in frontend .env | Removed file from candidate, added ignore rules and a safe public API-only example. Previous repository history and deployed artifacts are not rewritten. Owner should rotate/revoke any genuine historical payment credentials; no actual charge or secret value was used or reproduced. |
| Public registration placeholder logged form data including passwords but did not enroll accounts | Replaced it with truthful administrator-managed enrollment directions and real role login links. No credential collection, submission, fake success or backend enrollment from this page. Actual admin enrollment remains protected. |
| Old animated welcome depended on unsigned remote Matter.js script and browser global | Use bundled dependency and stop runner/render, clear source listeners and engine when leaving page. No third-party CDN script. Generic request errors no longer log response objects/tokens. Removed three unreferenced defective components rather than hide undefined variables. |
| CRA build/transpilation behavior not portable | JSX entry files use .jsx, explicit lint rule checks, strict no-warnings ESLint, Vite static build directory retained as build/. Explicit frontend Vercel SPA deep-link rewrites and build/output settings. Existing API-origin and signed-member authorization remain. |
| Browser-facing configuration might expose unrelated variables | Vite config loads only the public API URL, accepts exact HTTPS or loopback HTTP origin with no credentials/path/query/hash, legacy REACT_APP_API_URL compatibility, no generic env exposure. Test builds use explicit local API. |
| Local Dockerfile used unpinned install and broadly exposed ports | Node 24.24.0 pinned image, npm ci, nonroot local dev runtime and loopback Compose host bindings. Docker execution not verified; do not expose the dev server publicly. |

## Actual checks

Node 24.24.0 / npm 11.21.3; official MongoDB 7.0.24 archive checksum 5ca152e055704619fdc6dc693b003b416570bead3a990df09870e3ce00b3b981 verified; actual Chromium 158.

- Full frozen frontend install and audit: 77 → 8 after migration → 0 after compatible lock fixes. Frozen server runtime audit rechecked: 0. Official checksum-verified Gitleaks 8.30.1 redacted scan of exact tracked candidate source found 0 secrets; not a historical-data guarantee.
- 10 frontend Vitest tests (four files): seven existing real Axios adapter and direct-navigation authorization tests preserved, two public config guard tests, plus public registration does not collect credentials and reaches actual role login routes. Initial stricter lint found three unreferenced broken source files; removed after import/reference check. Final ESLint with zero warnings passed.
- Actual Vite production build succeeded, using loopback public API. Synthetic environment canaries for VITE_ unrelated data and historical payment variable names were absent from every JS/CSS/HTML build artifact, explicit loopback origin present, old CDN script absent. Lazy-loaded chart bundle remains about 532 KiB uncompressed; Vite's size advisory is not suppressed and performance optimization remains possible.
- Backend test suite 19/19, real production-app Mongo/HTTP integration 14/14 (includes authenticated image upload using fake provider), production child-process readiness/DB outage/recovery/SIGTERM 1/1. 44 automated tests total (19+14+1+10).
- Real production-build browser on 1440×900: bundled welcome animation renders with CDN blocked, registration page has no password field, actual teacher sign-in/assigned roster/attendance save, own student attendance readback and AI study support, simulated semester fee persistence and lost-success-response GET-only recovery, logout and admin enrollment guard. 390×844: student sign-in, AI navigation, isolated simulated fee, reload and no horizontal overflow. All outside network requests blocked; fixture contained only synthetic records.
- The build preserves existing application auth/session boundary and current API endpoints. The registration placeholder never collected real payment or student information in this check. No real emails, cards, charges, provider calls or existing database access.

## Repeat locally, with disposable database only

From the candidate checkout, start a fresh local MongoDB process on port 27029. The real fixture requires a new database name matching college_qa_ plus hex suffix; it refuses any non-loopback URI or populated fixture database. Use Node 24.24.0 and npm.

```bash
cd frontend
npm ci --ignore-scripts
npm test
VITE_API_URL=http://127.0.0.1:5000 npm run build
npm audit --audit-level=moderate
cd ../server
npm ci --ignore-scripts
npm test
COLLEGE_DISPOSABLE_TEST=yes COLLEGE_QA_MONGO="mongodb://127.0.0.1:27029/college_qa_$(openssl rand -hex 8)" node test/member-real-mongo.integration.js
COLLEGE_DISPOSABLE_TEST=yes COLLEGE_QA_MONGOD=/path/to/mongod node --test test/production-startup.integration.js
COLLEGE_DISPOSABLE_TEST=yes COLLEGE_QA_MONGO="mongodb://127.0.0.1:27029/college_qa_$(openssl rand -hex 8)" node test/browser-fixture.js
```

Wait for QA_READY, open http://127.0.0.1:5000 (fixture uses real API and compiled frontend in one process), or from a second terminal in repository root run:

```bash
COLLEGE_DISPOSABLE_TEST=yes QA_CHROMIUM_PATH=/path/to/chromium python scripts/qa-member-browser.py
```

Stop both local services after finishing. Do not copy the synthetic database into a real deployment. See the fixture for deliberately fictional login values; there is no production admin bootstrap or public signup from this demo. Prior CRA reports document their own historical builds; use the commands above for the current Vite candidate.

## Release gates (not satisfied by local audit or preview build)

Verify exact PR CI and new Vercel build/SPA routes; Vercel project root should remain frontend, build output build, Node 24. Confirm the isolated HTTPS staging backend and Mongo recovery point/restore, actual allowed origins, configured API URL, profile provider setup and coordinated backend-first release. The default API still points to the older live Render endpoint; never exercise synthetic writes on a preview backed by production. Before release rotate genuine old credentials, validate future operations under load and address existing attendance concurrency and provider/orphan cleanup limitations. No actual Docker execution, customer data, real payment integration or production promotion in this slice.
