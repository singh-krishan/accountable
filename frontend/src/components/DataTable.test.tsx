import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createColumnHelper } from '@tanstack/react-table';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../test/utils';
import { DataTable } from './DataTable';
import { stageOrder, type StageId } from '../lib/stages';

interface Row {
  name: string;
  value: number;
  close: string;
  stage: StageId;
}
const col = createColumnHelper<Row>();
const columns = [
  col.accessor('name', { header: 'Name' }),
  col.accessor('value', { header: 'Value', meta: { numeric: true } }),
  col.accessor('close', { header: 'Close date' }),
  col.accessor('stage', {
    header: 'Stage',
    sortingFn: (a, b) => stageOrder(a.original.stage) - stageOrder(b.original.stage),
  }),
];
const data: Row[] = [
  { name: 'Beta', value: 500, close: '2027-01-10', stage: 'won' },
  { name: 'alpha', value: 9000, close: '2026-12-01', stage: 'new' },
  { name: 'Gamma', value: 20, close: '2026-12-20', stage: 'proposal' },
];

function names() {
  return screen
    .getAllByRole('row')
    .slice(1)
    .map((r) => within(r).getAllByRole('cell')[0].textContent);
}

describe('DataTable', () => {
  it('filters as you type, ignoring case', async () => {
    renderWithProviders(<DataTable data={data} columns={columns} noun="deals" rowName={(r) => r.name} />);
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search deals' }), 'ALP');
    expect(names()).toEqual(['alpha']);
  });

  it('sorts text, numbers, dates and stage order, both ways', async () => {
    renderWithProviders(<DataTable data={data} columns={columns} noun="deals" rowName={(r) => r.name} />);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /^Value/ }));
    expect(names()).toEqual(['Gamma', 'Beta', 'alpha']);
    expect(screen.getByRole('columnheader', { name: /Value/ })).toHaveAttribute('aria-sort', 'ascending');
    await user.click(screen.getByRole('button', { name: /^Value/ }));
    expect(names()).toEqual(['alpha', 'Beta', 'Gamma']);
    await user.click(screen.getByRole('button', { name: /^Close date/ }));
    expect(names()).toEqual(['alpha', 'Gamma', 'Beta']);
    await user.click(screen.getByRole('button', { name: /^Stage/ }));
    expect(names()).toEqual(['alpha', 'Gamma', 'Beta']);
    await user.click(screen.getByRole('button', { name: /^Name/ }));
    expect(names()).toEqual(['alpha', 'Beta', 'Gamma']);
  });

  it('has edit and delete on each row', async () => {
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    renderWithProviders(
      <DataTable
        data={data}
        columns={columns}
        noun="deals"
        rowName={(r) => r.name}
        onEdit={onEdit}
        onDelete={onDelete}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Edit Gamma' }));
    await userEvent.click(screen.getByRole('button', { name: 'Delete Beta' }));
    expect(onEdit).toHaveBeenCalledWith(data[2]);
    expect(onDelete).toHaveBeenCalledWith(data[0]);
  });

  it('says when there is nothing yet, and when nothing matches', async () => {
    const onAdd = vi.fn();
    const { unmount } = renderWithProviders(
      <DataTable data={[]} columns={columns} noun="deals" rowName={(r) => r.name} onAdd={onAdd} addLabel="Add deal" />,
    );
    expect(screen.getByText('No deals yet.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Add deal' }));
    expect(onAdd).toHaveBeenCalled();
    unmount();
    renderWithProviders(<DataTable data={data} columns={columns} noun="deals" rowName={(r) => r.name} />);
    await userEvent.type(screen.getByRole('searchbox'), 'zzz');
    expect(screen.getByText('No deals match “zzz”.')).toBeInTheDocument();
  });
});
