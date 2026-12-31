# College Management System — admin destructive-action security (28 Dec 2026)

## Why this change exists
The old routes were registered directly with Express: anonymous requests could delete entire student, teacher, class, subject and notice collections, clear attendance history, read/update/delete arbitrary admin records and initiate uploads against another admin ID. The existing token and role helpers were not wired to these routes. Admin login searched an array and attempted a password comparison even for an unknown email; the UI stored token in Redux but did not send it with admin requests. This is a targeted fix for the specific destructive routes and admin-profile boundary, not an application-wide security certification.

## Code and request flow
1. `server/controllers/AdminController/admin-controller.js`: validate scalar credentials before querying, use `findOne` and bcrypt, produce the same 401 for unknown email or wrong password, issue HS256 JWT with stable admin Mongo ObjectId subject, fixed role and one-hour expiration. A server-only signing secret of at least 32 characters is required. Response omits password. Profile PUT only allows a valid name; no role/email/password mutation, and uploaded profile metadata excludes password. Upload validates a single JPEG/PNG/WebP up to 5 MB and sends as Cloudinary image.
2. `server/lib/admin-auth.js`: parse strict Bearer header, check signature, algorithm, finite expiration and valid ID, require admin role and a currently existing admin row. Missing/deleted/expired/invalid credentials give 401; wrong role or other admin ID gives 403; missing/weak secret or DB-check outage gives 503. Own-admin ID guard applies to read, update, delete and image POST; malformed IDs give 400. Older tokens without subject need re-login.
3. `server/routes/AdminRoute/adminRoute.js`: all four admin profile routes protected; AdminLogin remains public. `noticeRoute.js`, `sclassRoute.js`, `studentRoute.js`, `teacherRoute.js`, `subjectRoute.js`: all 12 DELETE routes for these five resource types and four attendance-clearing PUT routes require a current admin. Existing ordinary read, registration, and non-destructive mutation routes not redesigned. This repo is a single-college demo, not a multi-tenant service.
4. `frontend/src/adminApi.js`: dedicated Axios client, same-origin request check, relative URL, optional `REACT_APP_API_URL` (defaults to existing hosted API), per-tab sessionStorage bearer; no bearer on login or foreign origin; active protected-request 401 clears session and redirects to login. This is only used for AdminDashboard, not student/teacher flows. SessionStorage remains susceptible to browser XSS; migration to secure HttpOnly cookies would be future hardening.
5. `frontend/src/Redux/admin/adminSlice.js`: use server response `{admin,token}`, save profile and token, clear session at logout. `frontend/src/App.js`: redirects direct unsigned admin dashboard access to /adminLogin. `frontend/src/Context/authProvider.js` and `AdminDashBoard.jsx`: clear token/profile/Redux at logout and remove profile debug output. `AdminLogin.jsx`: masked password. `AdminProfile.jsx`: actual authenticated name-save (email read-only), image upload, read own profile.
6. Admin dashboard API call sites migrated to dedicated client: AdminCourses, AdminFees, AdminHome, AdminStudent, AdminStudents, AdminSubject, AdminTeacher, CourseInformation, CourseStudentDetail, Notice, StudentAttendence, SubjectInformation, TaketeacherAttendance, teacherAttendanceDetail. All preserve endpoint paths and existing UI request data; protected requests attach bearer.
7. `server/package.json` and `server/test/admin-auth.test.js`: usable node:test scripts; actual HTTP on ephemeral localhost Express with real bcrypt/JWT and actual routers/controllers, fake Mongo methods and no cloud services. `frontend/src/adminApi.test.js` checks actual Axios requests via custom adapter; `frontend/src/App.test.js` replaces obsolete starter assertion with real admin redirect and masked field test.

Flow: Admin form -> POST AdminLogin -> bcrypt + signed token, sanitized profile -> Redux state and tab session -> AdminDashboard client -> Bearer on same API origin -> server auth middleware -> active account lookup -> optional own-ID check -> controller -> Mongo response.

## Setup (your own fictional local environment)
Use Node 22 or compatible Node LTS, npm, and a disposable development MongoDB. Tested tooling Node v24.24.0. Do not use the public hosted API, real college records, actual payments or real provider credentials.

```bash
cd server
npm ci
npm test
cd ../frontend
npm ci
CI=true npm test -- --watchAll=false --runInBand
REACT_APP_API_URL=http://localhost:5000 npm run build
```

PowerShell frontend build: `$env:REACT_APP_API_URL="http://localhost:5000"; npm run build`. To run full development UI/server, set `JWT_SECRET` to a newly generated private string (generate with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`), `MONGO_URL` to a disposable local database, `PORT=5000`, and configure test-mode-only Razorpay/Cloudinary settings privately as needed by existing app startup. Never commit .env. Existing server CORS permits localhost:3000; run frontend `npm start` with above API URL and server `npm start` in separate terminal. Seed a fictional admin in the disposable DB using the existing Admin model with a bcrypt password hash; application has no public admin registration. Actual Mongo/full app startup with provider configuration was not verified by this change. Do not expose the app publicly until the remaining gates below.

To demonstrate after private setup: visit /admin/home without login (redirect), login to fictional admin, view own profile, update only name. Logout then reload; old token without subject or expired token returns 401. Never test destructive actions on live data; automated checks operate on fake DB methods only.

## Verification register
All tests run locally on 28 Dec 2026; backend 11/11 pass (683 ms reported), frontend 4/4 pass (1.909 s reported), production CRA build success with warnings. All timings include runner overhead; no remote CI or live production claims.

| ID | Expected / actual | Status |
|---|---|---|
| S-01 | object credential input rejected 400 before lookup | PASS |
| S-02 | missing email and wrong password same 401 | PASS |
| S-03 | valid bcrypt login 200, correct subject, fixed role, exp-iat=3600, no password | PASS |
| S-04 | no bearer, bad scheme, bad signature, expired token 401 | PASS |
| S-05 | no expiry, identity missing, deleted account 401; wrong role 403 | PASS |
| S-06 | own profile 200 no password, other account 403 | PASS |
| S-07 | cross-account update 403; role/password tampering 400; valid name persisted via model double | PASS |
| S-08 | cross-account upload/delete 403; own missing file 400 | PASS |
| S-09 | 16 destructive paths: anonymous 401 and non-admin 403, zero delete method calls | PASS |
| S-10 | authorized bulk student deletion reaches real handler, fake deletion one call | PASS |
| S-11 | missing/weak secret fail closed 503 | PASS |
| F-01 | actual Axios protected request has bearer; login does not | PASS |
| F-02 | foreign origin rejected before adapter sees request | PASS |
| F-03 | clearing session removes token/profile and next request has no bearer | PASS |
| F-04 | render actual React App /admin/home -> /adminLogin and masked password | PASS |
| F-05 | CRA production build with local API URL | PASS with warnings |

Initially Jest failed parsing Axios ESM with the existing CRA runner and the pre-existing App.test was a stock "learn react" assertion unrelated to app. Fixed by using Axios's own CommonJS browser distribution in tests and replacing obsolete test with real route check. React deprecation/router warnings and original build lint warnings remain.

## Deployment and rollback
Deploy frontend and backend together after separate owner approval. Frontend must target the matching API; backend requires strong same private JWT_SECRET. Existing admin sessions must sign in again, no DB migration. Verify staging with fictional admin before exposing; route denial, successful sign-in, read and own name save, expired-token handling, logout. Never use destructive smoke on production. If issues arise, disable public access and revert frontend + backend together. Do not redeploy old unauthenticated destructive APIs publicly just for rollback.

## Remaining risk and work
- This is not a complete authorization retrofit. Numerous ordinary routes still lack authentication, including student/teacher profiles, lists and non-destructive mutations. Student registration and class-list responses require separate review for password/hash leakage; attendance and teacher permissions require record/class scoping; single-college global admin permission is not a tenant boundary.
- Payment verification handler currently has no cryptographic verification and merely acknowledges data; do not use genuine payment flow before fixing. Other provider calls and global upload configuration, rate limiting, CORS, session revocation, dependency advisories and real production verification remain pending.
- No live database, real Cloudinary, Razorpay, Docker/CI, or hosted environment exercised. No external API AI features added. Security first; any future AI feature should use fictional data only.
