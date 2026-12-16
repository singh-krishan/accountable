import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { contact } from '../../test/factories';
import { mockApi, renderWithProviders } from '../../test/utils';
import { ContactForm } from './ContactForm';

const organizations = [
  {
    id: 1,
    name: 'Northwind',
    website: null,
    industry: null,
    notes: null,
    contact_count: 0,
    open_deal_count: 0,
    open_value: 0,
  },
  {
    id: 2,
    name: 'Fabrikam',
    website: null,
    industry: null,
    notes: null,
    contact_count: 0,
    open_deal_count: 0,
    open_value: 0,
  },
];

describe('ContactForm', () => {
  it('says what moving a contact does to their deals (spec concern 5)', async () => {
    mockApi({ 'GET /api/organizations': organizations });
    renderWithProviders(<ContactForm open onOpenChange={() => {}} contact={contact({ id: 7, name: 'Dana' })} />);
    const hint = /they won't be any more/;
    await screen.findByRole('option', { name: 'Fabrikam' });
    expect(screen.queryByText(hint)).toBeNull();
    await userEvent.selectOptions(screen.getByLabelText('Organization'), 'Fabrikam');
    expect(screen.getByText(hint)).toHaveTextContent('main contact on deals with Northwind');
  });

  it('blocks a save without a name (F-1, F-2)', async () => {
    const calls = mockApi({ 'GET /api/organizations': organizations });
    renderWithProviders(<ContactForm open onOpenChange={() => {}} />);
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Add a name to save this contact.');
    expect(calls.filter((c) => c.method !== 'GET')).toHaveLength(0);
  });

  it('checks the email address', async () => {
    mockApi({ 'GET /api/organizations': organizations });
    renderWithProviders(<ContactForm open onOpenChange={() => {}} />);
    await userEvent.type(screen.getByLabelText(/^Name/), 'Dana Okafor');
    await userEvent.type(screen.getByLabelText('Email'), 'dana@');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText(/Enter an email address/)).toBeInTheDocument();
  });

  it('starts with the given organization and saves it', async () => {
    const onOpenChange = vi.fn();
    const calls = mockApi({
      'GET /api/organizations': organizations,
      'POST /api/contacts': { id: 5, name: 'Dana Okafor' },
    });
    renderWithProviders(<ContactForm open onOpenChange={onOpenChange} organizationId={1} />);
    await screen.findByRole('option', { name: 'Northwind' });
    expect(screen.getByLabelText('Organization')).toHaveValue('1');
    await userEvent.type(screen.getByLabelText(/^Name/), 'Dana Okafor');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(calls.find((c) => c.method === 'POST')!.body).toMatchObject({
      name: 'Dana Okafor',
      organization_id: 1,
      status: 'lead',
    });
  });

  it('shows the server’s field errors from a 422 (F-3)', async () => {
    mockApi({
      'GET /api/organizations': organizations,
      'POST /api/contacts': new Response(
        JSON.stringify({ errors: { email: 'Enter an email address, such as name@example.com.' } }),
        { status: 422 },
      ),
    });
    renderWithProviders(<ContactForm open onOpenChange={() => {}} />);
    await userEvent.type(screen.getByLabelText(/^Name/), 'Dana');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Enter an email address, such as name@example.com.')).toBeInTheDocument();
  });
});
