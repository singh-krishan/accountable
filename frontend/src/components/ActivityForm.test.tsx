import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { toast } from 'sonner';
import { activity } from '../test/factories';
import { mockApi, renderWithProviders } from '../test/utils';
import { EditActivity, LogActivity } from './ActivityForm';

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

describe('LogActivity (A-1)', () => {
  it('logs a call with a follow-up on a contact, then clears the form', async () => {
    const calls = mockApi({ 'POST /api/activities': activity({ id: 9 }) });
    renderWithProviders(<LogActivity target={{ contact_id: 5 }} />);
    await userEvent.click(screen.getByLabelText('Call'));
    await userEvent.type(screen.getByLabelText(/What happened/), 'Talked through the quote');
    await userEvent.type(screen.getByLabelText('Follow-up date'), '2026-12-20');
    await userEvent.click(screen.getByRole('button', { name: 'Log activity' }));
    await waitFor(() =>
      expect(calls).toContainEqual(
        expect.objectContaining({
          method: 'POST',
          body: expect.objectContaining({
            contact_id: 5,
            kind: 'call',
            description: 'Talked through the quote',
            follow_up_date: '2026-12-20',
            done: false,
          }),
        }),
      ),
    );
    expect(toast.success).toHaveBeenCalledWith('Activity logged');
    await waitFor(() => expect(screen.getByLabelText(/What happened/)).toHaveValue(''));
    expect(screen.getByLabelText('Note')).toBeChecked();
  });

  it('names what is missing and saves nothing', async () => {
    const calls = mockApi({});
    renderWithProviders(<LogActivity target={{ deal_id: 7 }} />);
    await userEvent.clear(screen.getByLabelText(/^Date/));
    await userEvent.click(screen.getByRole('button', { name: 'Log activity' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/description and a date/);
    expect(calls).toEqual([]);
  });

  it('shows the server’s message for a field', async () => {
    mockApi({
      'POST /api/activities': new Response(JSON.stringify({ errors: { description: 'Description is too long.' } }), {
        status: 422,
      }),
    });
    renderWithProviders(<LogActivity target={{ deal_id: 7 }} />);
    await userEvent.type(screen.getByLabelText(/What happened/), 'A very long note');
    await userEvent.click(screen.getByRole('button', { name: 'Log activity' }));
    expect(await screen.findByText('Description is too long.')).toBeInTheDocument();
  });
});

describe('EditActivity (A-2)', () => {
  const email = activity({
    id: 4,
    kind: 'email',
    description: 'Sent the contract',
    occurred_at: '2026-12-05T10:30:00',
    follow_up_date: '2026-12-12',
  });

  it('opens with the activity’s values and saves the changes', async () => {
    const onClose = vi.fn();
    const calls = mockApi({ 'PATCH /api/activities/4': { ...email, done: true } });
    renderWithProviders(<EditActivity activity={email} onClose={onClose} />);
    const dialog = screen.getByRole('dialog', { name: 'Edit activity' });
    expect(within(dialog).getByLabelText('Email')).toBeChecked();
    expect(within(dialog).getByLabelText(/What happened/)).toHaveValue('Sent the contract');
    expect(within(dialog).getByLabelText(/^Date/)).toHaveValue('2026-12-05T10:30');
    expect(within(dialog).getByLabelText('Follow-up date')).toHaveValue('2026-12-12');
    await userEvent.click(within(dialog).getByLabelText('Follow-up done'));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(calls).toContainEqual(
      expect.objectContaining({
        method: 'PATCH',
        path: '/api/activities/4',
        body: expect.objectContaining({ kind: 'email', done: true, follow_up_date: '2026-12-12' }),
      }),
    );
    expect(toast.success).toHaveBeenCalledWith('Activity saved');
  });

  it('names what is missing', async () => {
    mockApi({});
    renderWithProviders(<EditActivity activity={email} onClose={vi.fn()} />);
    await userEvent.clear(screen.getByLabelText(/What happened/));
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/description/);
  });

  it('shows the server’s reason when saving fails', async () => {
    mockApi({
      'PATCH /api/activities/4': new Response(JSON.stringify({ detail: 'Activity not found.' }), { status: 404 }),
    });
    renderWithProviders(<EditActivity activity={email} onClose={vi.fn()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Activity not found.');
  });

  it('shows nothing when no activity is open, and closes on Cancel', async () => {
    const onClose = vi.fn();
    const { rerender } = renderWithProviders(<EditActivity activity={null} onClose={onClose} />);
    expect(screen.queryByRole('dialog')).toBeNull();
    rerender(<EditActivity activity={email} onClose={onClose} />);
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalled();
  });
});
