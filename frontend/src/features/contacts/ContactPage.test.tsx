import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { ContactDetail } from '../../api/types';
import { activity, contact, deal } from '../../test/factories';
import { mockApi, renderAt } from '../../test/utils';
import { ContactPage } from './ContactPage';

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

const dana: ContactDetail = {
  ...contact({
    id: 5,
    name: 'Dana Okafor',
    status: 'customer',
    organization_id: 2,
    organization_name: 'Northwind',
    job_title: 'Head of logistics',
    email: 'dana@northwind.example',
    phone: '555 0100',
  }),
  deals: [deal({ id: 7, name: 'Fleet upgrade', contact_id: 5, contact_name: 'Dana Okafor', organization_id: 2 })],
};

const page = () => renderAt(<ContactPage />, { path: '/contacts/:id', route: '/contacts/5' });

describe('ContactPage (C-2)', () => {
  it('shows the contact, their organization, their deals and their timeline', async () => {
    mockApi({
      'GET /api/contacts/5': dana,
      'GET /api/contacts/5/timeline': [activity({ id: 1, description: 'Intro call', deal_id: 7 })],
    });
    page();
    expect(await screen.findByRole('heading', { name: 'Dana Okafor' })).toBeInTheDocument();
    const details = screen.getByRole('region', { name: 'Contact details' });
    expect(within(details).getByText('Customer')).toBeInTheDocument();
    expect(within(details).getByRole('link', { name: 'Northwind' })).toHaveAttribute('href', '/organizations/2');
    expect(within(details).getByRole('link', { name: 'dana@northwind.example' })).toHaveAttribute(
      'href',
      'mailto:dana@northwind.example',
    );
    expect(within(details).getByText('555 0100')).toBeInTheDocument();
    expect(within(screen.getByRole('table')).getByRole('link', { name: 'Fleet upgrade' })).toHaveAttribute(
      'href',
      '/deals/7',
    );
    expect(await screen.findByText('Intro call')).toBeInTheDocument();
  });

  it('works for a contact with no organization, and offers no new deal for them', async () => {
    mockApi({
      'GET /api/contacts/5': {
        ...dana,
        organization_id: null,
        organization_name: null,
        email: null,
        phone: null,
        deals: [],
      },
      'GET /api/contacts/5/timeline': [],
    });
    page();
    const details = await screen.findByRole('region', { name: 'Contact details' });
    expect(within(details).getByText('No organization')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add deal' })).toBeNull();
  });

  it('opens the contact form filled in', async () => {
    mockApi({ 'GET /api/contacts/5': dana, 'GET /api/contacts/5/timeline': [], 'GET /api/organizations': [] });
    page();
    await userEvent.click(await screen.findByRole('button', { name: 'Edit' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit contact' });
    expect(within(dialog).getByLabelText(/Name/)).toHaveValue('Dana Okafor');
    expect(within(dialog).getByLabelText(/Name/)).toHaveFocus();
  });

  it('adds a deal with them as the main contact, at their organization', async () => {
    const calls = mockApi({
      'GET /api/contacts/5': dana,
      'GET /api/contacts/5/timeline': [],
      'GET /api/organizations': [{ id: 2, name: 'Northwind' }],
      'GET /api/contacts': [dana],
      'POST /api/deals': deal({ id: 8 }),
    });
    page();
    await userEvent.click(await screen.findByRole('button', { name: 'Add deal' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add deal' });
    await userEvent.type(within(dialog).getByLabelText(/Name/), 'Spare parts');
    await userEvent.type(within(dialog).getByLabelText(/Value/), '9000');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(calls).toContainEqual(
        expect.objectContaining({
          method: 'POST',
          path: '/api/deals',
          body: expect.objectContaining({ name: 'Spare parts', organization_id: 2, contact_id: 5, value: 9000 }),
        }),
      ),
    );
  });

  it('edits one of their deals from the deals table', async () => {
    mockApi({
      'GET /api/contacts/5': dana,
      'GET /api/contacts/5/timeline': [],
      'GET /api/organizations': [],
      'GET /api/contacts': [],
    });
    page();
    await userEvent.click(await screen.findByRole('button', { name: 'Edit Fleet upgrade' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit deal' });
    expect(within(dialog).getByLabelText(/Name/)).toHaveValue('Fleet upgrade');
  });

  it('deletes the contact after confirming, then goes back to the contacts list', async () => {
    mockApi({
      'GET /api/contacts/5': dana,
      'GET /api/contacts/5/timeline': [],
      'GET /api/contacts/5/delete-impact': {
        kind: 'contact',
        id: 5,
        name: 'Dana Okafor',
        contacts: 0,
        deals: 1,
        deals_value: 10000,
        deal_names: ['Fleet upgrade'],
        activities: 3,
      },
      'DELETE /api/contacts/5': { kind: 'contact', id: 5, name: 'Dana Okafor' },
    });
    page();
    await userEvent.click(await screen.findByRole('button', { name: 'Delete' }));
    const confirm = await screen.findByRole('alertdialog');
    await within(confirm).findByText(/The deal is Fleet upgrade/);
    await userEvent.click(within(confirm).getByRole('button', { name: 'Delete' }));
    expect(await screen.findByTestId('location')).toHaveTextContent('/contacts');
  });

  it('deletes one of their deals and stays on the page', async () => {
    const calls = mockApi({
      'GET /api/contacts/5': dana,
      'GET /api/contacts/5/timeline': [],
      'GET /api/deals/7/delete-impact': {
        kind: 'deal',
        id: 7,
        name: 'Fleet upgrade',
        contacts: 0,
        deals: 0,
        deals_value: 0,
        deal_names: [],
        activities: 0,
      },
      'DELETE /api/deals/7': { kind: 'deal', id: 7, name: 'Fleet upgrade' },
    });
    page();
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Fleet upgrade' }));
    const confirm = await screen.findByRole('alertdialog');
    await within(confirm).findByText(/Delete Fleet upgrade\?/);
    await userEvent.click(within(confirm).getByRole('button', { name: 'Delete' }));
    // The deal goes, not a contact with the same id.
    await waitFor(() => expect(calls).toContainEqual({ method: 'DELETE', path: '/api/deals/7', body: undefined }));
    expect(calls.filter((c) => c.method === 'DELETE')).toHaveLength(1);
    expect(screen.queryByTestId('location')).toBeNull();
  });
});
