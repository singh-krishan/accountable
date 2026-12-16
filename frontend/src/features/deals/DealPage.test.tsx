import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { activity, deal } from '../../test/factories';
import { mockApi, renderAt } from '../../test/utils';
import { DealPage } from './DealPage';

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

const fleet = deal({
  id: 7,
  name: 'Fleet upgrade',
  organization_id: 2,
  organization_name: 'Northwind',
  contact_id: 5,
  contact_name: 'Dana Okafor',
  stage: 'proposal',
  value: 48000,
  probability: 50,
  expected: 24000,
  close_date: '2026-11-30',
  late: true,
});

const page = () => renderAt(<DealPage />, { path: '/deals/:id', route: '/deals/7' });

describe('DealPage (D-6)', () => {
  it('shows the deal, its links, its figures and its timeline', async () => {
    mockApi({
      'GET /api/deals/7': fleet,
      'GET /api/deals/7/timeline': [activity({ id: 1, description: 'Sent the proposal' })],
    });
    page();
    expect(await screen.findByRole('heading', { name: 'Fleet upgrade' })).toBeInTheDocument();
    const details = screen.getByRole('region', { name: 'Deal details' });
    const titleRow = screen.getByRole('heading', { name: 'Fleet upgrade' }).parentElement!;
    expect(within(titleRow).getByText('Proposal')).toBeInTheDocument();
    expect(within(titleRow).getByText('Late')).toBeInTheDocument();
    expect(within(details).getByRole('link', { name: 'Northwind' })).toHaveAttribute('href', '/organizations/2');
    expect(within(details).getByRole('link', { name: 'Dana Okafor' })).toHaveAttribute('href', '/contacts/5');
    expect(within(details).getByText('$48,000 USD')).toBeInTheDocument();
    expect(within(details).getByText('50%')).toBeInTheDocument();
    expect(within(details).getByText('$24,000 USD')).toBeInTheDocument();
    expect(within(details).getByText('Expected close')).toBeInTheDocument();
    expect(await screen.findByText('Sent the proposal')).toBeInTheDocument();
  });

  it('calls the date "Closed" once the deal is won, and shows no contact when there is none', async () => {
    mockApi({
      'GET /api/deals/7': { ...fleet, stage: 'won', late: false, contact_id: null, contact_name: null },
      'GET /api/deals/7/timeline': [],
    });
    page();
    const details = await screen.findByRole('region', { name: 'Deal details' });
    expect(within(details).getByText('Closed')).toBeInTheDocument();
    expect(within(details).queryByText('Late')).toBeNull();
    expect(within(details).queryByRole('link', { name: 'Dana Okafor' })).toBeNull();
  });

  it('shows a lost deal', async () => {
    mockApi({ 'GET /api/deals/7': { ...fleet, stage: 'lost', late: false }, 'GET /api/deals/7/timeline': [] });
    page();
    const details = await screen.findByRole('region', { name: 'Deal details' });
    expect(within(details).getAllByText('Lost').length).toBeGreaterThan(0);
  });

  it('opens the edit form with the deal filled in, focused on its name', async () => {
    mockApi({
      'GET /api/deals/7': fleet,
      'GET /api/deals/7/timeline': [],
      'GET /api/organizations': [],
      'GET /api/contacts': [],
    });
    page();
    await userEvent.click(await screen.findByRole('button', { name: 'Edit' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit deal' });
    const name = within(dialog).getByLabelText(/Name/);
    expect(name).toHaveValue('Fleet upgrade');
    expect(name).toHaveFocus();
    expect(within(dialog).getByLabelText(/Value/)).toHaveValue('48000');
  });

  it('logs an activity on the deal (A-1)', async () => {
    const calls = mockApi({
      'GET /api/deals/7': fleet,
      'GET /api/deals/7/timeline': [],
      'POST /api/activities': activity({ id: 9 }),
    });
    page();
    await userEvent.type(await screen.findByLabelText(/What happened/), 'Called about the price');
    await userEvent.click(screen.getByRole('button', { name: 'Log activity' }));
    await waitFor(() =>
      expect(calls).toContainEqual(
        expect.objectContaining({
          method: 'POST',
          path: '/api/activities',
          body: expect.objectContaining({ deal_id: 7, kind: 'note', description: 'Called about the price' }),
        }),
      ),
    );
  });

  it('deletes the deal after confirming, then goes back to the deals list', async () => {
    const calls = mockApi({
      'GET /api/deals/7': fleet,
      'GET /api/deals/7/timeline': [],
      'GET /api/deals/7/delete-impact': {
        kind: 'deal',
        id: 7,
        name: 'Fleet upgrade',
        contacts: 0,
        deals: 0,
        deals_value: 0,
        deal_names: [],
        activities: 2,
      },
      'DELETE /api/deals/7': { kind: 'deal', id: 7, name: 'Fleet upgrade' },
    });
    page();
    await userEvent.click(await screen.findByRole('button', { name: 'Delete' }));
    const confirm = await screen.findByRole('alertdialog');
    await within(confirm).findByText(/Delete Fleet upgrade\?/);
    await userEvent.click(within(confirm).getByRole('button', { name: 'Delete' }));
    expect(await screen.findByTestId('location')).toHaveTextContent('/deals');
    expect(calls).toContainEqual({ method: 'DELETE', path: '/api/deals/7', body: undefined });
  });

  it('says so when the deal does not exist', async () => {
    mockApi({
      'GET /api/deals/7': new Response(JSON.stringify({ detail: 'Deal not found.' }), { status: 404 }),
      'GET /api/deals/7/timeline': [],
    });
    page();
    expect(await screen.findByRole('alert')).toHaveTextContent('Deal not found.');
  });
});
