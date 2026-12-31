# Administrator-managed student password reset – 1 January 2027

## Problem and diagnosis

An earlier production support incident exposed the inconvenience of manually replacing a test student's credential in MongoDB. The protected API already supported admin-authorized, password-only updates and invalidated older credential-bound sessions, but the administrator-facing student detail page only exposed Details, Attendance and Marks. Source and local browser inspection showed no account recovery form. Direct database mutation is not the recommended normal workflow.

## Correction and usage

1. Sign in as an authorized administrator; open **All Students** and select the intended record using the view button.
2. Open **Account**, then **Verify student identity**. The client reads the selected student's current record, checks ID, name and roll number, and blocks a stale or missing selection. This is not a public password-reset route.
3. Enter and confirm a password privately (at least 12 characters, at most 72 UTF-8 bytes; server validation remains authoritative). Both fields are masked and cleared on cancellation, submission or leaving the Account tab. Explicitly acknowledge the selected identity and existing-session revocation.
4. The form submits one password-only update through the existing authenticated admin API. No password is included in the response or browser storage/logs by the new form. A confirmed response indicates that the student must sign in again.
5. When a connection fails or success cannot be confirmed, the account tab displays an uncertain outcome rather than claiming the reset failed or automatically repeating it. Ask the student to verify the new password privately. A separate new reset requires a deliberate action, fresh identity verification and newly supplied matching credentials. The uncertainty remains visible while switching detail tabs. This is not a durable idempotency mechanism across page reloads; a lost response still requires human reconciliation.

The backend, existing password hashing and one-hour credential-bound session mechanism are unchanged. This is an administrator-only student recovery workflow, not self-service email recovery, teacher/admin password reset or real-production account provisioning.

## Actual disposable verification

- Exact base main `f5bfcf035006e5f49c3d810ed40295eec2b96e65` had 18 Vitest tests passing. New component adds five tests covering identity mismatch, masking, UTF-8 bounds, matching input, confirmation, one write on success, unknown outcome, no automatic replay, cancellation and clearing hidden credentials. Final 23 frontend tests, strict ESLint and Vite build passed. Existing admin chart chunk-size warning remains.
- Actual backend: 26 unit, 17 real MongoDB role HTTP, 2 real startup/recovery/SIGTERM, 1 disposable demo seed+HTTP = 46 tests, totaling 69 automated tests with frontend. MongoDB 7.0.24 downloaded against pinned archive SHA; both dependency audits returned zero known findings at scan time.
- Actual local Chromium with fictional records and disposable MongoDB: on desktop, admin selected the correct record, verified identity, rejected short/mismatched input, sent a real password-only reset, confirmed no password in response, rejected previously issued student session and signed in with new credential. At 390 px, a different fictional student's password reset committed but the browser response was lost; an uncertain banner remained after switching tabs, fields were cleared, there was no second write, and the new credential successfully signed in in a separate local browser context. No horizontal document overflow in the account workflow. Prior teacher attendance, student study support and simulated fee lost-response/reload, enrollment and mobile navigation regressions also passed.
- No production passwords, customer records, hosted account writes or actual payment involved. Hosted deployment and real production login verification are separate.

## Reproduce

Follow the README local install steps. Start a disposable loopback MongoDB with a fresh `college_qa_<random-hex>` database. Build frontend with local VITE_API_URL, then run the existing guarded fixture and browser regression:

```bash
# terminal 1, repository root; substitute a fresh disposable loopback DB name
COLLEGE_DISPOSABLE_TEST=yes COLLEGE_QA_MONGO=mongodb://127.0.0.1:27029/college_qa_<random-hex> node server/test/browser-fixture.js
# terminal 2, actual local Chromium executable
COLLEGE_DISPOSABLE_TEST=yes QA_CHROMIUM_PATH=/path/to/chromium python scripts/qa-member-browser.py
```

Do not run this fixture against any production, shared, or already-populated database. Keep password values out of public documentation.
