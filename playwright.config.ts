import { defineConfig } from '@playwright/test';
import os from 'node:os';
import path from 'node:path';

// The e2e tests get their own database and ports, so they never touch your data
// or a copy of the app you already have running.
export const E2E_DB = path.join(os.tmpdir(), 'accountable-e2e', 'accountable-e2e.db');
const API_PORT = '8765';
const WEB_PORT = '5799';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  forbidOnly: true,
  reporter: [['list']],
  timeout: 30_000,
  expect: { timeout: 7_000 },
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    channel: 'chrome',
    viewport: { width: 1440, height: 900 },
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      command: `uv run uvicorn backend.app.main:create_app --factory --port ${API_PORT}`,
      url: `http://127.0.0.1:${API_PORT}/api/health`,
      env: { ACCOUNTABLE_DB: E2E_DB, ACCOUNTABLE_ENABLE_RESET: '1' },
      reuseExistingServer: false,
      stdout: 'ignore',
      timeout: 120_000,
    },
    {
      // --bypass-lock: Vite refuses a second dev server for the same project, but this one
      // has its own port and database, so it can run beside your own copy of the app.
      command: 'npm --workspace frontend run dev -- --bypass-lock',
      url: `http://localhost:${WEB_PORT}`,
      env: { API_PORT, WEB_PORT },
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
});
