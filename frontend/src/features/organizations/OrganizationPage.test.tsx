import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { OrganizationDetail } from '../../api/types';
import { contact, deal } from '../../test/factories';
import { mockApi, renderAt } from '../../test/utils';
import { OrganizationPage } from './OrganizationPage';

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

const northwind: OrganizationDetail = {
  id: 2,
  name: 'Northwind',
  website: 'https://northwind.example/',
  industry: 'Logistics',
  notes: 'Prefers calls in the morning.',
  contact_count: 1,
  open_deal_count: 1,
  open_value: 48000,
  created_at: '2026-01-01T09:00:00',
  contacts: [contact({ id: 5, name: 'Dana Okafor', organization_id: 2 })],
  deals: [deal({ id: 7, name: 'Fleet upgrade', organization_id: 2, value: 48000 })],
};

const impact = (kind: string, id: number, name: string) => ({
  kind,
  id,
  name,
  contacts: 0,
  deals: 0,
  deals_value: 0,
  deal_names: [],
  activities: 0,
});

const page = () => renderAt(<OrganizationPage />, { path: '/organizations/:id', route: '/organizations/2' });

describe('OrganizationPage (O-2)', () => {
  it('shows the organization, its notes, its contacts and its deals', async () => {
    mockApi({ 'GET /api/organizations/2': northwind });
    page();
    expect(await screen.findByRole('heading', { name: 'Northwind' })).toBeInTheDocument();
    const details = screen.getByRole('region', { name: 'Organization details' });
    expect(within(details).getByText('Logistics')).toBeInTheDocument();
    expect(within(details).getByRole('link', { name: 'northwind.example' })).toHaveAttribute(
      'href',
      'https://northwind.example/',
    );
    expect(within(details).getByText('Prefers calls in the morning.')).toBeInTheDocument();
    expect(screen.getByText('1 person at Northwind')).toBeInTheDocument();
    expect(screen.getByText('1 deal with Northwind')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Dana Okafor' })).toHaveAttribute('href', '/contacts/5');
    expect(screen.getByRole('link', { name: 'Fleet upgrade' })).toHaveAttribute('href', '/deals/7');
  });

  it('counts in the plural, and leaves out what it does not know', async () => {
    mockApi({
      'GET /api/organizations/2': {
        ...northwind,
        website: null,
        industry: null,
        notes: null,
        contacts: [],
        deals: [deal({ id: 7 }), deal({ id: 8 })],
      },
    });
    page();
    expect(await screen.findByText('0 people at Northwind')).toBeInTheDocument();
    expect(screen.getByText('2 deals with Northwind')).toBeInTheDocument();
    expect(screen.queryByText('Notes')).toBeNull();
  });

  it('opens the organization form filled in', async () => {
    mockApi({ 'GET /api/organizations/2': northwind });
    page();
    await userEvent.click(await screen.findByRole('button', { name: 'Edit' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit organization' });
    expect(within(dialog).getByLabelText(/Name/)).toHaveValue('Northwind');
    expect(within(dialog).getByLabelText(/Name/)).toHaveFocus();
  });

  it('adds a contact with the organization already filled in', async () => {
    const calls = mockApi({
      'GET /api/organizations/2': northwind,
      'GET /api/organizations': [{ id: 2, name: 'Northwind' }],
      'POST /api/contacts': contact({ id: 9, name: 'Sam Reyes' }),
    });
    page();
    await userEvent.click(await screen.findByRole('button', { name: 'Add contact' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add contact' });
    await userEvent.type(within(dialog).getByLabelText(/Name/), 'Sam Reyes');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(calls).toContainEqual(
        expect.objectContaining({
          method: 'POST',
          path: '/api/contacts',
          body: expect.objectContaining({ name: 'Sam Reyes', organization_id: 2 }),
        }),
      ),
    );
  });

  it('edits a contact and a deal from their tables', async () => {
    mockApi({ 'GET /api/organizations/2': northwind, 'GET /api/organizations': [], 'GET /api/contacts': [] });
    page();
    await userEvent.click(await screen.findByRole('button', { name: 'Edit Dana Okafor' }));
    expect(await screen.findByRole('dialog', { name: 'Edit contact' })).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await userEvent.click(screen.getByRole('button', { name: 'Edit Fleet upgrade' }));
    expect(await screen.findByRole('dialog', { name: 'Edit deal' })).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await userEvent.click(screen.getByRole('button', { name: 'Add deal' }));
    expect(await screen.findByRole('dialog', { name: 'Add deal' })).toBeInTheDocument();
  });

  it('deletes a contact from its table, and only that contact', async () => {
    const calls = mockApi({
      'GET /api/organizations/2': northwind,
      'GET /api/contacts/5/delete-impact': impact('contact', 5, 'Dana Okafor'),
      'DELETE /api/contacts/5': impact('contact', 5, 'Dana Okafor'),
    });
    page();
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Dana Okafor' }));
    const confirm = await screen.findByRole('alertdialog');
    await within(confirm).findByText(/Delete Dana Okafor\?/);
    await userEvent.click(within(confirm).getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(calls).toContainEqual({ method: 'DELETE', path: '/api/contacts/5', body: undefined }));
    expect(calls.filter((c) => c.method === 'DELETE')).toHaveLength(1);
    expect(screen.queryByTestId('location')).toBeNull();
  });

  it('deletes a deal from its table, and only that deal', async () => {
    const calls = mockApi({
      'GET /api/organizations/2': northwind,
      'GET /api/deals/7/delete-impact': impact('deal', 7, 'Fleet upgrade'),
      'DELETE /api/deals/7': impact('deal', 7, 'Fleet upgrade'),
    });
    page();
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Fleet upgrade' }));
    const confirm = await screen.findByRole('alertdialog');
    await within(confirm).findByText(/Delete Fleet upgrade\?/);
    await userEvent.click(within(confirm).getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(calls).toContainEqual({ method: 'DELETE', path: '/api/deals/7', body: undefined }));
    expect(calls.filter((c) => c.method === 'DELETE')).toHaveLength(1);
  });

  it('deletes the organization after confirming, then goes back to the list', async () => {
    mockApi({
      'GET /api/organizations/2': northwind,
      'GET /api/organizations/2/delete-impact': { ...impact('organization', 2, 'Northwind'), contacts: 1 },
      'DELETE /api/organizations/2': impact('organization', 2, 'Northwind'),
    });
    page();
    await userEvent.click(await screen.findByRole('button', { name: 'Delete' }));
    const confirm = await screen.findByRole('alertdialog');
    await within(confirm).findByText(/Delete Northwind\?/);
    await userEvent.click(within(confirm).getByRole('button', { name: 'Delete' }));
    expect(await screen.findByTestId('location')).toHaveTextContent('/organizations');
  });
});
