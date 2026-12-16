import { expect, test } from './fixtures';
import { dialog, goTo, isoDays, shortDate } from './helpers';

const funnelRow = (page: import('@playwright/test').Page, stage: string) =>
  page.getByRole('list', { name: 'Sales funnel' }).getByRole('listitem').filter({ hasText: stage });

test('the figures match the sample data', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('kpi-open-pipeline')).toHaveText('$303,000 USD');
  await expect(page.getByTestId('kpi-expected-revenue')).toHaveText('$150,875 USD');
  await expect(page.getByTestId('kpi-revenue-won')).toHaveText('$235,800 USD');
  await expect(page.getByTestId('kpi-deals-won')).toHaveText('13');
  await expect(page.getByText('76% win rate · 4 lost')).toBeVisible();
  await expect(page.getByText('8 open deals · 2 late')).toBeVisible();

  await expect(funnelRow(page, 'New')).toContainText('$617,800 USD');
  await expect(funnelRow(page, 'New')).toContainText('25 deals');
  await expect(funnelRow(page, 'Won')).toContainText('$235,800 USD');
  await expect(funnelRow(page, 'Won')).toContainText('13 deals');

  await expect(page.getByRole('img', { name: /^Revenue won by month/ })).toBeVisible();
  await expect(page.getByRole('img', { name: /^Deals won and lost by month/ })).toBeVisible();
  await expect(page.getByRole('list', { name: 'Follow-ups' }).getByText('Overdue')).toHaveCount(3);
  await expect(page.getByRole('list', { name: 'Recent activity' }).getByRole('listitem')).toHaveCount(10);
});

test('marking a deal Won updates revenue won, deals won and the funnel', async ({ page }) => {
  await page.goto('/deals');
  await page.getByRole('link', { name: 'Guest Wi-Fi refresh' }).click();
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await dialog(page).getByLabel('Stage').selectOption('Won');
  await dialog(page).getByRole('button', { name: 'Save' }).click();
  await expect(dialog(page)).toBeHidden();

  await goTo(page, 'Dashboard');
  await expect(page.getByTestId('kpi-revenue-won')).toHaveText('$258,800 USD');
  await expect(page.getByTestId('kpi-deals-won')).toHaveText('14');
  await expect(page.getByTestId('kpi-open-pipeline')).toHaveText('$280,000 USD');
  await expect(funnelRow(page, 'Won')).toContainText('$258,800 USD');
  await expect(funnelRow(page, 'Won')).toContainText('14 deals');
  const recent = page.getByRole('list', { name: 'Recent activity' }).getByRole('listitem').first();
  await expect(recent).toContainText('Guest Wi-Fi refresh');
});

test('a new overdue follow-up shows on the dashboard', async ({ page }) => {
  const due = isoDays(-2);
  await page.goto('/contacts');
  await page.getByRole('link', { name: 'Nora Quinn' }).click();
  const form = page.getByRole('form', { name: 'Log activity' });
  await form.getByLabel(/What happened/).fill('Nora wanted the clinic case study.');
  await form.getByLabel('Follow-up date').fill(due);
  await form.getByRole('button', { name: 'Log activity' }).click();
  await expect(page.getByRole('list', { name: 'Timeline' })).toContainText('Nora wanted the clinic case study.');

  await goTo(page, 'Dashboard');
  const item = page
    .getByRole('list', { name: 'Follow-ups' })
    .getByRole('listitem')
    .filter({ hasText: 'Nora wanted the clinic case study.' });
  await expect(item.getByText('Overdue')).toBeVisible();
  await expect(item).toContainText(shortDate(due));
  await expect(item.getByRole('link', { name: 'Nora Quinn' })).toBeVisible();
  await expect(page.getByText(/4 overdue · 4 in the next 14 days/)).toBeVisible();
});
