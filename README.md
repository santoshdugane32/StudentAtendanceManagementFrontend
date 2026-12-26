# AttendEase — Frontend (React + Vite)

Web client for the AttendEase Student Attendance Management System. All browser API calls route through the Spring Boot backend (never directly to the FastAPI face-recognition service).

## Local Development

```bash
npm install
npm run dev
```

Copy `.env.example` to `.env` and set `VITE_API_BASE_URL` (defaults to `http://localhost:8081` in local development). Never place secrets, API keys, or FastAPI URLs in `VITE_*` variables.

## Scripts

- `npm run dev` — start Vite dev server
- `npm run lint` — run ESLint
- `npm run test:service` — run API/service unit tests (`node --test`)
- `npm test` — run Vitest component and configuration tests
- `npm run build` — build production bundle (requires explicit non-local `https://` `VITE_API_BASE_URL`; validated in `vite.config.js`)

## Staging & Production Deployment

See the single authoritative deployment runbook in the backend repository:

`Backend/StudentAttendenceManageSystem/docs/deployment/attendease-staging-runbook.md`
