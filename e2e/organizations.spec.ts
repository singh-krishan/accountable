import { expect, test } from './fixtures';
import { confirmDialog, dialog, goTo, row, rowNames } from './helpers';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await goTo(page, 'Organizations');
});

test('add an organization, with a required-field error first', async ({ page }) => {
  await page.getByRole('button', { name: 'Add organization' }).first().click();
  await dialog(page).getByRole('button', { name: 'Save' }).click();
  await expect(dialog(page).getByRole('alert')).toHaveText('Add a name to save this organization.');
  await expect(dialog(page).getByText('Name is required.')).toBeVisible();

  await dialog(page).getByLabel('Name').fill('Northwind Traders');
  await dialog(page).getByLabel('Industry').fill('Wholesale');
  await dialog(page).getByLabel('Website').fill('northwind.example');
  await dialog(page).getByRole('button', { name: 'Save' }).click();
  await expect(dialog(page)).toBeHidden();
  await expect(page.getByText('Organization saved')).toBeVisible();

  const added = row(page, 'Northwind Traders');
  await expect(added).toContainText('Wholesale');
  await expect(added).toContainText('northwind.example');

  await page.reload();
  await expect(row(page, 'Northwind Traders')).toBeVisible();
});

test('search as you type, ignoring case, and sort by name', async ({ page }) => {
  const table = page.getByRole('table');
  const search = page.getByRole('searchbox', { name: 'Search organizations' });
  await search.fill('HOTEL');
  expect(await rowNames(table)).toEqual(['Saltmarsh Hotels']);
  await search.fill('zzz');
  await expect(page.getByText('No organizations match “zzz”.')).toBeVisible();
  await search.fill('');

  const all = await rowNames(table);
  expect(all).toHaveLength(6);
  const nameHeader = page.getByRole('columnheader', { name: 'Name' });
  await nameHeader.getByRole('button').click();
  const first = await nameHeader.getAttribute('aria-sort');
  const sorted = await rowNames(table);
  expect(sorted).toEqual(first === 'descending' ? [...all].sort().reverse() : [...all].sort());
  await nameHeader.getByRole('button').click();
  expect(await rowNames(table)).toEqual([...sorted].reverse());
});

test('edit an organization', async ({ page }) => {
  await page.getByRole('button', { name: 'Edit Kestrel Software' }).click();
  await expect(dialog(page).getByLabel('Name')).toHaveValue('Kestrel Software');
  await dialog(page).getByLabel('Industry').fill('Developer tools');
  await dialog(page).getByRole('button', { name: 'Save' }).click();
  await expect(row(page, 'Kestrel Software')).toContainText('Developer tools');
  await page.reload();
  await expect(row(page, 'Kestrel Software')).toContainText('Developer tools');
});

test('delete an organization after a confirmation that counts what goes with it', async ({ page }) => {
  await page.getByRole('button', { name: 'Delete Alder & Finch Manufacturing' }).click();
  await expect(confirmDialog(page)).toContainText(
    "Delete Alder & Finch Manufacturing? This also deletes 3 contacts, 3 deals worth $115,000 USD and 15 activities. The deals are Plant maintenance contract, Line sensors retrofit and Quality audit tooling. This can't be undone.",
  );
  await confirmDialog(page).getByRole('button', { name: 'Cancel' }).click();
  await expect(row(page, 'Alder & Finch Manufacturing')).toBeVisible();

  await page.getByRole('button', { name: 'Delete Alder & Finch Manufacturing' }).click();
  await confirmDialog(page).getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByText('Alder & Finch Manufacturing deleted')).toBeVisible();
  await expect(row(page, 'Alder & Finch Manufacturing')).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('link', { name: 'Brightwater Health' })).toBeVisible();
  await expect(row(page, 'Alder & Finch Manufacturing')).toHaveCount(0);
});

test('an organization’s page lists its contacts and deals, and adds a contact there', async ({ page }) => {
  await page.getByRole('link', { name: 'Saltmarsh Hotels' }).click();
  await expect(page.getByRole('heading', { name: 'Saltmarsh Hotels', level: 1 })).toBeVisible();
  await expect(row(page, 'Sofia Alvarez')).toBeVisible();
  await expect(row(page, 'Guest Wi-Fi refresh')).toBeVisible();

  await page.getByRole('button', { name: 'Add contact' }).click();
  await expect(dialog(page).getByLabel('Organization')).toHaveValue(/\d+/);
  await dialog(page).getByLabel('Name').fill('Marta Ruiz');
  await dialog(page).getByRole('button', { name: 'Save' }).click();
  await expect(row(page, 'Marta Ruiz')).toBeVisible();
  await expect(page.getByText('3 people at Saltmarsh Hotels')).toBeVisible();
});
