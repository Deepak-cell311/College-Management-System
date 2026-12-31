# Student practice fee ledger — release candidate

## Purpose and boundaries
The original payment endpoints remain disabled (HTTP 503). The unused gateway controller and obsolete admin fee screen with non-demo payment instructions were removed/replaced. Historical Git commits and older hosted deployments are not rewritten. This implementation is fictional practice only: no cards, transfers, bank information, actual charges, outstanding balance, official receipts, gateway or webhook verification. It does not update actual fee schedules or academic records.

## User story and flow
As a signed-in student, I can view currently configured fees for my assigned course, select a semester, record a simulated entry, and see the same original snapshot after reload. The UI clearly distinguishes a current fee schedule from a stored simulation. It will hide recording controls after an uncertain response and asks for a GET-only status refresh.

- GET /Fees/demo — current signed student, no supplied account/class/query. Each semester exposes a bounded INR quote or unavailable, plus existing simulation if any. Student identity and current membership come from the server.
- POST /Fees/demo — JSON with only integer semester 1–6 and current quote hash. No caller amount, currency, account identifier or class. A changed/unreliable schedule is 409; invalid input 400; wrong role 403; absent/invalid token 401. Uncertain storage outcome 503. Successful first insert 201; replay returns previously recorded snapshot 200.
- Repository: separate Mongo demoFeeReceipt collection, deterministic SHA-256 document ID from student/class/semester; Mongo's built-in unique _id index prevents concurrent duplicates without a separate application lock or custom-index rollout. Each snapshot stores original integer paise, INR, timestamp, quote and current account/class references. No external calls and no update/delete route. Returning to a former assigned course can show that course's simulation again.
- Amount calculation: 1–50 stored fee rows, nonempty unique case-normalized head labels up to 120 characters, finite nonnegative values to 2 decimal places, total capped at ₹1,000,000. Missing, duplicate, malformed or overflowing rows cause unavailable instead of partial total. Quote binds ordered row IDs/labels/amounts to student/class/semester.

## Limits and rollout
This is *not* a real invoice/data-integrity ledger. Concurrent course/schedule administration and cross-document changes are not transactional with a demo record; the recorded snapshot is the bounded schedule read before insert. No production billing, currency conversion, refund/remittance, academic fee effect, fiscal controls, student receipt retention policy or formal financial audit. Legacy fee administration still needs validation and an actual approved billing model. Live Mongo recovery, runtime secrets/CORS, staging backend and frontend compatibility must be verified before promotion. Exact preview build alone is not proof of deployed end-to-end flow. Never send test student credentials or writes to the live backend.

## Reproduction
Follow [member-role QA](member-role-qa.md) for Node 24/npm, MongoDB 7.0.24 pinned archive, disposable loopback fixtures and Chromium. Use a fresh database and never production URI:
- server: npm ci --ignore-scripts; npm test
- server integration: COLLEGE_DISPOSABLE_TEST=yes COLLEGE_QA_MONGO=mongodb://127.0.0.1:27029/college_qa_<randomhex> node --test test/member-real-mongo.integration.js
- frontend: npm ci --ignore-scripts; CI=true npm test -- --watchAll=false --runInBand; REACT_APP_API_URL=http://127.0.0.1:5000 CI=true GENERATE_SOURCEMAP=false npm run build
- launch test/browser-fixture.js against a distinct fresh disposable loopback database; run scripts/qa-member-browser.py with COLLEGE_DISPOSABLE_TEST=yes and QA_CHROMIUM_PATH pointing to local Chromium.

## Executed local evidence — 30 December 2026
- Node 24.24.0 / npm 11.21.3: 17/17 backend tests including two new quote/amount unit cases; 12/12 real Mongo HTTP integration cases on checksum-verified MongoDB 7.0.24; 7/7 frontend Jest tests (36 total).
- Real Mongo test: own current class vs other class and other student, signed role rejection, malformed or spoofed amount/currency/identity rejection, 12 concurrent identical requests (exactly one 201, eleven 200, one persisted record), same original snapshot after fee change, stale quote rejected, duplicate heads and fractional paise unavailable, current class change and return, disabled real gateway endpoints.
- Strict CRA production build succeeded. Actual 1440px Chromium using disposable Mongo: teacher save, student attendance readback and AI, fee schedule, simulation POST 201, reference after reload, actual second POST committed with response deliberately lost, repeated write disabled until GET-only reconciliation returns both records, logout and admin enrollment guard.
- Actual 390px Chromium: different account sees no prior student's simulation; records its own, reload confirms persistence and no horizontal page overflow. AI navigation and insufficient sample remain verified.
- No remote CI/preview or production result claimed by these local results.
