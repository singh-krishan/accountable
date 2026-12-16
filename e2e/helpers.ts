import type { Locator, Page } from '@playwright/test';
import { expect } from './fixtures';

/** A date `days` from today, as the YYYY-MM-DD a date field takes. */
export function isoDays(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** "Dec 9" style, as the follow-up lists show dates. */
export function shortDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export async function goTo(page: Page, section: 'Dashboard' | 'Organizations' | 'Contacts' | 'Deals' | 'Pipeline') {
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: section, exact: true }).click();
  await expect(page.getByRole('heading', { name: section, level: 1 })).toBeVisible();
}

export const dialog = (page: Page) => page.getByRole('dialog');
export const confirmDialog = (page: Page) => page.getByRole('alertdialog');

/** The first column (names) of the table's rows, top to bottom. */
export async function rowNames(table: Locator): Promise<string[]> {
  return table
    .locator('tbody tr')
    .evaluateAll((rows) => rows.map((r) => r.querySelector('td')?.textContent?.trim() ?? ''));
}

/** The table row whose first cell links to `name`. */
export const row = (page: Page, name: string) =>
  page.locator('tbody tr').filter({ has: page.locator('td:first-child').getByRole('link', { name, exact: true }) });
