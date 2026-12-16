import { expect, test } from './fixtures';
import { confirmDialog, dialog, goTo, row } from './helpers';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await goTo(page, 'Deals');
});

test('add a deal: required fields, stage sets the probability, contacts follow the organization', async ({ page }) => {
  await page.getByRole('button', { name: 'Add deal' }).first().click();
  const form = dialog(page);
  await form.getByRole('button', { name: 'Save' }).click();
  await expect(form.getByRole('alert')).toHaveText('Add a name, an organization and a value to save this deal.');

  await form.getByLabel(/^Name/).fill('Kiosk rollout');
  await form.getByLabel('Organization').selectOption('Juniper Retail Group');
  await expect(form.getByLabel('Main contact').locator('option')).toHaveText([
    'No main contact',
    'Chloe Martin',
    'Marcus Bell',
  ]);
  await form.getByLabel('Main contact').selectOption('Marcus Bell');
  await expect(form.getByLabel(/Probability/)).toHaveValue('10');
  await form.getByLabel('Stage').selectOption('Proposal');
  await expect(form.getByLabel(/Probability/)).toHaveValue('50');
  await form.getByLabel(/Value/).fill('36000');
  await form.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Deal saved')).toBeVisible();

  const added = row(page, 'Kiosk rollout');
  await expect(added).toContainText('Juniper Retail Group');
  await expect(added).toContainText('Marcus Bell');
  await expect(added).toContainText('Proposal');
  await expect(added).toContainText('$36,000 USD');
  await expect(added).toContainText('$18,000 USD');
  await page.reload();
  await expect(row(page, 'Kiosk rollout')).toBeVisible();
});

test('a late deal is marked late', async ({ page }) => {
  await expect(row(page, 'Fleet tracking upgrade').getByText('Late')).toBeVisible();
  await expect(row(page, 'Store footfall analytics').getByText('Late')).toBeVisible();
  await expect(row(page, 'Guest Wi-Fi refresh').getByText('Late')).toHaveCount(0);
  await page.getByRole('link', { name: 'Fleet tracking upgrade' }).click();
  await expect(page.getByLabel('Deal details').getByText('Late', { exact: true })).toBeVisible();
});

test('search and sort deals by value', async ({ page }) => {
  await page.getByRole('searchbox', { name: 'Search deals' }).fill('copperline');
  await expect(page.locator('tbody tr')).toHaveCount(5);
  await page.getByRole('searchbox', { name: 'Search deals' }).fill('');
  const header = page.getByRole('columnheader', { name: 'Value' });
  await header.getByRole('button').click();
  await expect(header).toHaveAttribute('aria-sort', 'ascending');
  await expect(page.locator('tbody tr').first()).toContainText('Conference AV');
  await header.getByRole('button').click();
  await expect(page.locator('tbody tr').first()).toContainText('Fleet tracking upgrade');
});

test('edit the stage on the deal page, then delete the deal', async ({ page }) => {
  await page.getByRole('link', { name: 'Developer seats renewal' }).click();
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await dialog(page).getByLabel('Stage').selectOption('Negotiation');
  await expect(dialog(page).getByLabel(/Probability/)).toHaveValue('75');
  await dialog(page).getByRole('button', { name: 'Save' }).click();
  const details = page.getByLabel('Deal details');
  await expect(details.getByText('Negotiation', { exact: true }).first()).toBeVisible();
  await expect(details).toContainText('75%');
  await expect(details).toContainText('$23,250 USD');
  await expect(
    page.getByRole('list', { name: 'Timeline' }).getByText('Moved from Proposal to Negotiation'),
  ).toBeAttached();

  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(confirmDialog(page)).toContainText('Delete Developer seats renewal?');
  await confirmDialog(page).getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByRole('heading', { name: 'Deals', level: 1 })).toBeVisible();
  await expect(page.getByText('Developer seats renewal deleted')).toBeVisible();
  await expect(row(page, 'Developer seats renewal')).toHaveCount(0);
});
