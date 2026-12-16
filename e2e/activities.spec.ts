import { expect, test } from './fixtures';
import { confirmDialog, dialog, goTo, isoDays, shortDate } from './helpers';

test('log a call with a follow-up on a deal, see it everywhere, then mark it done', async ({ page }) => {
  const followUp = isoDays(3);
  await page.goto('/deals');
  await page.getByRole('link', { name: 'Guest Wi-Fi refresh' }).click();

  const form = page.getByRole('form', { name: 'Log activity' });
  await form.getByRole('button', { name: 'Log activity' }).click();
  await expect(form.getByRole('alert')).toBeVisible();
  await form.getByText('Call', { exact: true }).click();
  await form.getByLabel(/What happened/).fill('Agreed the install weekends with Ravi.');
  await form.getByLabel('Follow-up date').fill(followUp);
  await form.getByRole('button', { name: 'Log activity' }).click();
  await expect(form.getByLabel(/What happened/)).toHaveValue('');

  const timeline = page.getByRole('list', { name: 'Timeline' });
  const entry = timeline.getByRole('listitem').first();
  await expect(entry).toContainText('Agreed the install weekends with Ravi.');
  await expect(entry).toContainText(`Follow up ${shortDate(followUp)}`);
  await expect(entry.getByText('Call')).toBeAttached();

  // The deal's main contact sees it too, tagged with the deal (A-1).
  await page.getByLabel('Deal details').getByRole('link', { name: 'Ravi Menon' }).click();
  await expect(page.getByRole('heading', { name: 'Ravi Menon', level: 1 })).toBeVisible();
  const contactEntry = page.getByRole('list', { name: 'Timeline' }).getByRole('listitem').first();
  await expect(contactEntry).toContainText('Agreed the install weekends with Ravi.');
  await expect(contactEntry.getByRole('link', { name: 'Guest Wi-Fi refresh' })).toBeVisible();

  // On the dashboard as upcoming; ticking it done takes it off (A-2, DB-5).
  await goTo(page, 'Dashboard');
  const followUps = page.getByRole('list', { name: 'Follow-ups' });
  const item = followUps.getByRole('listitem').filter({ hasText: 'Agreed the install weekends with Ravi.' });
  await expect(item).toContainText(shortDate(followUp));
  await expect(item.getByText('Overdue')).toHaveCount(0);
  await item.getByRole('checkbox').click();
  await expect(item).toHaveCount(0);
  await expect(page.getByText(/3 overdue · 4 in the next 14 days/)).toBeVisible();
});

test('edit and delete an activity; stage changes cannot be edited', async ({ page }) => {
  await page.goto('/deals');
  await page.getByRole('link', { name: 'Fleet tracking upgrade' }).click();
  const timeline = page.getByRole('list', { name: 'Timeline' });

  await page.getByRole('button', { name: 'Edit "Walked Dana through the van install plan."' }).click();
  await dialog(page)
    .getByLabel(/What happened/)
    .fill('Walked Dana through the van install plan and the training days.');
  await dialog(page).getByRole('button', { name: 'Save' }).click();
  await expect(timeline).toContainText('Walked Dana through the van install plan and the training days.');

  await page
    .getByRole('button', { name: 'Delete "Walked Dana through the van install plan and the training days."' })
    .click();
  await expect(confirmDialog(page)).toContainText("Delete this call? This can't be undone.");
  await confirmDialog(page).getByRole('button', { name: 'Delete' }).click();
  await expect(timeline).not.toContainText('Walked Dana through');

  const change = timeline.getByRole('listitem').filter({ hasText: 'Moved from Proposal to Negotiation' });
  await expect(change).toHaveCount(1);
  await expect(change.getByRole('button')).toHaveCount(0);
});

test('a stage change appears in the timeline', async ({ page }) => {
  await page.goto('/deals');
  await page.getByRole('link', { name: 'Front desk tablets' }).click();
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await dialog(page).getByLabel('Stage').selectOption('Qualified');
  await dialog(page).getByRole('button', { name: 'Save' }).click();
  const first = page.getByRole('list', { name: 'Timeline' }).getByRole('listitem').first();
  await expect(first).toContainText('Moved from New to Qualified');
  await expect(first).toContainText('now');
});

test('a contact’s own activity can be logged from their page', async ({ page }) => {
  await page.goto('/contacts');
  await page.getByRole('link', { name: 'Jonah Reyes' }).click();
  const form = page.getByRole('form', { name: 'Log activity' });
  await form.getByText('Email', { exact: true }).click();
  await form.getByLabel(/What happened/).fill('Sent Jonah our partner terms.');
  await form.getByRole('button', { name: 'Log activity' }).click();
  await expect(page.getByRole('list', { name: 'Timeline' }).getByRole('listitem').first()).toContainText(
    'Sent Jonah our partner terms.',
  );
});
