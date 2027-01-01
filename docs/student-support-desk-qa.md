# Signed student support desk — staged candidate, 1 January 2027

## Why

The existing legacy complaint endpoints were administrator-only and had no student-facing workflow or office resolution UI. The public synthetic demo included fictional requests but could not be used to submit real account-scoped requests. Added a new role-protected support desk, not a real external helpdesk or a migration of legacy complaints.

## Scope and safety

- Student workspace: Support Requests, category/subject/description, bounded history and actual office response. Only current signed student identity is used; no supplied user/account ID. No external email, no real student data or sensitive details in the portfolio demo.
- Administrator workspace: Support Desk, exact status filter and 20-record pages, student name/roll, explicit selected request and confirmation before recording a resolution. No teacher or anonymous access. Resolution is terminal; one recorded response/revision, no destructive operation.
- New separate `student_support_desks` collection, one document per student and 50 retained requests max. Simultaneous first creation is guarded by MongoDB's built-in unique _id. An atomic conditional append checks capacity and uniqueness of the client reference. Same request reference and payload returns the existing request; different payload using same reference conflicts. No new collection index migration, no copying personal credentials, and old complaint records remain unchanged. Access to an old request through a deleted student account is denied by current member auth; retained administrator history may show "Student account unavailable."
- Admin update atomically matches current Open status, request ID, student document and revision. Identical committed retry returns the same response, conflicting stale updates fail. Status/owner and revision are server-controlled. Admin resolution actor stays server-side.
- Lost response: never replay automatically. Student checks current own history and can explicitly retry the same request reference; after committed response loss the stored request is found. Admin disables writes until a read-only queue refresh, including the All filter. Data is temporary in React state, not stored in browser storage. No guarantee across arbitrary browser reload of an unsent reference; check stored history before creating another request.

## API

| Route | Role | Contract |
|---|---|---|
| GET /SupportDesk/mine | Student | Own requests and maximum 50; no query parameters |
| POST /SupportDesk/mine | Student | JSON id (UUIDv4), category, subject, detail; 201 new, 200 same reference, 409 conflicting or full |
| GET /SupportDesk/admin | Admin | status Open/Resolved/All; page 1–1000; 20 per page and total |
| PUT /SupportDesk/admin/:studentId/:id | Admin | JSON revision, resolution; 200 committed, 404 missing, 409 stale |

The administrator queue is capped to 1,000 pages and its aggregate query has a five-second timeout. Larger commercial volumes would need scalable indexing/retention and isolated tenancy. No external payment or message service is invoked.

## Actual tests

- 30 server unit tests, 19 real disposable MongoDB 7.0.24 HTTP integration tests, 2 actual child-process production startup/outage/recovery checks, 1 real demo seed test, and 26 frontend Vitest = **78 passed**. Both npm audits zero known findings; ESLint zero warnings; frozen Vite build passed (existing large vendor chunk warning). Mongo archive SHA-256 verified.
- New real Mongo test covers two parallel same-reference submissions (one creation, one existing response), student-to-student isolation, server-derived identity/strict request validation, no password/response actor leakage, admin-only scoped queue, exact resolution retry/conflict, history persistence, concurrent final-slot boundary 50 (one creation/one rejection), actual second page and invalid page. Existing global login-limiter test intentionally exhausts its shared budget; initial added test ran after it and was rejected 429. Moved support test before budget-exhaustion suite, without bypassing or weakening the limiter. Actual final suite passed.
- 3 new frontend tests: uncertain student save and GET-only readback, explicit same-reference retry, selected admin response with confirmation and refresh after uncertain save.
- Actual Chromium at 1440×900 and 390×844 via disposable loopback MongoDB, production Vite output and real API: signed role login, new student requests, administrator selection and confirmation, response saved, student history after reload. Mobile simulated lost response after each real successful write; only a single POST and PUT, GET refresh/All filter showed committed result; no automatic replay, page overflow or JS errors. Prior full role/browser regression passed again (teacher attendance, student attendance/AI/fee simulation and loss recovery, admin enrollment/password reset and mobile).
- Reproduce: run existing local fixture from README with explicit fresh loopback database and frontend build, then `COLLEGE_DISPOSABLE_TEST=yes QA_CHROMIUM_PATH=/path/to/chromium python scripts/qa-support-desk-browser.py` (Python Playwright; optional QA_SCREENSHOTS). Existing real integration suite contains support desk tests.

## Release

Candidate only. No hosted account logins, data creation, production changes, or payment. Current main and production Vercel stay unchanged while live backup/recovery/configuration and backend-first staging are verified. The public /demo remains an independent fictional snapshot, not the operational support desk.
