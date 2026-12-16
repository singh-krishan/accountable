import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { DeleteImpact } from '../api/types';
import { deleteMessage } from '../lib/deleteMessage';
import { mockApi, renderWithProviders } from '../test/utils';
import { ConfirmDelete } from './ConfirmDelete';

const impact: DeleteImpact = {
  kind: 'organization',
  id: 3,
  name: 'Northwind',
  contacts: 3,
  deals: 4,
  deals_value: 210000,
  deal_names: ['Big one', 'Mid one', 'Small one', 'Tiny one'],
  activities: 17,
};

describe('deleteMessage', () => {
  it('lists what goes with the record', () => {
    expect(deleteMessage(impact)).toBe(
      'Delete Northwind? This also deletes 3 contacts, 4 deals worth $210,000 USD and 17 activities. ' +
        "The deals are Big one, Mid one, Small one and Tiny one. This can't be undone.",
    );
  });
  it('names at most five deals (spec concern 4)', () => {
    const names = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
    expect(deleteMessage({ ...impact, contacts: 0, deals: 7, activities: 0, deal_names: names })).toBe(
      "Delete Northwind? This also deletes 7 deals worth $210,000 USD. The deals are A, B, C, D, E and 2 more. This can't be undone.",
    );
  });
  it('uses singulars and skips what is not there', () => {
    expect(
      deleteMessage({ ...impact, contacts: 0, deals: 1, deals_value: 5000, deal_names: ['Big one'], activities: 1 }),
    ).toBe(
      "Delete Northwind? This also deletes 1 deal worth $5,000 USD and 1 activity. The deal is Big one. This can't be undone.",
    );
    expect(deleteMessage({ ...impact, kind: 'deal', contacts: 0, deals: 1, deal_names: [], activities: 2 })).toBe(
      "Delete Northwind? This also deletes 2 activities. This can't be undone.",
    );
    expect(deleteMessage({ ...impact, contacts: 0, deals: 0, deal_names: [], activities: 0 })).toBe(
      "Delete Northwind? This can't be undone.",
    );
  });
});

describe('ConfirmDelete', () => {
  it('shows the counts and deletes only after confirming', async () => {
    const calls = mockApi({
      'GET /api/organizations/3/delete-impact': impact,
      'DELETE /api/organizations/3': impact,
    });
    const onClose = vi.fn();
    renderWithProviders(<ConfirmDelete kind="organization" id={3} onClose={onClose} />);
    expect(await screen.findByText(/This also deletes 3 contacts/)).toBeInTheDocument();
    expect(calls.some((c) => c.method === 'DELETE')).toBe(false);
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(calls.some((c) => c.method === 'DELETE')).toBe(true));
    expect(onClose).toHaveBeenCalled();
  });

  it('cancel deletes nothing', async () => {
    const calls = mockApi({ 'GET /api/organizations/3/delete-impact': impact });
    const onClose = vi.fn();
    renderWithProviders(<ConfirmDelete kind="organization" id={3} onClose={onClose} />);
    await screen.findByText(/This also deletes/);
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalled();
    expect(calls.map((c) => c.method)).toEqual(['GET']);
  });
});
