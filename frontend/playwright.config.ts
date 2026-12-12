import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:4175",
    trace: "retain-on-failure",
    ...devices["Desktop Chrome"]
  },
  webServer: [
    {
      command: "PORT=5051 MONGODB_URI=mongodb://127.0.0.1:27017/connectiq_e2e FRONTEND_ORIGIN=http://127.0.0.1:4175 npm run dev",
      cwd: "../backend",
      url: "http://127.0.0.1:5051/api/health",
      reuseExistingServer: !process.env.CI,
      timeout: 120_000
    },
    {
      command: "VITE_API_URL=http://127.0.0.1:5051 npm run dev -- --host 127.0.0.1 --port 4175 --strictPort --bypass-lock",
      cwd: ".",
      url: "http://127.0.0.1:4175",
      reuseExistingServer: !process.env.CI,
      timeout: 120_000
    }
  ]
});
