import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { activity } from '../test/factories';
import { mockApi, renderWithProviders } from '../test/utils';
import { Timeline } from './Timeline';

const entries = [
  activity({ id: 1, description: 'Oldest note', occurred_at: '2026-11-01T09:00:00' }),
  activity({ id: 3, description: 'Newest call', kind: 'call', occurred_at: '2026-12-05T09:00:00' }),
  activity({
    id: 2,
    kind: 'stage_change',
    description: 'Moved from New to Qualified',
    from_stage: 'new',
    to_stage: 'qualified',
    occurred_at: '2026-11-20T09:00:00',
  }),
  activity({ id: 4, description: 'Send the quote', occurred_at: '2026-10-01T09:00:00', follow_up_date: '2020-01-01' }),
];

describe('Timeline', () => {
  it('lists entries newest first (A-3)', () => {
    renderWithProviders(<Timeline entries={entries} />);
    const items = within(screen.getByRole('list', { name: 'Timeline' })).getAllByRole('listitem');
    expect(items.map((li) => li.textContent)).toEqual([
      expect.stringContaining('Newest call'),
      expect.stringContaining('Moved from New to Qualified'),
      expect.stringContaining('Oldest note'),
      expect.stringContaining('Send the quote'),
    ]);
  });

  it('shows stage changes with their stages and no edit or delete (A-4)', () => {
    renderWithProviders(<Timeline entries={entries} />);
    const change = screen.getByText('Moved from New to Qualified').closest('li')!;
    expect(within(change).getByText('New')).toBeInTheDocument();
    expect(within(change).getByText('Qualified')).toBeInTheDocument();
    expect(within(change).queryByRole('button')).toBeNull();
    expect(screen.getByRole('button', { name: 'Edit "Oldest note"' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Delete "Oldest note"' })).toBeInTheDocument();
  });

  it('marks a follow-up done with its tick box (A-2)', async () => {
    const calls = mockApi({ 'PATCH /api/activities/4': { ...entries[3], done: true } });
    renderWithProviders(<Timeline entries={entries} />);
    expect(screen.getByText('Overdue')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Mark "Send the quote" done' }));
    await waitFor(() => expect(calls).toContainEqual({ method: 'PATCH', path: '/api/activities/4', body: { done: true } }));
  });

  it('says so when there is nothing yet', () => {
    renderWithProviders(<Timeline entries={[]} />);
    expect(screen.getByText(/Nothing has happened here yet/)).toBeInTheDocument();
  });
});
