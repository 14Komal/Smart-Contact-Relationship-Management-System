# Testing

```bash
cd backend
npm test
npm run build

cd ../frontend
npm run build
```

Use an isolated MongoDB database for integration tests. Do not run seed or destructive tests against production data.

The backend integration test defaults to `mongodb://127.0.0.1:27017/connectiq_test`; set
`MONGODB_TEST_URI` to use another isolated database. It removes only the test users and
records it creates.

Run the browser workflow tests with:

```bash
cd frontend
npx playwright install chromium
npm run test:e2e
```

The browser suite starts the API on port 5051 and the frontend on port 4175, using the
separate `connectiq_e2e` MongoDB database. MongoDB must be running locally.
