import { expect, test } from './fixtures';
import { confirmDialog, dialog, goTo, row, rowNames } from './helpers';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await goTo(page, 'Contacts');
});

test('status tabs filter the list and work with search', async ({ page }) => {
  const tabs = page.getByRole('tablist', { name: 'Filter by status' });
  await expect(tabs.getByRole('tab')).toHaveText(['All 15', 'Lead 6', 'Qualified 4', 'Customer 5']);
  await tabs.getByRole('tab', { name: /Customer/ }).click();
  const table = page.getByRole('table');
  expect(await rowNames(table)).toEqual(['Dana Okafor', 'Lena Fischer', 'Marcus Bell', 'Priya Raman', 'Tom Whitaker']);
  await page.getByRole('searchbox', { name: 'Search contacts' }).fill('kestrel');
  expect(await rowNames(table)).toEqual(['Lena Fischer']);
});

test('add a contact, with a required-field error first, and open their page', async ({ page }) => {
  await page.getByRole('button', { name: 'Add contact' }).first().click();
  await dialog(page).getByRole('button', { name: 'Save' }).click();
  await expect(dialog(page).getByRole('alert')).toHaveText('Add a name to save this contact.');

  await dialog(page).getByLabel('Name').fill('Marta Ruiz');
  await dialog(page).getByLabel('Email').fill('marta@kestrel.example');
  await dialog(page).getByLabel('Job title').fill('Head of IT');
  await dialog(page).getByLabel('Status').selectOption('Qualified');
  await dialog(page).getByLabel('Organization').selectOption('Kestrel Software');
  await dialog(page).getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Contact saved')).toBeVisible();

  await page.reload();
  await row(page, 'Marta Ruiz').getByRole('link', { name: 'Marta Ruiz' }).click();
  await expect(page.getByRole('heading', { name: 'Marta Ruiz', level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Kestrel Software' })).toBeVisible();
  await expect(page.getByText('Qualified', { exact: true }).first()).toBeVisible();
});

test('a contact’s page shows their organization, deals and timeline', async ({ page }) => {
  await page.getByRole('link', { name: 'Dana Okafor' }).click();
  await expect(page.getByRole('heading', { name: 'Dana Okafor', level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Copperline Logistics' })).toBeVisible();
  for (const name of ['Warehouse sensors pilot', 'Fleet tracking upgrade', 'Dock scheduling']) {
    await expect(row(page, name)).toBeVisible();
  }
  await expect(page.getByRole('list', { name: 'Timeline' })).toContainText('Walked Dana through the van install plan.');
});

test('edit a contact and delete one from their page', async ({ page }) => {
  await page.getByRole('button', { name: 'Edit Ben Carter' }).click();
  await dialog(page).getByLabel('Status').selectOption('Customer');
  await dialog(page).getByRole('button', { name: 'Save' }).click();
  await expect(row(page, 'Ben Carter')).toContainText('Customer');

  await page.getByRole('link', { name: 'Ben Carter' }).click();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(confirmDialog(page)).toContainText("Delete Ben Carter?");
  await confirmDialog(page).getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByRole('heading', { name: 'Contacts', level: 1 })).toBeVisible();
  await expect(page.getByText('Ben Carter deleted')).toBeVisible();
  await expect(row(page, 'Ben Carter')).toHaveCount(0);
  await expect(page.getByRole('tab', { name: /All/ })).toHaveText('All 14');
});
