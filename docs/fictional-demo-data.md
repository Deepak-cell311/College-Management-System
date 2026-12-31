# Local fictional college demonstration

This repeatable seed populates a **separate, disposable, local-only database**. It does not modify the hosted Render/MongoDB service, existing students or teachers, real users, payment data, or real administrator accounts. It is never started automatically and does not require a paid service.

## What is included

| Fictional records | Initial count |
|---|---:|
| Students | 100 |
| Teachers | 50 |
| Administrator records | 50 |
| Programmes/classes (10 students each) | 10 |
| Subjects (5 per programme, each assigned to a teacher) | 50 |
| Notices | 50 |
| Campus service requests/complaints | 50 |
| Fee schedule rows (5 per programme, 6 semesters) | 50 |
| Simulated semester 1 receipts | 50 |
| Student attendance entries (8 dates × 5 subjects per student) | 4,000 |
| Teacher attendance entries (8 dates per teacher) | 400 |
| Exam result entries | 500 |

All names and academic records are fictional, using reserved `example.invalid` email addresses and no real images or personal details. IDs, relationships, dates, subjects, grades, notices and fee quotes are generated deterministically. Credential hashes intentionally differ across fresh runs.

The current app gives authenticated administrators global privileges within its database, rather than implementing 50 independent organizations or admin roles. Therefore this seed creates 50 fictional administrator records **only inside the isolated demo database**, but exposes just one operator-configured login for each role. Every other account is assigned a separately generated random password that is never printed. The current app has an own-profile admin endpoint, not a directory of all administrators. The record count is verified in the local database and the separate display-only snapshot can show the directory; it is not exposed by a new privileged public API. This seed is not a customer/tenant isolation implementation and must not be used as one.

## Run locally

Prerequisites: Node.js 24, npm, MongoDB Community 7.x installed locally and listening on loopback only. Run the following with Bash, from the repository root; enter unique private demo passwords when prompted (at least 12 characters each, maximum 72 UTF-8 bytes). Do not reuse production passwords.

```bash
cd server
npm ci --ignore-scripts
export COLLEGE_DISPOSABLE_DEMO=yes
export COLLEGE_DEMO_MONGO="mongodb://127.0.0.1:27017/college_demo_$(openssl rand -hex 10)"
read -r -s -p "Demo admin password: " COLLEGE_DEMO_ADMIN_PASSWORD; echo
read -r -s -p "Demo teacher password: " COLLEGE_DEMO_TEACHER_PASSWORD; echo
read -r -s -p "Demo student password: " COLLEGE_DEMO_STUDENT_PASSWORD; echo
export COLLEGE_DEMO_ADMIN_PASSWORD COLLEGE_DEMO_TEACHER_PASSWORD COLLEGE_DEMO_STUDENT_PASSWORD
npm run seed:demo
unset COLLEGE_DEMO_ADMIN_PASSWORD COLLEGE_DEMO_TEACHER_PASSWORD COLLEGE_DEMO_STUDENT_PASSWORD
# Use this same isolated DB in the local process, NOT a remote .env database:
NODE_ENV=development HOST=127.0.0.1 PORT=5000 \
  MONGO_URL="$COLLEGE_DEMO_MONGO" JWT_SECRET="$(openssl rand -hex 32)" \
  FRONTEND_ORIGINS="http://127.0.0.1:3000" npm start
```

Keep that terminal running and use a second terminal from the repository root:

```bash
cd frontend
npm ci --ignore-scripts
VITE_API_URL=http://127.0.0.1:5000 npm run dev -- --host 127.0.0.1 --port 3000
```

Open http://127.0.0.1:3000 and use the passwords you supplied:

| Role | Sign-in identifier |
|---|---|
| Admin | `demo-admin-01@example.invalid` |
| Teacher | `demo-teacher-01@example.invalid` |
| Student | Name: `Demo Student 001`, roll number `1001` |

The demo does not enable live payments. Simulated receipts are explicitly marked as simulations; no external payment call is made. Student fee calculations use the same server-owned fee quote logic as the real application. No password/token is written to source code.

## Verify and repeat

- `/livez` should return JSON status alive; `/healthz` should return ready for the local DB.
- Admin sees 100 students across pages, 50 teachers, 50 subject records, 10 programmes, 50 notices and service requests. Fees are grouped by programme.
- Teacher sees only their assigned class roster (10 students) and subject.
- Student sees their own 40 attendance records, 5 exam results, study guidance for 5 assigned subjects, and a simulated paid semester 1 receipt.
- The script accepts only a literal loopback MongoDB URI with a fresh database named `college_demo_` followed by 12–64 lowercase hexadecimal characters, rejects production/hosted execution, and requires opt-in.
- If rerun against the same completed seed, it returns counts and sign-in identifiers without overwriting records or passwords. Password prompts on a repeat run do **not** reset existing credentials. If a new seed failed partway through, create a new disposable database name; the script never erases or repairs interrupted data automatically.
- If the target already contains other collections and lacks a valid demo manifest, the script refuses to write. No automatic drop or delete is used. Keep the MongoDB process bound to loopback and do not upload the database or expose it to the network.

To repeat from scratch, choose a fresh shell variable with a new random demo database name. Use separate local credentials again and repeat the setup. The app does not yet offer a hosted public demo tenant; do not point the seed tooling at production to simulate one.

## QA and CI

Run `npm test` in `server` for configuration guards and existing backend tests. With a local disposable MongoDB process already running, run the full seed + live HTTP integration:

```bash
COLLEGE_DISPOSABLE_TEST=yes \
  COLLEGE_DEMO_TEST_URI="mongodb://127.0.0.1:27017/college_demo_$(openssl rand -hex 10)" \
  node --test test/demo-seed-real-mongo.integration.js
```

The integration uses randomly generated fixture passwords, rejects pre-existing/partial databases, checks the exact record counts and referential integrity, reruns the seed without overwriting credentials, signs in through the actual role APIs, checks the populated paginated dashboard, teachers' roster boundaries, own student study support and simulated fee receipt, and verifies restricted requests are denied. The existing CI MongoDB test job also runs this test against a distinct disposable namespace.


## Read-only snapshot for a future public demo viewer

Generate a portable display-only JSON file *without connecting to MongoDB*:

```bash
cd server
node scripts/export-demo-snapshot.js > college-fictional-demo-snapshot.json
```

The snapshot provides synthetic display IDs, fictional programme/roster labels, per-subject attendance totals and marks, notices, fee schedules and simulated receipt totals. It contains no email addresses, authentication fields, passwords or hashes, internal MongoDB IDs, or quote identifiers. It is deterministic and does not even compute account hashes. It does not create a public account, authenticate to an API, grant administrative permissions, or make any real payment. A future public demo viewer must use display-only data or separately isolated infrastructure, never production credentials.

### Initial verification evidence — 1 January 2027

- Node.js 24.24.0/npm 11.21.3 and the official MongoDB Community 7.0.24 archive (SHA-256 verified).
- Backend unit suite: 26 passed, including three seed/export tests.
- Actual disposable MongoDB seed + HTTP dashboard integration: 1 passed (31.7 seconds in the final seed/export recheck). Verified all initial counts, 200 distinct account hashes, unchanged marker on an interrupted seed, untouched separate pre-existing sentinel, safe repeated seed, and role-scoped dashboard/API sign-ins.
- Generated sanitized snapshot: 194,766 bytes, SHA-256 `bedf38457920da95bdf43c51ef4406a9922251b2c676c537f1f7700ce95716f9`. Repeated generation produced identical objects; no credential, authentication or internal-ID fields.
- No live DB mutation, public demo deployment or hosted user account was attempted.
