import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end tests drive the real UI in a browser against the real API and PostgreSQL.
 * PostgreSQL must be running (see README). The config starts the backend and the UI if they are not already up.
 */
// Set E2E_BASE_URL (e.g. http://localhost:8085) to test an already running stack, such as the Docker one.
const externalUrl = process.env.E2E_BASE_URL;

export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  expect: { timeout: 7_000 },
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: externalUrl || 'http://127.0.0.1:5173',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: externalUrl ? undefined : [
    {
      command: 'mvn -q -f ../backend spring-boot:run',
      url: 'http://localhost:8090/actuator/health',
      reuseExistingServer: true,
      timeout: 180_000,
    },
    {
      command: 'npm run dev -- --host 127.0.0.1',
      url: 'http://127.0.0.1:5173',
      reuseExistingServer: true,
      timeout: 60_000,
    },
  ],
});
