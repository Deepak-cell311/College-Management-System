# Strict frontend build remediation — 28 December 2026

## Reported failure and investigation
GitHub Vercel context for the exact admin-security candidate (commit cca3221dda48cd7338947388c75ad6e37ee0d438) reports a failed preview. Vercel's deployment build log was not accessible in the available signed-out session, so the exact hosted error is not independently established.

Reproduced a concrete deployment blocker locally using CRA's production build with CI enabled (see [Vercel system environment variables](https://vercel.com/docs/environment-variables/system-environment-variables#ci)): the unchanged main dcccc8917eeee1ca3a542136ccf0a88f430d1c94 fails with 87 warnings treated as errors, and the security PR candidate fails with 88 (one extra unused import following removed debug output). **Do not set CI=false or disable ESLint to bypass the problem.** This follow-up cleans those warnings instead. Official docs explain CRA warnings become errors when CI is enabled; actual Vercel configuration and failure remain unconfirmed.

## Code changes
- Remove unused imports, unused form bindings and dead handlers/fixtures (App, auth provider, index, footer pages, admin, student, teacher and payment components). Retain active UI data, state setters, request logic and all auth middleware and session wiring. Remove unused attendance handler that would have deleted a subject instead of attendance; it was never connected to UI. Keep existing active simulated fee detail logic and do not change/generate a genuine payment.
- Stabilize existing fetch callbacks via useCallback and include their actual dependencies in effects: AdminStudent, CourseInformation, CourseStudentDetail, SubjectInformation, teacherAttendanceDetail, TeacherAttendance. This avoids dependency omissions and accidental repeated effect triggers; callbacks remain scoped to specific existing student/course/teacher IDs.
- Benefits decorative illustration has empty alt; unsupported option accessibility attributes removed from StudentRegistration and TeacherRegister. Native select option text remains unchanged.
- No dependency/version changes; no suppression of warning rules; no CI overrides; no new backend changes. Existing intentionally unreachable source modules can still have ESLint issues if scanning every file. The production bundle's reachable modules are the strict build target.

## Verification
Commands from frontend using Node v24.24.0 and the locked dependencies (`npm ci --ignore-scripts` in a disposable checkout):

```bash
CI=true npm test -- --watchAll=false --runInBand
CI=true REACT_APP_API_URL=http://localhost:5000 npm run build
```

PowerShell: set `$env:CI="true"; $env:REACT_APP_API_URL="http://localhost:5000"` then run the same npm commands. Local loopback URL used for test build; never test against live college records.

| Evidence | Expected | Actual |
|---|---|---|
| unchanged base production CRA build, CI=true | reproduce warning failure | FAIL; 87 warnings |
| approved admin security PR production CRA build, CI=true | reproduce warning failure | FAIL; 88 warnings |
| follow-up targeted lint scan | zero diagnostics in modules with build warnings | PASS |
| follow-up complete CRA Jest suite | all four tests pass | PASS, 4/4 |
| follow-up CRA production build, CI=true | full build with warning gate still enabled | PASS, compiled successfully |

Jest emits existing React Router/deprecated testing-library warnings; Node and browsers database notices remain unrelated to strict webpack build. No live Vercel preview, real MongoDB, real payment, Cloudinary or full real-account browser test performed. Existing security limitations in [admin review](admin-security-review.md) remain. The follow-up must be approved independently; commit only to the approved PR branch if that head is unchanged, wait for Vercel preview and other required checks, and do not merge while failed. Deployment must coordinate frontend/backend and verify strong server JWT secret as documented in the prior review. Rollback only in staging or with access disabled, not by exposing old unauthenticated destructive routes.
