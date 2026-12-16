import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { contact } from '../../test/factories';
import { mockApi, renderWithProviders } from '../../test/utils';
import { ContactsPage } from './ContactsPage';

const people = [
  contact({ id: 1, name: 'Dana Okafor', status: 'customer' }),
  contact({ id: 2, name: 'Ben Carter', status: 'lead' }),
  contact({ id: 3, name: 'Dan Brown', status: 'lead' }),
  contact({ id: 4, name: 'Grace Liu', status: 'qualified' }),
];

const names = () =>
  within(screen.getByRole('table'))
    .queryAllByRole('link')
    .map((a) => a.textContent)
    .filter((t) => people.some((p) => p.name === t));

describe('ContactsPage', () => {
  it('shows a tab per status with its count (C-1)', async () => {
    mockApi({ 'GET /api/contacts': people });
    renderWithProviders(<ContactsPage />);
    const tabs = await screen.findByRole('tablist', { name: 'Filter by status' });
    expect(
      within(tabs)
        .getAllByRole('tab')
        .map((t) => t.textContent),
    ).toEqual(['All 4', 'Lead 2', 'Qualified 1', 'Customer 1']);
    expect(within(tabs).getByRole('tab', { name: /All/ })).toHaveAttribute('aria-selected', 'true');
  });

  it('filters by status, and the filter works with search', async () => {
    mockApi({ 'GET /api/contacts': people });
    renderWithProviders(<ContactsPage />);
    await userEvent.click(await screen.findByRole('tab', { name: /Lead/ }));
    expect(names()).toEqual(['Ben Carter', 'Dan Brown']);
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search contacts' }), 'dan');
    expect(names()).toEqual(['Dan Brown']);
    await userEvent.click(screen.getByRole('tab', { name: /All/ }));
    expect(names()).toEqual(['Dan Brown', 'Dana Okafor']);
  });

  it('says when a status has nobody', async () => {
    mockApi({ 'GET /api/contacts': people.filter((p) => p.status !== 'customer') });
    renderWithProviders(<ContactsPage />);
    await userEvent.click(await screen.findByRole('tab', { name: /Customer/ }));
    expect(screen.getByText('No customers yet.')).toBeInTheDocument();
  });
});
