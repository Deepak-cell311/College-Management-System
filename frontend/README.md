# College frontend

React 18, Vite 8, React Router 7 and Tailwind CSS. See the [root README](../README.md) for the backend and isolated account fixture.

- Node.js 24.24.0 and npm 11: npm ci --ignore-scripts
- Local development: VITE_API_URL=http://127.0.0.1:5000 npm start. Open http://127.0.0.1:3000.
- Tests: npm test (Vitest, one run).
- Lint: npm run lint (no warnings accepted).
- Build: npm run build; output in build/.
- Preview build: npm run preview.

Only the validated public VITE_API_URL is included in the browser bundle; legacy REACT_APP_API_URL is accepted if the new name is absent. Use a local loopback API for tests or an exact HTTPS API origin for the real host. Do not store payment/JWT/database/Cloudinary keys in frontend .env. Public registration is administrator-managed; no public credential collection.

[Fresh migration verification and remaining production gates](../docs/frontend-modernization-qa.md).
