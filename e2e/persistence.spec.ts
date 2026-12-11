import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { E2E_DB } from '../playwright.config';
import { expect, test } from './fixtures';
import { dialog, goTo, row } from './helpers';

const ROOT = path.resolve(__dirname, '..');
const REAL_DB = path.join(ROOT, 'data', 'accountable.db');

function stat(file: string) {
  return fs.existsSync(file) ? fs.statSync(file).mtimeMs : null;
}

async function addOrganization(page: import('@playwright/test').Page, name: string) {
  await page.goto('/');
  await goTo(page, 'Organizations');
  await page.getByRole('button', { name: 'Add organization' }).first().click();
  await dialog(page).getByLabel(/^Name/).fill(name);
  await dialog(page).getByRole('button', { name: 'Save' }).click();
  await expect(row(page, name)).toBeVisible();
}

test('the tests use their own database, never data/accountable.db', async () => {
  expect(path.resolve(E2E_DB)).not.toBe(path.resolve(REAL_DB));
  expect(fs.existsSync(E2E_DB)).toBe(true);
});

test('a freshly started backend still has the changes', async ({ page }) => {
  const before = stat(REAL_DB);
  await addOrganization(page, 'Persisted Partners');

  // Start a second, brand-new backend on the same database file and ask it.
  const port = 8767;
  const server = spawn('uv', ['run', 'uvicorn', 'backend.app.main:create_app', '--factory', '--port', String(port)], {
    cwd: ROOT,
    env: { ...process.env, ACCOUNTABLE_DB: E2E_DB },
    stdio: 'ignore',
  });
  try {
    let names: string[] = [];
    await expect
      .poll(
        async () => {
          try {
            const res = await fetch(`http://127.0.0.1:${port}/api/organizations`);
            names = ((await res.json()) as { name: string }[]).map((o) => o.name);
            return names.includes('Persisted Partners');
          } catch {
            return false;
          }
        },
        { timeout: 30_000 },
      )
      .toBe(true);
  } finally {
    server.kill();
  }
  expect(stat(REAL_DB)).toBe(before);
});

test('running the reset puts the sample data back', async ({ page }) => {
  await addOrganization(page, 'Temporary Trading');
  await page.getByRole('button', { name: 'Delete Saltmarsh Hotels' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
  await expect(row(page, 'Saltmarsh Hotels')).toHaveCount(0);

  // The same command as `npm run seed`, pointed at the test database.
  const output = execFileSync('uv', ['run', 'python', '-m', 'backend.app.seed'], {
    cwd: ROOT,
    env: { ...process.env, ACCOUNTABLE_DB: E2E_DB },
    encoding: 'utf8',
  });
  expect(output).toContain('to the sample data');

  await page.reload();
  await expect(row(page, 'Saltmarsh Hotels')).toBeVisible();
  await expect(row(page, 'Temporary Trading')).toHaveCount(0);
  await expect(page.locator('tbody tr')).toHaveCount(6);
});
