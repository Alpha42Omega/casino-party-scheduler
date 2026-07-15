import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
const BASE_URL = `http://localhost:${PORT}`;

export const TEST_ENV = {
  DATABASE_URL: "file:./prisma/test.db",
  AUTH_SECRET: "test-secret-only-used-for-local-e2e-runs",
  APP_URL: BASE_URL,
};

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  globalSetup: "./e2e/global-setup.ts",
  use: {
    baseURL: BASE_URL,
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npm run dev -- -p 3100",
    url: BASE_URL,
    reuseExistingServer: false,
    timeout: 60_000,
    env: TEST_ENV,
  },
});
