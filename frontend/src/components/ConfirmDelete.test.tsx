import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { deleteMessage } from '../lib/deleteMessage';
import { mockApi, renderWithProviders } from '../test/utils';
import { ConfirmDelete } from './ConfirmDelete';

const impact = { kind: 'organization', id: 3, name: 'Northwind', contacts: 3, deals: 4, deals_value: 210000, activities: 17 } as const;

describe('deleteMessage', () => {
  it('lists what goes with the record', () => {
    expect(deleteMessage(impact)).toBe(
      "Delete Northwind? This also deletes 3 contacts, 4 deals worth $210,000 USD and 17 activities. This can't be undone.",
    );
  });
  it('uses singulars and skips what is not there', () => {
    expect(deleteMessage({ ...impact, contacts: 0, deals: 1, deals_value: 5000, activities: 1 })).toBe(
      "Delete Northwind? This also deletes 1 deal worth $5,000 USD and 1 activity. This can't be undone.",
    );
    expect(deleteMessage({ ...impact, kind: 'deal', contacts: 0, deals: 1, activities: 2 })).toBe(
      "Delete Northwind? This also deletes 2 activities. This can't be undone.",
    );
    expect(deleteMessage({ ...impact, contacts: 0, deals: 0, activities: 0 })).toBe("Delete Northwind? This can't be undone.");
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
