# Deployment

The application is designed for MongoDB Atlas free-tier storage and no-cost local or hobby hosting, subject to provider eligibility.

## Local Docker

```bash
cp .env.example .env
docker compose up --build
```

MongoDB data persists in the `mongo_data` volume. Never commit `.env`.

## MongoDB Atlas

1. Create a free Atlas project and database cluster.
2. Allow only required application network ranges.
3. Create a least-privilege database user.
4. Set `MONGODB_URI` to the Atlas connection string.
5. Set strong random `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` values.

## Frontend

Build the Vite application and deploy `frontend/dist` to a static host. Set `VITE_API_URL` to the public API origin.

## Backend

Run Express as a Node service or adapt the app to a serverless entry point. Set the environment variables in `.env.example`. Configure `FRONTEND_ORIGIN` exactly to the deployed frontend origin.

For the local Node workflow:

```bash
cd backend
npm ci
npm run build
npm start
```

Reminder statuses are calculated from persisted due dates and should be recalculated when data is read. Persistent cron is not required for local or serverless usage.
