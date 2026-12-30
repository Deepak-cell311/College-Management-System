# 📘 College Management System

A comprehensive College Management System built using the **MERN (MongoDB, Express, React, Node.js)** stack. This system is designed to streamline college administration processes, providing individual dashboards for admins, teachers, and students. It enables efficient management of college resources, attendance, fees, subjects, and more.
![_- visual selection](https://github.com/user-attachments/assets/56a912f9-db89-4490-9883-fb11b0e1b36a)

### Performance
<img width="1110" height="203" alt="image" src="https://github.com/user-attachments/assets/6f8d0d7a-ac24-45bf-b003-b424579e32b0" />

## 🎯 Project Overview

This College Management System is developed to assist college administrators in managing daily operations effectively. Each user role has access to specific features that enhance communication, resource management, and the overall educational experience.

---

## 🛠️ Key Features

### Admin Dashboard
- **User Management**: Create, update, and delete user accounts for students, teachers, and staff.
- **Subject Management**: Manage subject information and assign subjects to teachers.
- **Fee Management**: Track and manage fee payments from students.
- **Attendance Tracking**: Monitor attendance records for both students and teachers.

### Teacher Dashboard
- **Class Management**: View assigned classes, manage student attendance, and record session details.
- **Attendance Management**: Track daily attendance of students in assigned classes.
- **Performance Monitoring**: Access student progress and performance data.

### Student Dashboard
- **Profile Overview**: View personal details, class schedule, and assigned subjects.
- **Attendance and Fee Details**: Track attendance records and check fee payment status.
- **Class Resources**: Access materials and announcements related to their enrolled subjects.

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

**Source:** this README describes the pending security/reliability candidate, not proof of production deployment. The public main branch may be older. Review [current pull request #2](https://github.com/Deepak-cell311/College-Management-System/pull/2).

Prerequisites: Git, Node.js 24.24.0/npm 11, and an isolated local MongoDB 7 (7.0.24 used in QA). No Redis dependency or payment keys are needed.

```bash
git clone https://github.com/Deepak-cell311/College-Management-System.git
cd College-Management-System
git switch fix/admin-destructive-route-auth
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

To demonstrate with fictional accounts without creating actual college records, use the exact disposable browser fixture in [frontend migration QA](docs/frontend-modernization-qa.md). It serves the compiled UI and real API together on port 5000 and seeds a new loopback database. It must never be pointed at an existing college DB.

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

A repository-level license file is not present in this candidate. Confirm licensing with the project owner before redistribution.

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
The pending security candidate requires separate signed student/teacher/admin sessions. Administrators enroll student/teacher accounts from Admin Home; student access is scoped to their own records and class, and teachers mark attendance for their assigned subject and class only. Real online payments are disabled while a reconciled billing flow is unfinished. For exact local setup, verification, known limitations and deployment gates, see [Role-boundary QA](docs/member-role-qa.md). This is not a claim that the production host runs the candidate.

### AI study support (candidate)
Students can view their own recorded attendance sample and personalized study suggestions from a locally fitted, fictional-example classifier. No paid AI API, student-data training, grade prediction or automated academic decisions. [Model, sample limits, local evaluation and QA](docs/ai-study-support.md).

### Practice fee ledger (candidate)
Signed-in students can record and review a persistent **simulated** fee snapshot for each semester from their current course. The server computes INR values; repeated and concurrent requests return the original unique record. Real payments remain disabled. [API, data model, limitations and QA](docs/demo-fee-ledger-qa.md).

### API production readiness and security
The pending release candidate validates startup configuration and database readiness, bounds authenticated profile image uploads, and uses a fixed backend dependency graph. The backend and current Vite frontend dependency audits are clear as of the documented scans; this is not a security certification. The prior CRA graph had 77 known findings. See [production readiness, exact setup, QA and deployment gates](docs/production-readiness-qa.md). This candidate is not yet deployed to production.

### Credential safety (beta)
Sign-in now rejects passwords beyond bcrypt's 72 UTF-8-byte boundary. New student/teacher credentials and administrator-issued student resets require 12 characters minimum, up to 72 bytes. One-hour signed tokens are tied to the current stored credential, so users with a changed password or tokens from before this upgrade need to sign in again. Login limiting is process-local, not a distributed production abuse control. See [credential security QA](docs/credential-security-qa.md) for actual test results, enrollment/API scope and coordinated release requirements.
