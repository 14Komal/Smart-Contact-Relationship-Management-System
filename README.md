# ConnectIQ

ConnectIQ is a full-stack smart contact and relationship management application for personal and professional networks.

## Features

- MongoDB-backed contacts, interactions, reminders, groups, tags, and notifications
- JWT authentication with refresh-token rotation and owner-scoped API queries
- Dashboard, analytics, global search, CSV export, calendar data, and relationship scoring
- Contact profiles, validated CSV import, and recurring follow-up reminders
- Optional rule-based AI fallback and consent-gated external AI workflow
- Responsive React interface with landing, authentication, light/dark themes, and workspace navigation
- Docker Compose, local development, seed data, and administrator bootstrap

## Quick start

```bash
# MongoDB must be available locally
cd backend
npm install
npm run seed
npm run dev

cd ../frontend
npm install
npm run dev -- --host 0.0.0.0 --port 4174
```

Demo login: `demo@example.com` / `DemoPass123!`

Add 50 synthetic contacts to an existing demo workspace:

```bash
cd backend
npm run add-dummy
```

## Current local URLs

- Frontend: http://localhost:4174
- Backend: http://localhost:5050
- Health: http://localhost:5050/api/health
- Demo seed: 60 contacts, 150+ interactions, 30 reminders

See `DEPLOYMENT.md`, `docs/ARCHITECTURE.md`, `docs/DATABASE.md`, `docs/API.md`, `docs/SECURITY.md`, and `docs/TESTING.md`.
