import type { Locator, Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { dialog, goTo, row } from './helpers';

const columnOf = (page: Page, stage: string) => page.getByTestId(`column-${stage}`);
const card = (scope: Page | Locator, name: string) => scope.getByTestId('deal-card').filter({ hasText: name });
const cardNames = (column: Locator) =>
  column.getByTestId('deal-card').evaluateAll((cards) => cards.map((c) => c.querySelector('a')?.textContent ?? ''));

/** Drag with the mouse, in small steps as a person would, to a point inside `target`. */
async function drag(page: Page, source: Locator, target: Locator, at: 'top' | 'bottom' = 'bottom') {
  const from = (await source.boundingBox())!;
  const to = (await target.boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(from.x + from.width / 2 + 8, from.y + from.height / 2 + 8, { steps: 4 });
  const y = at === 'top' ? to.y + 8 : to.y + to.height - 30;
  await page.mouse.move(to.x + to.width / 2, y, { steps: 20 });
  await page.waitForTimeout(150);
  await page.mouse.up();
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await goTo(page, 'Pipeline');
});

test('drag to another column changes the stage and probability, and totals change straight away', async ({ page }) => {
  await expect(page.getByTestId('board-expected')).toHaveText('$150,875 USD');
  await drag(page, card(page, 'Warehouse sensors pilot'), columnOf(page, 'proposal'));

  await expect(card(columnOf(page, 'proposal'), 'Warehouse sensors pilot')).toBeVisible();
  await expect(columnOf(page, 'new').getByTestId('column-count')).toHaveText('1');
  await expect(columnOf(page, 'proposal').getByTestId('column-count')).toHaveText('3');
  await expect(page.getByTestId('board-expected')).toHaveText('$158,075 USD');
  await expect(page.getByTestId('board-open-count')).toHaveText('8');

  await goTo(page, 'Deals');
  const moved = row(page, 'Warehouse sensors pilot');
  await expect(moved).toContainText('Proposal');
  await expect(moved).toContainText('50%');
});

test('dragging into Won takes it off the open totals and puts it top of Won', async ({ page }) => {
  await drag(page, card(page, 'Guest Wi-Fi refresh'), columnOf(page, 'won'));
  await expect(page.getByTestId('board-open-count')).toHaveText('7');
  await expect(page.getByTestId('board-open-value')).toHaveText('$280,000 USD');
  const won = columnOf(page, 'won');
  await expect(won.getByTestId('column-count')).toHaveText('14');
  expect((await cardNames(won))[0]).toBe('Guest Wi-Fi refresh');
});

test('a slow drag back and forth across every column stays steady, and Escape cancels it', async ({ page }) => {
  const from = (await card(page, 'Clinic scheduling rollout').boundingBox())!;
  const board = (await page.getByTestId('column-new').boundingBox())!;
  const last = (await columnOf(page, 'lost').boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + 30);
  await page.mouse.down();
  for (const x of [
    last.x + last.width / 2,
    board.x + 40,
    from.x + from.width + 20,
    from.x + from.width - 20,
    from.x + from.width + 20,
  ]) {
    await page.mouse.move(x, from.y + 60, { steps: 40 });
    await page.waitForTimeout(150);
  }
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await expect(card(columnOf(page, 'qualified'), 'Clinic scheduling rollout')).toBeVisible();
  await expect(page.getByTestId('board-expected')).toHaveText('$150,875 USD');
});

test('a drop higher in a column stays after a reload', async ({ page }) => {
  const column = columnOf(page, 'new');
  expect(await cardNames(column)).toEqual(['Warehouse sensors pilot', 'Front desk tablets']);
  await drag(page, card(page, 'Front desk tablets'), card(page, 'Warehouse sensors pilot'), 'top');
  await expect.poll(() => cardNames(column)).toEqual(['Front desk tablets', 'Warehouse sensors pilot']);
  await page.waitForLoadState('networkidle');
  await page.reload();
  await expect.poll(() => cardNames(columnOf(page, 'new'))).toEqual(['Front desk tablets', 'Warehouse sensors pilot']);
});

test('move a card with the keyboard', async ({ page }) => {
  const target = card(page, 'Front desk tablets');
  const announced = page.getByRole('status').filter({ hasText: 'Front desk tablets' });
  await target.focus();
  await page.keyboard.press('Space');
  await expect(announced).toHaveText(/Picked up Front desk tablets|over New/);
  await page.keyboard.press('ArrowRight');
  await expect(announced).toHaveText(/over Qualified/);
  await page.keyboard.press('Space');
  await expect(announced).toHaveText(/dropped in Qualified/);
  await expect(card(columnOf(page, 'qualified'), 'Front desk tablets')).toBeVisible();
  await expect(columnOf(page, 'qualified').getByTestId('column-count')).toHaveText('3');
  await page.waitForLoadState('networkidle');
  await page.reload();
  await expect(card(columnOf(page, 'qualified'), 'Front desk tablets')).toBeVisible();
});

test('"Add deal" in a column starts at that stage', async ({ page }) => {
  await page.getByRole('button', { name: 'Add deal to Negotiation' }).click();
  await expect(dialog(page).getByLabel('Stage')).toHaveValue('negotiation');
  await expect(dialog(page).getByLabel(/Probability/)).toHaveValue('75');
  await dialog(page).getByLabel(/^Name/).fill('Lobby screens');
  await dialog(page).getByLabel('Organization').selectOption('Saltmarsh Hotels');
  await dialog(page).getByLabel(/Value/).fill('12000');
  await dialog(page).getByRole('button', { name: 'Save' }).click();
  const column = columnOf(page, 'negotiation');
  await expect
    .poll(() => cardNames(column))
    .toEqual(['Lobby screens', 'Fleet tracking upgrade', 'Guest Wi-Fi refresh']);
});

test('Won shows its latest 4, its totals cover all of them, and "Show all" reveals the rest', async ({ page }) => {
  const won = columnOf(page, 'won');
  await expect(won.getByTestId('deal-card')).toHaveCount(4);
  await expect(won.getByTestId('column-count')).toHaveText('13');
  await expect(won.getByTestId('column-value')).toHaveText('$236k');
  await won.getByRole('button', { name: 'Show all 13' }).click();
  await expect(won.getByTestId('deal-card')).toHaveCount(13);
  await won.getByRole('button', { name: 'Show fewer' }).click();
  await expect(won.getByTestId('deal-card')).toHaveCount(4);
  await expect(columnOf(page, 'lost').getByTestId('deal-card')).toHaveCount(4);
});

test('late deals are marked on their cards', async ({ page }) => {
  await expect(card(page, 'Fleet tracking upgrade').getByText('Late')).toBeVisible();
  await expect(card(page, 'Guest Wi-Fi refresh').getByText('Late')).toHaveCount(0);
});
