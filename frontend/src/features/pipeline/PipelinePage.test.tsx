import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { toast } from 'sonner';
import { STAGES } from '../../lib/stages';
import { deal } from '../../test/factories';
import { mockApi, renderWithProviders } from '../../test/utils';
import { PipelinePage } from './PipelinePage';

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

const deals = [
  deal({ id: 1, name: 'Fleet upgrade', stage: 'new', position: 0, value: 40000, probability: 10, expected: 4000 }),
  deal({ id: 2, name: 'Dock scheduling', stage: 'new', position: 1, value: 10000, probability: 10, expected: 1000 }),
  deal({
    id: 3,
    name: 'Spare parts',
    stage: 'qualified',
    position: 0,
    value: 20000,
    probability: 25,
    expected: 5000,
    contact_name: 'Dana Okafor',
    late: true,
    close_date: '2026-11-30',
  }),
  ...[4, 5, 6, 7, 8].map((id, i) =>
    deal({ id, name: `Won ${id}`, stage: 'won', position: i, value: 1000, close_date: `2026-0${i + 1}-15` }),
  ),
];

/**
 * jsdom has no layout: put each column side by side and stack its cards, so dnd-kit can measure them.
 * The drag overlay sits outside the columns, so it takes the place of the card it shows.
 */
function rectOf(el: Element): DOMRect {
  const column = el.closest<HTMLElement>('[data-testid^="column-"]');
  if (!column) {
    const href = el.querySelector('a[href^="/deals/"]')?.getAttribute('href');
    const card = href && document.querySelector(`[data-testid^="column-"] [data-deal-id="${href.slice(7)}"]`);
    return card ? rectOf(card) : new DOMRect(0, 0, 0, 0);
  }
  const x = STAGES.findIndex((s) => `column-${s.id}` === column.dataset.testid) * 300;
  if (el === column) return new DOMRect(x, 0, 280, 1000);
  const card = el.closest('[data-deal-id]');
  if (!card) return new DOMRect(x, 0, 280, 40);
  const index = [...column.querySelectorAll('[data-deal-id]')].indexOf(card);
  return new DOMRect(x + 10, 100 + index * 100, 260, 80);
}

function fakeLayout() {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    return rectOf(this);
  });
}

/**
 * Press a key on a deal's card, then let dnd-kit's keyboard sensor settle: it listens from the next tick.
 * The card is found afresh each time, because moving it to another column renders it anew.
 */
async function press(dealId: number, code: string) {
  const card = document.querySelector<HTMLElement>(`[data-testid^="column-"] [data-deal-id="${dealId}"]`)!;
  card.focus();
  await act(async () => {
    fireEvent.keyDown(card, { code });
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

const column = (stage: string) => screen.getByTestId(`column-${stage}`);
const cardNames = (stage: string) =>
  within(column(stage))
    .queryAllByTestId('deal-card')
    .map((c) => within(c).getByRole('link').textContent);

beforeEach(fakeLayout);
afterEach(() => vi.restoreAllMocks());

describe('PipelinePage', () => {
  it('shows one column per stage with its cards in board order (P-1)', async () => {
    mockApi({ 'GET /api/deals': deals });
    renderWithProviders(<PipelinePage />);
    await screen.findByTestId('column-new');
    expect(cardNames('new')).toEqual(['Fleet upgrade', 'Dock scheduling']);
    expect(cardNames('qualified')).toEqual(['Spare parts']);
    const card = screen.getByRole('article', { name: 'Spare parts, Northwind, $20,000 USD, late' });
    expect(within(card).getByText('DO')).toBeInTheDocument();
    expect(within(card).getByText('Late')).toBeInTheDocument();
  });

  it('totals the open pipeline and each column (P-4)', async () => {
    mockApi({ 'GET /api/deals': deals });
    renderWithProviders(<PipelinePage />);
    expect(await screen.findByTestId('board-open-count')).toHaveTextContent('3');
    expect(screen.getByTestId('board-open-value')).toHaveTextContent('$70,000 USD');
    expect(screen.getByTestId('board-expected')).toHaveTextContent('$10,000 USD');
    expect(within(column('new')).getByTestId('column-count')).toHaveTextContent('2');
    expect(within(column('new')).getByTestId('column-value')).toHaveTextContent('$50k');
  });

  it('shows the latest 4 in Won, with "Show all" and "Show fewer" (P-6)', async () => {
    mockApi({ 'GET /api/deals': deals });
    renderWithProviders(<PipelinePage />);
    await screen.findByTestId('column-won');
    expect(cardNames('won')).toHaveLength(4);
    expect(within(column('won')).getByTestId('column-count')).toHaveTextContent('5');
    await userEvent.click(within(column('won')).getByRole('button', { name: 'Show all 5' }));
    expect(cardNames('won')).toHaveLength(5);
    await userEvent.click(within(column('won')).getByRole('button', { name: 'Show fewer' }));
    expect(cardNames('won')).toHaveLength(4);
  });

  it('adds a deal at a column’s stage, and from the header at New (P-5)', async () => {
    mockApi({ 'GET /api/deals': deals, 'GET /api/organizations': [], 'GET /api/contacts': [] });
    renderWithProviders(<PipelinePage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Add deal to Proposal' }));
    let dialog = await screen.findByRole('dialog', { name: 'Add deal' });
    expect(within(dialog).getByLabelText(/Stage/)).toHaveValue('proposal');
    expect(within(dialog).getByLabelText(/Probability/)).toHaveValue('50');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await userEvent.click(screen.getAllByRole('button', { name: 'Add deal' })[0]);
    dialog = await screen.findByRole('dialog', { name: 'Add deal' });
    expect(within(dialog).getByLabelText(/Stage/)).toHaveValue('new');
  });

  it('moves a card to the next stage with the keyboard and saves the move (P-2)', async () => {
    // The server applies the move, so the board's refresh afterwards shows it.
    let saved = deals;
    const calls = mockApi({
      'GET /api/deals': () => saved,
      'POST /api/deals/2/move': () => {
        saved = deals.map((d) => (d.id === 2 ? { ...d, stage: 'qualified' as const, position: 1 } : d));
        return {};
      },
    });
    renderWithProviders(<PipelinePage />);
    await screen.findByTestId('column-new');
    const id = 2;
    await press(id, 'Space');
    await press(id, 'ArrowRight');
    await press(id, 'Space');
    await waitFor(() =>
      expect(calls).toContainEqual(
        expect.objectContaining({
          method: 'POST',
          path: '/api/deals/2/move',
          body: expect.objectContaining({ stage: 'qualified' }),
        }),
      ),
    );
    expect(cardNames('qualified')).toContain('Dock scheduling');
  });

  it('puts the card back and says why when the move fails (P-3)', async () => {
    mockApi({
      'GET /api/deals': deals,
      'POST /api/deals/2/move': new Response(JSON.stringify({ detail: 'Deal not found.' }), { status: 404 }),
    });
    renderWithProviders(<PipelinePage />);
    await screen.findByTestId('column-new');
    const id = 2;
    await press(id, 'Space');
    await press(id, 'ArrowRight');
    await press(id, 'Space');
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "Couldn't move Dock scheduling, so it's back where it was. Deal not found.",
      ),
    );
    await waitFor(() => expect(cardNames('new')).toEqual(['Fleet upgrade', 'Dock scheduling']));
  });

  it('cancels a keyboard move with Escape and saves nothing', async () => {
    const calls = mockApi({ 'GET /api/deals': deals });
    renderWithProviders(<PipelinePage />);
    await screen.findByTestId('column-new');
    const id = 1;
    await press(id, 'Space');
    await press(id, 'ArrowRight');
    await press(id, 'Escape');
    expect(await screen.findByText(/Moving Fleet upgrade was cancelled/)).toBeInTheDocument();
    expect(calls.filter((c) => c.method === 'POST')).toEqual([]);
    expect(cardNames('new')).toEqual(['Fleet upgrade', 'Dock scheduling']);
  });
});
