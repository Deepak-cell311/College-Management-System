# Mobile workspace and fictional campus QA — 1 January 2027

This corrective release changes the frontend, test scripts and static, sanitized demo snapshot. It does not provision accounts or seed a production database. The normal authenticated frontend continues to use the existing API and role-specific session guards.

## What was wrong and how it was identified

1. **Teacher mobile sidebar:** a real 390 px Chromium session of the original main commit `9067525` showed the default-open, in-flow sidebar consuming 256 px of the viewport. Main content was squeezed/clipped. The outer document still reported a 390 px scroll width because an inner scroller hid the real problem; screenshot inspection was necessary.
2. **Student academic records:** the original fixed-position navigation offset by 256 px and CanvasJS chart ran outside the usable content width at 390 px. The actual baseline browser screenshot showed the tab header, chart and table clipped, and poor contrast. Replace this with normal-flow semantic controls, readable record rows, paged history and a correctly calculated recorded-attendance summary. Other admin chart screens remain existing implementations.
3. **Password masking:** both original teacher and student login inputs used `type="text"`. Verified via browser DOM. All three login forms now mask passwords and declare current-password autocomplete. Enrollment continues to use new-password validation.
4. **Incorrect dashboard and directory data:** the original admin overview read only a cached course list and hard-coded a fee amount. The students API actually replies with `{modifiedStudents,page,total,totalPage}`, not a raw array. Reproduced with 100 fictional students in a real local MongoDB: the first UI attempt displayed "Showing 0–0 of 0" and "Failed to fetch students." The correction reads the declared total using a one-record request, and traverses pages of up to 100 records. Directory search covers a bounded maximum 1,000 loaded records, disclosing when the source is larger or records changed concurrently. Empty responses are interpreted explicitly instead of masquerading as failures or zero counts.
5. **Navigation and forms:** three inconsistent sidebars became one mobile drawer (native dialog, focus containment, Escape/close controls, return focus, proper links and active state), while desktop retains a stable sidebar. The role chooser now uses actual links. Sign-in/enrollment layouts fit narrow screens without an oversized stock photo above the fields. Teacher timetable is explicitly a temporary planner rather than falsely advertised persistent scheduling.
6. **Repeated student subject requests:** the original effect ran on every render, refetching and updating the subject list indefinitely. The replacement effect loads once, handles empty results and displays an error instead of hiding the issue.

## What is new

- Shared branded layout for Admin, Teacher and Student; readable touch-friendly navigation, formal cards, accessible role selection, and mobile responsive forms.
- Admin directory paging/search for student, teacher and subject data; real API totals; student detail no longer invents ten scheduled sessions.
- Teacher attendance is a labelled roster using the same existing authorized save endpoint. Student attendance and marks can be paged without clipped fixed-position tabs.
- Public `/demo`: an entirely separate read-only synthetic snapshot, accessible from the public landing page and role picker. No account, backend request, payment or session write is involved.
- Snapshot: 50 fictional administrators, 50 teachers, 100 students, 10 programmes, 50 subjects, 50 notices, 50 fee items, 50 student requests, 50 simulated receipts, and aggregates derived from 4,000 student attendance entries, 400 teacher attendance entries and 500 exam results. Teacher and student views let visitors select any fictional account and see only the corresponding classroom/learning records. IDs are fabricated display labels and the snapshot has no credentials.

## Verification

- Node 24.24.0, npm 11.21.3, pinned dependencies. Vitest **18 passing** (pagination, real API contract, safe public snapshot, and prior regression tests); strict ESLint and Vite production build passed. Existing admin CanvasJS chunk warning remains visible.
- Actual Chromium 158 mobile/desktop browser test for `/demo` at 320, 390 and 1440 pixels: pagination reaches student 100; search resets and finds precise records; detail expansion; all seven 50-record directories; teacher 50 and student 100 selection; no viewport overflow, script errors, XHR/fetch/outbound requests, localStorage or sessionStorage writes.
- Existing full local real-Mongo browser regression: teacher login and attendance save, student login/readback/study insights/fee simulation and lost-response reconciliation, admin protected enrollment, credential reset revoking old sessions, mobile navigation and fee reload all passed. No payment taken or external API used.
- Large-dataset actual authenticated regression with seeded local MongoDB passed all three roles at 390 px. Admin rendered 100 students / 50 teachers / 10 courses, searched for student 100, navigated the 50-teacher and 50-subject directories and 50 notices. Teacher rendered assigned 10-student roster, toggled all present, opened the labelled planner. Student displayed 40 attendance records, five marks/subjects and fee schedule. All three opened the drawer, dismissed with Escape, verified focus return, and had exact document width 390 px. No browser script errors. Before/after screenshots show the original clipped teacher and attendance layouts replaced by usable pages.
- No hosted deployment or production authentication is claimed by these local checks.

## Reproduce locally

After installing pinned server and frontend dependencies and running the separate disposable seed script, use your **own** fresh loopback-only demo database and privately generated QA account passwords. Set `COLLEGE_DISPOSABLE_TEST=yes`, `COLLEGE_DISPOSABLE_DEMO=yes`, `COLLEGE_DEMO_MONGO=mongodb://127.0.0.1:<local-port>/college_demo_<random-hex>`, and the local browser executable `QA_CHROMIUM_PATH`. Never use a production database URI.

```bash
cd frontend
npm test
VITE_API_URL=http://127.0.0.1:5000 npm run build
cd ..
node scripts/qa-serve-demo.cjs
```

In another terminal with the same disposable QA environment and the three demo account password variables:

```bash
python scripts/qa-mobile-demo-browser.py
python scripts/qa-workspace-mobile-browser.py
```

Set `COLLEGE_QA_SCREENSHOTS` to a local output directory if you want screenshots. The optional baseline comparison requires a separately built original version listening at 127.0.0.1:5001, and is disabled by default. Production credentials, real user records and paid services must not be used.
