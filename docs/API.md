# API

Base: `/api/v1`

## Authentication

- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/logout`
- `POST /auth/refresh`
- `POST /auth/forgot-password`
- `POST /auth/reset-password`
- `GET /auth/me`

## Core resources

- Contacts: CRUD, favorite, archive, restore, bulk operations, merge
- Interactions: CRUD
- Reminders: CRUD, complete, snooze
- Groups and tags: CRUD
- Dashboard, analytics, recommendations, notifications, calendar, search
- `GET /export/contacts`
- `POST /ai/assistant`
- `GET /admin/users`

Health: `GET /api/health` and readiness: `GET /api/ready`.
