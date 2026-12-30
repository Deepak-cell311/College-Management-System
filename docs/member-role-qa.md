# College role boundary verification (2026-12-30)

Candidate only: extends PR #2 from `692aa31782f95df6105547df20a09134bdffdea4`. Existing public production aliases and databases are untouched. Single-college demo, not multi-tenant enterprise accreditation.

## Why this was necessary
- Student and teacher login returned nested account data, but frontend expected a flat object. Their old JWTs contained no stable subject; the teacher attendance frontend targeted a hard-coded private IP.
- Student/class/teacher records and ordinary mutations were reachable without authentication. Class roster originally returned full student documents including bcrypt hashes. Public teacher enrollment could claim assignments; student enrollment accepted arbitrary fields.
- Existing payment handlers accepted client amounts and a client-side success UI, without a reconciled account/order ledger. Real charging is deliberately disabled. The fee screen now shows only configured course fees without hardcoded payment instructions, bank details or fabricated dates. The next increment can introduce explicitly simulated, server-derived fee payments; actual payment requires a separate verified integration.

## Behavior
- Separate one-hour HS256 student/teacher session tokens with Mongo account lookup and role checks on every protected request. Login rejects non-scalar credentials and weak signing secret; previous unsupported token claims require a fresh sign-in. Browser keeps role tokens in sessionStorage, sends only to configured API origin, clears tokens on 401/logout; this is not an HttpOnly-cookie or server-side token revocation design.
- Admin enrolls students and teachers using the Admin home links. Registration only permits named fields, stores bcrypt hashes, rejects existing student roll/class or teacher email, verifies class/subject mapping and normalizes role. No secret or hash in JSON returned by Student or Teacher documents. Simultaneous registration and subject-assignment races still need database-level guarantees.
- Students read own identity, same-class subject and fee catalog, notices, and same-class count (not peer records). Teachers read own profile and minimal roster for assigned class; no other student's full profile. Admin remains the only global single-college administrator. Class catalog names may be visible to signed-in members.
- Admin-only mutations include notices, course/subject creation, student/teacher enrollment, mark changes, individual student attendance, teacher assignment, teacher attendance, fee creation, and complaint endpoints (there is no verified student complaint UI). Existing destructive route controls remain.
- Teacher bulk attendance checks current assigned class and subject, reciprocal subject teacher, every unique student ID, attendance status and date, max 100 rows before writes. Mixed-class records reject all before any write. Same UTC date + legacy subject-name key updates existing entry on sequential replay. Multi-document writes are not transactional; concurrent duplicates, ambiguous same-name legacy subjects, record reassignment races and mid-write recovery are remaining work. On failure read current records before retry.
- Profile/photo authorization checks before cloud upload handler; live Cloudinary and upload size/type handling not validated. No real payment, no external SDK invocation, payment redirects show explicit unavailable status.
- Teaching roster/attendance, login, enrollment link, fee view use configured React API origin. Existing schedule is still a demo, not a persisted timetable. Broader responsive redesign, password recovery, distributed rate limiting, JWT revocation, dependency remediation, billing simulator, operational recovery and real deployed sign-off remain.

## Tests and reproducible isolated setup
Node 24.24.0 / npm 11.21.3; MongoDB 7.0.24 official Ubuntu 22.04 archive SHA256 `5ca152e055704619fdc6dc693b003b416570bead3a990df09870e3ce00b3b981`; local Chromium 158 via Playwright. No live student data, external requests, payment or Cloudinary write.

| Test suite | Actual local result |
|---|---|
| Existing admin HTTP tests with model doubles, real JWT/bcrypt | 11 passed |
| Real disposable Mongo + HTTP routes | 10 passed |
| Frontend Jest role guards, origin-bound bearer clients, logout | 7 passed |
| Production CRA strict CI build | PASS |
| Desktop Chromium 1440×900 | Teacher sign-in → roster → mark all → API 200 persisted → logout → student sign-in and stored attendance/subject/fees → payment disabled → logout → admin enrollment guard and link |
| Mobile Chromium 390×844 | Student sign-in and reload; not a comprehensive layout test |
| Remote CI | Not yet run when this file was written; inspect exact commit Checks/Actions |
| Hosted production | Not verified; no push to main, no live smoke |

For tests:
1. `cd server && npm ci --ignore-scripts && npm test`.
2. Run a fresh local MongoDB 7.0.24 on loopback port 27029 with an empty disposable data directory. Never reuse production. `COLLEGE_DISPOSABLE_TEST=yes COLLEGE_QA_MONGO=mongodb://127.0.0.1:27029/college_qa_$(openssl rand -hex 8) node --test test/member-real-mongo.integration.js`. The test refuses nonlocal, non-QA and nonempty collections. Fixture data is fictional; remove the disposable process/data after testing.
3. From frontend: `npm ci --ignore-scripts`, `CI=true npm test -- --watchAll=false --runInBand`, `REACT_APP_API_URL=http://127.0.0.1:5000 CI=true GENERATE_SOURCEMAP=false npm run build`.
4. For actual browser QA, provide local Playwright and Chromium. From repo root with a different fresh disposable database, `COLLEGE_DISPOSABLE_TEST=yes COLLEGE_QA_MONGO=mongodb://127.0.0.1:27029/college_qa_$(openssl rand -hex 8) node server/test/browser-fixture.js`. Wait for QA_READY. In another shell run `COLLEGE_DISPOSABLE_TEST=yes QA_CHROMIUM_PATH=/path/to/chromium python scripts/qa-member-browser.py`. Stop fixture and Mongo after testing. Fixture deliberately mounts routes rather than production index (no cron, real cloud uploads or payment client initialization).
5. Actual release must verify coordinated backend/frontend deployment against isolated staging DB, exact API origin and CORS, JWT secret length, Mongo backup and rollback procedure. Do not submit real form data to a preview wired to the live server. A successful frontend build alone does not prove backend rollout.
