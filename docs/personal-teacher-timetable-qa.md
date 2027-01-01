# Personal teacher timetable
Date: 1 January 2027. Base main: 8b89d163847bb84082cf3aefb22eebeed30b2f74.

## Problem and implementation
The teacher's Schedule page had React-only state: after reload all planned sessions disappeared. Its copy accurately said the plan was temporary. This release candidate adds teacher account persistence, not an official college-wide timetable.

- GET /Teacher/Timetable reads only the current signed teacher's plan. PUT accepts only `revision` and `sessions`, never a teacher identifier. Reads use no-store. Roles other than teacher are denied.
- A selected-only embedded field in the existing teacher document stores the plan. Existing documents default to revision 0 and empty sessions, no bulk migration. Ordinary profile/list/login responses omit it; deleting a teacher removes their plan.
- Validate 0–50 unique rows, UUID-shaped stable identifiers, bounded nonempty course labels, explicit weekday and HH:mm time, distinct day/time slots. Full-array write uses the current revision in an atomic conditional update. Concurrent stale revisions receive 409 rather than overwrite another session's edits.
- UI presents sorted sessions, loading/empty/error/saved states, responsive controls; refresh retrieves the committed state. If the response is lost or the revision is stale, controls are disabled until refresh. No automatic write replay. User may explicitly recreate an unsaved change after inspection.
- No new dependency, public/default credentials, student data copy, AI claim or payment behavior.

## Verification
Local Node 24, verified official MongoDB 7.0.24 archive, synthetic disposable DB; no production account writes.
- 28 backend unit tests (two new validation cases); 18 real HTTP/Mongo tests (one new timetable isolation, persistence, invalid schedule, stale revision and concurrent winner, deletion/readback, hidden field test), two real production startup and Mongo recovery cases, one real complete demo seed test; 23 existing frontend Vitest tests, total 72. Strict lint and production Vite build both pass; backend and frontend audit zero known vulnerabilities at scan time. Existing chart-size advisory remains.
- Production-build Chromium workflow: sign in as fictional teacher, save, reload, edit, deliberately lose the already committed response, confirm update disabled and exactly one PUT, refresh and read back revised course, resize 390px and check no horizontal overflow, delete, reload empty. Regression also covers teacher attendance, student attendance/subjects/AI/fee ledger, account logout, admin enrollment and password reset.
- Mongoose initially warned about deprecated `new` option; changed to `returnDocument: 'after'` and repeated real integration/browser verification.

Reproduce using the README's local disposable Mongo and CI setup; run backend npm test and test/member-real-mongo.integration.js with the disposable guard, frontend npm test and VITE_API_URL=http://127.0.0.1:5000 npm run build; run server/test/browser-fixture.js using a fresh local test database, then scripts/qa-member-browser.py.

## Release gate
Current production remains the previous verified release until staged backend/DB recovery/configuration and coordinated deploy are verified. Hosted real teacher credentials are not available here; preview must not send writes to the live backend. After backend-first staging, check the same teacher's saved record survives refresh and a second session, then verify the coordinated production version with an authorized dedicated test account. If the API is unavailable, the new frontend disables edits; old plans remain unaffected.
