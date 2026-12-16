import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Organization } from '../../api/types';
import { mockApi, renderWithProviders } from '../../test/utils';
import { OrganizationsPage, websiteLabel } from './OrganizationsPage';

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

const org = (over: Partial<Organization> & Pick<Organization, 'id' | 'name'>): Organization => ({
  website: null,
  industry: null,
  notes: null,
  contact_count: 0,
  open_deal_count: 0,
  open_value: 0,
  created_at: '2026-01-01T09:00:00',
  ...over,
});

const orgs = [
  org({ id: 1, name: 'Northwind', industry: 'Logistics', website: 'https://northwind.example', open_value: 48000 }),
  org({ id: 2, name: 'Acme', contact_count: 3, open_deal_count: 2 }),
];

describe('OrganizationsPage (O-1)', () => {
  it('lists organizations by name with their figures and links', async () => {
    mockApi({ 'GET /api/organizations': orgs });
    renderWithProviders(<OrganizationsPage />);
    const table = await screen.findByRole('table');
    const names = within(table)
      .getAllByRole('link')
      .map((a) => a.textContent);
    expect(names).toEqual(['Acme', 'Northwind', 'northwind.example']);
    expect(within(table).getByRole('link', { name: 'Northwind' })).toHaveAttribute('href', '/organizations/1');
    expect(within(table).getByText('$48,000 USD')).toBeInTheDocument();
  });

  it('adds an organization from the header button', async () => {
    const calls = mockApi({
      'GET /api/organizations': orgs,
      'POST /api/organizations': org({ id: 3, name: 'Globex' }),
    });
    renderWithProviders(<OrganizationsPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Add organization' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add organization' });
    await userEvent.type(within(dialog).getByLabelText(/Name/), 'Globex');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(calls).toContainEqual(
        expect.objectContaining({ method: 'POST', body: expect.objectContaining({ name: 'Globex' }) }),
      ),
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('edits a row, and asks before deleting one', async () => {
    mockApi({
      'GET /api/organizations': orgs,
      'GET /api/organizations/2/delete-impact': {
        kind: 'organization',
        id: 2,
        name: 'Acme',
        contacts: 3,
        deals: 0,
        deals_value: 0,
        deal_names: [],
        activities: 0,
      },
    });
    renderWithProviders(<OrganizationsPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Edit Acme' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit organization' });
    expect(within(dialog).getByLabelText(/Name/)).toHaveValue('Acme');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await userEvent.click(screen.getByRole('button', { name: 'Delete Acme' }));
    const confirm = await screen.findByRole('alertdialog');
    expect(await within(confirm).findByText(/This also deletes 3 contacts/)).toBeInTheDocument();
  });
});

describe('websiteLabel', () => {
  it('drops the scheme and a trailing slash', () => {
    expect(websiteLabel('https://acme.example/')).toBe('acme.example');
    expect(websiteLabel('http://acme.example/shop')).toBe('acme.example/shop');
  });
});
