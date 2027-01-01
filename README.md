# 📘 College Management System

A role-based College Management System using **MongoDB, Express, React, Vite and Node.js**. It includes administrator, teacher and student workspaces, class-scoped attendance, local AI study support and a simulated fee ledger. This is a portfolio/demo application; do not use real student records until deployment, recovery and privacy controls are independently validated.
![_- visual selection](https://github.com/user-attachments/assets/56a912f9-db89-4490-9883-fb11b0e1b36a)

### Performance
<img width="1110" height="203" alt="image" src="https://github.com/user-attachments/assets/6f8d0d7a-ac24-45bf-b003-b424579e32b0" />

## 🎯 Project Overview

This College Management System is developed to assist college administrators in managing daily operations effectively. Each user role has access to specific features that enhance communication, resource management, and the overall educational experience.

---

## 🛠️ Key Features

### Admin Dashboard
- Administrator-managed student and teacher enrollment, class/subject management and signed access control.
- Administrator-managed student password reset screen with an explicit identity check and matching masked fields (PR #6).
- Candidate: student support desk, with role-scoped incoming requests, status filters, pagination and a recorded office response.
- Class and attendance management with authorization checks. Real fee collection is disabled.

### Teacher Dashboard
- **Class Management**: View assigned classes, manage student attendance, and record session details.
- **Attendance Management**: Track daily attendance of students in assigned classes.
- View assigned class records and attendance within the permitted scope.
- Candidate: account-backed personal timetable with versioned saves (not an official institutional schedule).

### Student Dashboard
- **Profile Overview**: View personal details and assigned subjects.
- Own attendance records and AI Study Assistant with advisory suggestions from an original local fictional-example classifier.
- Simulated semester fee snapshots and duplicate-safe receipts; no real payments.
- Candidate: submit and track own college-office support requests, without exposing other students’ records or sending external messages.

---

## 💻 Tech Stack

- **Frontend**: React 18, Vite 8, React Router 7, Redux/Context, Tailwind CSS; Vitest + ESLint
- **Backend**: Node.js and Express.js (REST API architecture)
- **Database**: MongoDB (with Mongoose ORM for schema management)
- **Additional Libraries**:
  - **JWT**: For secure user authentication
  - **Bcrypt**: For password hashing

---

## 🚀 Getting Started

**Release status (1 January 2027):** main `8b89d163847bb84082cf3aefb22eebeed30b2f74` is Vercel production READY. [PR #5](https://github.com/Deepak-cell311/College-Management-System/pull/5) shipped the responsive read-only [fictional demo](https://college-management-system-nine.vercel.app/demo); [PR #6](https://github.com/Deepak-cell311/College-Management-System/pull/6) shipped the administrator-managed student reset UI. Render /healthz returned ready after the owner corrected the short JWT signing secret, and again on 1 January at 12:05 IST. Real hosted role login is still not independently verified. [Draft PR #7](https://github.com/Deepak-cell311/College-Management-System/pull/7) stages personal teacher plans and the support desk; it is not a live feature release. Recovery/configuration and coordinated backend-first rollout remain required.

Prerequisites: Git, Node.js 24.24.0/npm 11, and an isolated local MongoDB 7 (7.0.24 used in QA). No Redis dependency or payment keys are needed.

```bash
git clone https://github.com/Deepak-cell311/College-Management-System.git
cd College-Management-System
git switch main
cd server
npm ci --ignore-scripts
npm test
export MONGO_URL='mongodb://127.0.0.1:27029/college_local'
export JWT_SECRET="$(openssl rand -hex 40)"
export NODE_ENV=development HOST=127.0.0.1 PORT=5000
export FRONTEND_ORIGINS='http://localhost:3000,http://127.0.0.1:3000'
npm start
```

Use an already running isolated MongoDB on the example port. Never reuse a production database or share a signing secret. The API should return HTTP 200 from /healthz when the database is ready.

In a second terminal, from the repository root:

```bash
cd frontend
npm ci --ignore-scripts
VITE_API_URL=http://127.0.0.1:5000 npm start
# Visit http://127.0.0.1:3000
```

For PowerShell, set the same environment variables using $env:NAME="value"; generate a private JWT secret with Node's crypto.randomBytes. Do not paste the generated value in chat or a public file. Windows and Docker execution are not verified in this slice.

The browser's only configured public API value is VITE_API_URL (legacy REACT_APP_API_URL is accepted for compatibility). Real hosted use must specify the intended HTTPS origin; HTTP is allowed only on loopback. An empty database does not have any login accounts. The public registration page explains administrator-managed enrollment and does not collect credentials.

### Local demo: administrator and student test logins

The verified fictional fixture is for localhost only, not a hosted account provisioner. Stop any other service on port 5000. With a local MongoDB process running on port 27029, from the cloned repository root in Bash:

```bash
cd frontend
npm ci --ignore-scripts
VITE_API_URL=http://127.0.0.1:5000 npm run build
cd ../server
npm ci --ignore-scripts
COLLEGE_DISPOSABLE_TEST=yes COLLEGE_QA_MONGO="mongodb://127.0.0.1:27029/college_qa_$(openssl rand -hex 8)" node test/browser-fixture.js
```

Wait for `QA_READY`, then visit http://127.0.0.1:5000 and choose the appropriate role login. The fixture requires a fresh loopback database and seeds only fictional data.

| Role | Login fields | Fixture password |
| --- | --- | --- |
| Admin | admin@example.invalid | fictional-qa-pass |
| Student | Name: Fictional One; Roll number: 101 | fictional-qa-pass |

These deliberately public fixture values must **never** be provisioned on a shared/production database. Hosted demonstration accounts need separately provisioned, private, unique credentials and an isolated synthetic database. No working hosted account is asserted. Stop the fixture after use. See [frontend modernization QA](docs/frontend-modernization-qa.md) and the [actual fixture](server/test/browser-fixture.js).

```bash
# frontend
npm test
VITE_API_URL=http://127.0.0.1:5000 npm run build
npm audit --audit-level=moderate
```

The production-style static Vite build is in frontend/build; npm run build enforces zero ESLint warnings. npm run preview serves it locally. The repository supplies a local-only Compose configuration; the frontend and backend port mappings bind loopback. Actual candidate Docker execution remains pending.

## 📁 Project Structure

```text
server/
  index.js                 Express startup, API routes, health and shutdown
  controllers/             Role-scoped application behavior
  models/                  MongoDB schemas
  routes/                  Role-specific HTTP endpoints
  lib/                     Authorization, bounded uploads etc.
  ml/                      Original fictional-data study support model
  test/                    Unit and disposable Mongo/HTTP tests
frontend/
  index.html               Vite web entry
  src/App.jsx              Router + role gates
  src/Pages/               Admin, Teacher, Student workspaces
  src/adminApi.js          Origin-bound administrator API client
  src/memberApi.js         Origin-bound student/teacher API clients
  vite.config.mjs          Build, test and public API origin configuration
  vercel.json              Preview/production SPA build and route settings
docs/                      Dated QA evidence and release gates
scripts/                   Disposable browser regression
```

## ⚙️ Representative API endpoints

| Method and path | Boundary |
| --- | --- |
| GET /livez, GET /healthz | Process and database readiness |
| POST /Admin/AdminLogin, /Teacher/TeacherLogin, /Student/StudentLogin | Role-specific login |
| POST /Student/StudentReg, /Teacher/TeacherReg | Administrator-only enrollment |
| GET /Student/Students, GET /Teacher/Teachers | Administrator only |
| GET /Student/ClassStudents/:id | Teacher assigned class or administrator |
| PUT /Student/StudentAttendances | Assigned teacher/subject or administrator |
| GET /Student/Student/:id | Own student or administrator |
| GET /Student/StudySupport | Current student's scoped advisory model |
| GET and POST /Fees/demo | Current student's simulated fee snapshot only |
| POST /Admin/Admin/profileImage, /Teacher/TeacherProfile, /Student/StudentProfile | Authenticated own profile image, bounded uploads |

For exact scope see the route implementations and [role-boundary QA](docs/member-role-qa.md). Real online payments are disabled.

## 🔒 Authentication and Security

- **JWT Authentication**: Secures routes and manages sessions.
- **Password Hashing**: Uses bcrypt to secure stored user passwords.
- **Role-Based Access Control**: Only allows authorized access to specific routes and data based on user roles (Admin, Teacher, Student).

---

## 🤝 Contributing

Contributions are welcome! If you have any suggestions, ideas, or improvements, please feel free to open a pull request.

1. Fork the project.
2. Create your feature branch (`git checkout -b feature/new-feature`).
3. Commit your changes (`git commit -m 'Add some feature'`).
4. Push to the branch (`git push origin feature/new-feature`).
5. Open a pull request.

---

## 📜 License

A repository-level license file is not present in the reviewed source. Confirm licensing with the project owner before redistribution.

---

## 📝 Acknowledgments

Special thanks to all the contributors and open-source projects that helped inspire and support this project.

---

### Contact

Use the GitHub repository issue tracker for project questions.

---

## Admin security update
See [Admin destructive-action security, setup and test evidence](docs/admin-security-review.md).

Historical build troubleshooting: [prior CRA remediation](docs/strict-frontend-build.md). Current build: [Vite migration evidence](docs/frontend-modernization-qa.md).

### Role-boundary candidate and QA
The merged source requires separate signed student/teacher/admin sessions. Administrators enroll student/teacher accounts from Admin Home; student access is scoped to their own records and class, and teachers mark attendance for their assigned subject and class only. Real online payments are disabled while a reconciled billing flow is unfinished. For exact local setup, verification, known limitations and deployment gates, see [Role-boundary QA](docs/member-role-qa.md). The hosted frontend is deployed; the backend's liveness and MongoDB readiness were independently verified on 1 January 2027. Actual hosted account sign-in remains separate from disposable local workflow verification.

### AI study support
Students can view their own recorded attendance sample and personalized study suggestions from a locally fitted, fictional-example classifier. No paid AI API, student-data training, grade prediction or automated academic decisions. [Model, sample limits, local evaluation and QA](docs/ai-study-support.md).

### Practice fee ledger
Signed-in students can record and review a persistent **simulated** fee snapshot for each semester from their current course. The server computes INR values; repeated and concurrent requests return the original unique record. Real payments remain disabled. [API, data model, limitations and QA](docs/demo-fee-ledger-qa.md).

### API production readiness and security
The merged backend source validates startup configuration and database readiness, bounds authenticated profile image uploads, and uses a fixed backend dependency graph. The backend and current Vite frontend dependency audits are clear as of the documented scans; this is not a security certification. The prior CRA graph had 77 known findings. See [production readiness, exact setup, QA and deployment gates](docs/production-readiness-qa.md). Production liveness and database readiness were verified on 1 January 2027; production backup/restore and actual account sign-in have not been independently verified.

### Credential safety (beta)
Sign-in now rejects passwords beyond bcrypt's 72 UTF-8-byte boundary. New student/teacher credentials and administrator-issued student resets require 12 characters minimum, up to 72 bytes. One-hour signed tokens are tied to the current stored credential, so users with a changed password or tokens from before this upgrade need to sign in again. Login limiting is process-local, not a distributed production abuse control. See [credential security QA](docs/credential-security-qa.md) for actual test results, enrollment/API scope and coordinated release requirements.

### Render startup recovery
The 1 January hosted startup incident returned the older API after the new process exited before binding a port. See [Render startup recovery QA and configuration checklist](docs/render-startup-recovery-qa.md). The corrective slice adds bounded cold-database connection grace and redacted, actionable startup diagnostics; The deployed fix exposed the exact JWT_SECRET minimum-length error; the owner corrected the setting privately and both live health endpoints returned HTTP 200 JSON on 1 January.

### Populated fictional demo (public view and local seed)
For a realistic, disposable college database with 100 students, 50 teachers, 50 administrator records (one operator-configured login per role), and linked subjects, grades, attendance, notices, fee schedules and simulated receipts, follow [the safe demo seed guide](docs/fictional-demo-data.md). The seed never writes to the hosted/production database or overwrites existing records. Open the [public read-only demo](https://college-management-system-nine.vercel.app/demo) without an account to inspect the same sanitized fictional dataset. See [mobile workspace QA](docs/mobile-workspace-qa.md) for verified diagnostics, screenshots workflow and browser tests.

### Administrator-managed student password recovery
From Admin → All Students → select the student → Account, verify the student identity, enter and confirm a new password privately, then acknowledge that existing sessions will be invalidated. A failed connection can leave an uncertain outcome; the application does not automatically replay the reset. See [reset workflow and verification](docs/admin-student-reset-qa.md). Never publish passwords or use production records for test fixtures.

### Personal teacher timetable (release candidate)
From the teacher workspace choose Schedule. The timetable now uses the signed teacher account and MongoDB to save up to 50 weekly sessions; add, edit, delete, and refresh to retrieve the saved state. Identical day/time slots are rejected. This is a personal planning tool, not an official college-wide timetable. Conflicting edits or an unconfirmed save require a read-only refresh rather than retrying a stale write. See [implementation and QA](docs/personal-teacher-timetable-qa.md). This candidate requires coordinated backend and frontend rollout before hosted use.


### Student support desk (draft candidate)

The signed student workspace includes **Support Requests**; it shows only the current account’s requests. Submit category, bounded subject and details; a client-generated request reference allows an explicit same-request retry if the response was lost. The college office uses **Support Desk** under Admin to view paginated status-filtered requests and resolve a selected request with an explicit office response. No emails are sent. The student's history shows the resolution. Do not enter sensitive data in the portfolio demo.

- GET /SupportDesk/mine; POST /SupportDesk/mine (student only, no supplied student ID).
- GET /SupportDesk/admin?status=Open&page=1 (admin only, 20 records per page).
- PUT /SupportDesk/admin/:studentId/:id (admin only, exact revision and response).
- Separate bounded student_support_desks collection: one document/student, at most 50 retained requests. Atomic append, duplicate-safe client reference and atomic resolution revision protect concurrent saves. This does not migrate existing legacy complaints; public demo snapshot remains fictional and read-only.
- After failure, refresh first. The student can explicitly retry the same reference, and the admin can filter All to inspect a committed response. No automatic write replay and no public/production test account creation.

See [support desk QA](docs/student-support-desk-qa.md) for exact local verification and limitations. New functionality is candidate-only until coordinated production verification.
