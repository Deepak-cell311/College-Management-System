# AI study support — private, local student recommendations

This candidate is an educational coaching feature, not an academic risk scoring system. It does not predict a student's grades, likelihood of graduation, eligibility, discipline or formal attendance. It does not make decisions for teachers or administrators.

## What a learner sees

Sign in as a student, select **AI Study Support**, and review recommendations for your own assigned subjects. For each subject the page displays present/absent counts, a sample attendance percentage, the source dated entries and a suggested next step. Refresh recomputes against current records. If evidence is too sparse, conflicting, ambiguous or unavailable, the feature abstains instead of suggesting that a student is performing poorly. Students can review their official records separately.

## Local model

- File: `server/ml/study-support.js`. Original, manually curated fictional attendance scenarios, with 18 training examples split among three coaching actions. It fits a nearest-centroid classifier on two values: fraction present in the bounded recorded sample, fraction absent in the three most recent valid dated entries. Euclidean distance assigns an action; distance and class-margin abstention avoid forced classification.
- Classes: maintain routine; catch up on missed material; rebuild routine. These are voluntary coaching suggestions, not risk labels. No actual student data in training, no external API, no dependency on a paid AI service, no real-world model-performance claim.
- Run `cd server && node ml/study-support.js` to reproduce evaluation: 6/6 manually designed held-out scenario labels matched. This is a toy consistency benchmark, **not** an accuracy estimate on real students. More representative consensually collected data and independent evaluation would be needed for any consequential use.
- No marks used because legacy marks have no reliable denominators. No demographics, identifiers, financial data, peer comparison or automated disciplinary recommendations.

## API and security

`GET /Student/StudySupport` requires a current student session; no user or class parameters accepted. Existing HS256 role/member guard uses the signed subject, then a bounded MongoDB projection fetches only its class and a suffix of at most 1,001 stored attendance entries. The 1,001st entry detects truncation; only 1,000 are processed. Current class subjects fetched in stable order, max 50; larger catalogs return 409 rather than risk ambiguous legacy name matching. Distinct days, up to 8 per subject, within that suffix. Future/invalid states ignored; matching exact ID or unique legacy subject name; duplicate days collapse and conflicting or ambiguous-name evidence abstains. The response says it is only a recent recorded sample, not full official attendance. Older stored rows omitted from a long history and out-of-order insertions can make it incomplete. No raw passwords, another student's details or global records. No writes, no cache, no external requests.

The React screen is read-only with refresh and clear unavailable states. Student route is behind prior auth guard. Mobile navigation closes after selecting a destination; the AI screen is checked for horizontal overflow, not all mobile dashboard screens.

## Actual local QA

Node24.24/npm11.21, genuine disposable MongoDB7.0.24, local Chromium158. No production data.
- 15/15 backend tests (11 earlier admin HTTP with model doubles and 4 new model tests: synthetic holdout, distinct actions/counts, duplicate/conflict/ambiguous names, invalid/future/incomplete data).
- 11/11 real MongoDB HTTP integration cases, including new study-support role and wrong-account query denial, no stored changes, current-data refresh producing a different coaching action, distinct student records, truncation detection and abstention.
- 7/7 frontend Jest existing auth tests, strict CRA production build.
- Actual 1440x900 Chromium teacher mark attendance → student stored data → AI recommendation and refresh → prior fees/role guard; 390x844 real student login/reload, navigation to AI view and insufficient-data abstention. See `scripts/qa-member-browser.py` for reproducible local fixture flow.
- Remote CI and exact preview checked separately in PR after publication; hosted functional flow and production release are not proved by frontend build.

Use the isolated setup in [Role boundary QA](member-role-qa.md). This feature does not change schema or writes and is a companion to the existing release candidate. Keep real payments disabled and do not point preview testing at real accounts or live data. Remaining deployment and recovery gates remain in force.
