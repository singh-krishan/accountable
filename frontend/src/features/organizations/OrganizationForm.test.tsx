import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { mockApi, renderWithProviders } from '../../test/utils';
import { OrganizationForm } from './OrganizationForm';

const unprocessable = (errors: Record<string, string>) =>
  new Response(JSON.stringify({ errors }), { status: 422, headers: { 'Content-Type': 'application/json' } });

describe('OrganizationForm', () => {
  it('blocks a save without a name and says what is missing (F-1, F-2)', async () => {
    const calls = mockApi({});
    renderWithProviders(<OrganizationForm open onOpenChange={() => {}} />);
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Add a name to save this organization.');
    expect(screen.getByText('Name is required.')).toBeInTheDocument();
    expect(screen.getByLabelText(/^Name/)).toHaveAttribute('aria-invalid', 'true');
    expect(calls).toHaveLength(0);
  });

  it('checks the website looks like an address', async () => {
    mockApi({});
    renderWithProviders(<OrganizationForm open onOpenChange={() => {}} />);
    await userEvent.type(screen.getByLabelText(/^Name/), 'Northwind');
    await userEvent.type(screen.getByLabelText('Website'), 'not a site');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Enter a web address, such as example.com.')).toBeInTheDocument();
  });

  it('saves, trimming text and sending blanks as empty', async () => {
    const onOpenChange = vi.fn();
    const calls = mockApi({ 'POST /api/organizations': { id: 9, name: 'Northwind' } });
    renderWithProviders(<OrganizationForm open onOpenChange={onOpenChange} />);
    await userEvent.type(screen.getByLabelText(/^Name/), '  Northwind ');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(calls[0].body).toEqual({ name: 'Northwind', website: null, industry: null, notes: null });
  });

  it('shows the server’s field errors from a 422 (F-3)', async () => {
    mockApi({ 'POST /api/organizations': unprocessable({ website: 'Enter a web address, such as example.com.' }) });
    renderWithProviders(<OrganizationForm open onOpenChange={() => {}} />);
    await userEvent.type(screen.getByLabelText(/^Name/), 'Northwind');
    await userEvent.type(screen.getByLabelText('Website'), 'northwind.example');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Enter a web address, such as example.com.')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Some fields need attention.');
  });
});
