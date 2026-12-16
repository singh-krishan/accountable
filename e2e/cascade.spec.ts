import { expect, test } from './fixtures';
import { confirmDialog, goTo, row } from './helpers';

test('deleting an organization removes its contacts, deals and activities everywhere', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('kpi-open-pipeline')).toHaveText('$303,000 USD');
  await expect(page.getByRole('list', { name: 'Recent activity' })).toContainText(
    'Walked Dana through the van install plan.',
  );

  await goTo(page, 'Organizations');
  await page.getByRole('link', { name: 'Copperline Logistics' }).click();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(confirmDialog(page)).toContainText(
    "Delete Copperline Logistics? This also deletes 2 contacts, 5 deals worth $177,500 USD and 21 activities. The deals are Fleet tracking upgrade, Forklift telemetry, Route planning licences, Warehouse sensors pilot and Dock scheduling. This can't be undone.",
  );
  await confirmDialog(page).getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByRole('heading', { name: 'Organizations', level: 1 })).toBeVisible();
  await expect(row(page, 'Copperline Logistics')).toHaveCount(0);

  await goTo(page, 'Contacts');
  await expect(page.getByRole('tab', { name: /All/ })).toHaveText('All 13');
  await expect(row(page, 'Dana Okafor')).toHaveCount(0);
  await expect(row(page, 'Owen Price')).toHaveCount(0);

  await goTo(page, 'Deals');
  for (const name of [
    'Fleet tracking upgrade',
    'Warehouse sensors pilot',
    'Dock scheduling',
    'Route planning licences',
    'Forklift telemetry',
  ]) {
    await expect(row(page, name)).toHaveCount(0);
  }

  await goTo(page, 'Pipeline');
  await expect(page.getByTestId('board-open-value')).toHaveText('$197,000 USD');

  await goTo(page, 'Dashboard');
  await expect(page.getByTestId('kpi-open-pipeline')).toHaveText('$197,000 USD');
  await expect(page.getByRole('list', { name: 'Recent activity' })).not.toContainText('Walked Dana');
  await expect(page.getByRole('list', { name: 'Follow-ups' })).not.toContainText('Fleet tracking upgrade');
});
