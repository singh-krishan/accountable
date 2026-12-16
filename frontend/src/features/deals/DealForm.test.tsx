import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { contact } from '../../test/factories';
import { mockApi, renderWithProviders } from '../../test/utils';
import { DealForm } from './DealForm';

const org = (id: number, name: string) => ({
  id,
  name,
  website: null,
  industry: null,
  notes: null,
  contact_count: 0,
  open_deal_count: 0,
  open_value: 0,
});
const routes = {
  'GET /api/organizations': [org(1, 'Northwind'), org(2, 'Southwind')],
  'GET /api/contacts': [
    contact({ id: 10, name: 'Dana Okafor', organization_id: 1 }),
    contact({ id: 11, name: 'Owen Price', organization_id: 2, organization_name: 'Southwind' }),
  ],
};

describe('DealForm', () => {
  it('names every missing required field (F-1, F-2)', async () => {
    const calls = mockApi(routes);
    renderWithProviders(<DealForm open onOpenChange={() => {}} />);
    await screen.findByRole('option', { name: 'Northwind' });
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Add a name, an organization and a value to save this deal.',
    );
    expect(calls.filter((c) => c.method !== 'GET')).toHaveLength(0);
  });

  it('checks value and probability are numbers in range', async () => {
    mockApi(routes);
    renderWithProviders(<DealForm open onOpenChange={() => {}} />);
    await userEvent.type(screen.getByLabelText(/^Value/), '-5');
    await userEvent.clear(screen.getByLabelText(/^Probability/));
    await userEvent.type(screen.getByLabelText(/^Probability/), '150');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Value must be a whole number of dollars, 0 or more.')).toBeInTheDocument();
    expect(screen.getByText('Probability must be between 0 and 100.')).toBeInTheDocument();
  });

  it('changing the stage fills in its probability (D-3)', async () => {
    mockApi(routes);
    renderWithProviders(<DealForm open onOpenChange={() => {}} />);
    expect(screen.getByLabelText(/^Probability/)).toHaveValue('10');
    await userEvent.selectOptions(screen.getByLabelText(/^Stage/), 'Proposal');
    expect(screen.getByLabelText(/^Probability/)).toHaveValue('50');
    await userEvent.selectOptions(screen.getByLabelText(/^Stage/), 'Lost');
    expect(screen.getByLabelText(/^Probability/)).toHaveValue('0');
  });

  it('starts at the stage it was opened from, and only offers contacts at the organization', async () => {
    const onOpenChange = vi.fn();
    const calls = mockApi({ ...routes, 'POST /api/deals': { id: 30 } });
    renderWithProviders(<DealForm open onOpenChange={onOpenChange} stage="negotiation" />);
    expect(screen.getByLabelText(/^Stage/)).toHaveValue('negotiation');
    expect(screen.getByLabelText(/^Probability/)).toHaveValue('75');
    await screen.findByRole('option', { name: 'Northwind' });
    await userEvent.selectOptions(screen.getByLabelText(/^Organization/), 'Northwind');
    expect(screen.queryByRole('option', { name: 'Owen Price' })).toBeNull();
    await userEvent.selectOptions(screen.getByLabelText('Main contact'), 'Dana Okafor');
    await userEvent.type(screen.getByLabelText(/^Name/), 'Fleet upgrade');
    await userEvent.type(screen.getByLabelText(/^Value/), '48,000');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(calls.find((c) => c.method === 'POST')!.body).toEqual({
      name: 'Fleet upgrade',
      organization_id: 1,
      contact_id: 10,
      stage: 'negotiation',
      value: 48000,
      probability: 75,
      close_date: null,
    });
  });

  it('shows the server’s field errors from a 422 (F-3)', async () => {
    mockApi({
      ...routes,
      'POST /api/deals': new Response(
        JSON.stringify({ errors: { contact_id: "The main contact must work at the deal's organization." } }),
        { status: 422 },
      ),
    });
    renderWithProviders(<DealForm open onOpenChange={() => {}} organizationId={1} />);
    await screen.findByRole('option', { name: 'Dana Okafor' });
    await userEvent.type(screen.getByLabelText(/^Name/), 'Fleet upgrade');
    await userEvent.type(screen.getByLabelText(/^Value/), '1000');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText("The main contact must work at the deal's organization.")).toBeInTheDocument();
  });
});
