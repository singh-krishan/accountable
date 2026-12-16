import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { deal } from '../../test/factories';
import { mockApi, renderWithProviders } from '../../test/utils';
import { DealsPage } from './DealsPage';

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

const deals = [
  deal({ id: 1, name: 'Fleet upgrade', stage: 'proposal', contact_id: 5, contact_name: 'Dana Okafor', late: true }),
  deal({ id: 2, name: 'Dock scheduling', stage: 'new', close_date: '2027-01-15', probability: 10, expected: 1000 }),
  deal({ id: 3, name: 'Spare parts', stage: 'won' }),
];

const rows = () =>
  within(screen.getByRole('table'))
    .getAllByRole('row')
    .slice(1)
    .map((r) => within(r).getAllByRole('link')[0].textContent);

describe('DealsPage (D-1)', () => {
  it('lists deals in stage order with their links, figures and late marker', async () => {
    mockApi({ 'GET /api/deals': deals });
    renderWithProviders(<DealsPage />);
    await screen.findByRole('table');
    expect(rows()).toEqual(['Dock scheduling', 'Fleet upgrade', 'Spare parts']);
    const table = screen.getByRole('table');
    expect(within(table).getByRole('link', { name: 'Dana Okafor' })).toHaveAttribute('href', '/contacts/5');
    expect(within(table).getAllByRole('link', { name: 'Northwind' })[0]).toHaveAttribute('href', '/organizations/1');
    expect(within(table).getByText('Late')).toBeInTheDocument();
    expect(within(table).getAllByText('10%').length).toBeGreaterThan(0);
  });

  it('sorts by stage the other way when its heading is clicked twice', async () => {
    mockApi({ 'GET /api/deals': deals });
    renderWithProviders(<DealsPage />);
    await screen.findByRole('table');
    await userEvent.click(screen.getByRole('button', { name: /Stage/ }));
    expect(rows()).toEqual(['Spare parts', 'Fleet upgrade', 'Dock scheduling']);
  });

  it('opens the deal form to add a deal, and to edit one', async () => {
    mockApi({ 'GET /api/deals': deals, 'GET /api/organizations': [], 'GET /api/contacts': [] });
    renderWithProviders(<DealsPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Add deal' }));
    expect(await screen.findByRole('dialog', { name: 'Add deal' })).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await userEvent.click(screen.getByRole('button', { name: 'Edit Fleet upgrade' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit deal' });
    expect(within(dialog).getByLabelText(/Name/)).toHaveValue('Fleet upgrade');
  });

  it('asks before deleting a deal', async () => {
    mockApi({
      'GET /api/deals': deals,
      'GET /api/deals/2/delete-impact': {
        kind: 'deal',
        id: 2,
        name: 'Dock scheduling',
        contacts: 0,
        deals: 0,
        deals_value: 0,
        deal_names: [],
        activities: 4,
      },
    });
    renderWithProviders(<DealsPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Dock scheduling' }));
    const confirm = await screen.findByRole('alertdialog');
    expect(await within(confirm).findByText(/Delete Dock scheduling\?/)).toBeInTheDocument();
  });
});
