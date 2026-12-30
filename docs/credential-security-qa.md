# College credential and session security QA — 31 December 2026

Base candidate fff4677a2c38c26e27a7a3dca37719f1d9e11ead, on PR #2. This is a verified local candidate and not a production rollout.

## Reproduced issue

On actual disposable MongoDB 7.0.24 and the preceding Express app:
- A fixture admin whose stored bcrypt credential was exactly 72 UTF-8 bytes could sign in using a longer value with the same 72-byte prefix (HTTP 200).
- The administrative student update accepted an oversized password, bcrypt silently truncated it, the 72-byte prefix subsequently authenticated, and an already issued signed student token still read the account after the reset.
- Twelve invalid sign-ins for the same missing identity each returned 401; there was no login quota.

No real account was tested; generated fictional identities only.

## Fixed behavior

All three role login handlers check nonempty scalar password and at most 72 UTF-8 bytes before bcrypt. Existing short credentials can still sign in; new student/teacher enrollment and student password reset require at least 12 characters and at most 72 UTF-8 bytes. Enrollment forms mask password fields, use new-password autocomplete, validate the same boundary and disable submit while pending. Generic error responses on enrollment failure avoid serialization of raw errors/password data. Unknown/ambiguous identities perform dummy bcrypt work (not a network timing guarantee).

The process-local shared login limiter permits up to 120 attempts per two-minute fixed window, 8 attempts per role and normalized identifier, with at most four in-flight login operations; returns 429 and Retry-After when limited. Global budget is checked before allocating hashed identifier entries; per-identity denials count toward the global cap. Forwarding headers are not trusted. No raw login identifier or credential is logged by this limiter. This is a bounded per-process defense, not a distributed limiter; process restart, horizontal scaling, fixed-window boundaries and global exhaustion affecting legitimate users are limitations.

Every new one-hour HS256 token includes a server-secret HMAC credential version bound to role, account ID and current stored bcrypt hash. Both role middleware paths check the claim against the current account; password change or account deletion invalidates outstanding tokens at their next protected request. The stamp is not the raw bcrypt hash. Previously issued tokens without the version now require sign-in again. Normal name/profile edits do not revoke a valid session. Client logout still only clears that browser's token; replay of a stolen unchanged token before expiry remains a risk. Dedicated self-service recovery and server-side session revocation are not implemented.

The existing administrative student update only accepts an explicit valid name and/or new password; class/roll/attendance/grades/role/image fields are rejected here rather than permitting a generic document update. Other dedicated routes remain. Password reset is an existing admin-only API, not a newly added self-service recovery UI. Authorized admin/teacher credential changes outside this endpoint must use approved provisioning; any genuine credential longer than 72 bytes requires supervised reset, not truncation.

## Actual test evidence

| Verification | Result |
|---|---|
| Existing plus new node:test backend unit/model-double tests | 23/23 |
| Actual disposable MongoDB HTTP role/security tests | 17/17 |
| Actual production startup/DB outage/recovery/SIGTERM | 1/1 |
| Frontend Vitest | 11/11 |
| Frozen frontend and backend runtime npm audit | 0 known findings each |
| ESLint and optimized Vite build | PASS |

Total **52 tests**, browser verification additional. Real HTTP proves >72 byte input denied 400 across roles, exact 72 bytes works, invalid enrollment creates no student/teacher, forbidden update fields do not change the record, name change preserves session, valid reset revokes previous and legacy-unversioned token, old password 401/new password works, admin/teacher stored hash changes invalidate old tokens, spoofed forwarding headers do not bypass quota and shared global cap denies another role. Real unit exercises test keyspace bounds and concurrency slot release/rollover.

Actual Chromium 1440x900: teacher roster and attendance save, student readback/AI/fee simulation and lost response recovery, logout, admin enrollment guard, masked student/teacher forms, real new student enrollment, administrative reset via API, stale browser redirected to login and token cleared, new password sign-in. Mobile 390x844 student login, AI and isolated fee simulation/reload without horizontal overflow. Requests to external origins were blocked. Prior security and member scope tests retained. No real payment or media provider request.

## Rollout/readiness

Source uses the same existing Vercel URL and role/API routes. Existing live browser sessions will require re-login on backend promotion; ensure current frontend handles 401 and publish coordinated backend-first release only after production MongoDB recovery/config, isolated HTTPS staging, and actual hosted tests. No real account probes. No production merge until these gates are satisfied. Dependency findings reflect a dated audit, not full assurance. A proper production deployment needs distributed edge/rate controls, stronger recovery and rotation workflows, monitoring and independent review.
