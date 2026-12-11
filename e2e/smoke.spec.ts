import { expect, test } from './fixtures';

test('the app opens on the dashboard and every section loads with sample data', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Dashboard', level: 1 })).toBeVisible();
  await expect(page.getByTestId('kpi-open-pipeline')).toHaveText('$303,000 USD');

  const nav = page.getByRole('navigation', { name: 'Main' });
  const sections: [string, string][] = [
    ['Organizations', 'Copperline Logistics'],
    ['Contacts', 'Dana Okafor'],
    ['Deals', 'Fleet tracking upgrade'],
    ['Pipeline', 'Warehouse sensors pilot'],
  ];
  for (const [name, sample] of sections) {
    await nav.getByRole('link', { name, exact: true }).click();
    await expect(page.getByRole('heading', { name, level: 1 })).toBeVisible();
    await expect(page.getByRole('link', { name: sample }).first()).toBeVisible();
  }
});
