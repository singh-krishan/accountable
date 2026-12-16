import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createElement, type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { toast } from 'sonner';
import { keys, useMoveDeal } from '../../api/hooks';
import type { Deal } from '../../api/types';
import { deal } from '../../test/factories';
import { mockApi } from '../../test/utils';
import { column, moveCard, openSummary, summarize, visibleCards } from './board';

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

const TODAY = '2026-12-07';

const board: Deal[] = [
  deal({ id: 1, stage: 'new', position: 0, value: 10000, probability: 10, expected: 1000 }),
  deal({ id: 2, stage: 'new', position: 1, value: 20000, probability: 10, expected: 2000 }),
  deal({ id: 3, stage: 'new', position: 2, value: 30000, probability: 10, expected: 3000 }),
  deal({
    id: 4,
    stage: 'proposal',
    position: 0,
    value: 40000,
    probability: 50,
    expected: 20000,
    close_date: '2026-12-01',
    late: true,
  }),
  deal({ id: 5, stage: 'won', position: 0, value: 50000, probability: 100, expected: 50000, close_date: '2026-11-01' }),
];

const ids = (deals: Deal[], stage: Deal['stage']) => column(deals, stage).map((d) => d.id);

describe('moveCard', () => {
  it('reorders within a column and numbers positions 0..n-1', () => {
    const after = moveCard(board, 3, 'new', 0, TODAY);
    expect(ids(after, 'new')).toEqual([3, 1, 2]);
    expect(column(after, 'new').map((d) => d.position)).toEqual([0, 1, 2]);
    expect(after.find((d) => d.id === 3)!.probability).toBe(10);
  });

  it('moving to another column changes the stage, probability and expected revenue', () => {
    const after = moveCard(board, 1, 'proposal', 1, TODAY);
    const moved = after.find((d) => d.id === 1)!;
    expect(moved).toMatchObject({ stage: 'proposal', probability: 50, expected: 5000, position: 1 });
    expect(ids(after, 'proposal')).toEqual([4, 1]);
    expect(ids(after, 'new')).toEqual([2, 3]);
    expect(column(after, 'new').map((d) => d.position)).toEqual([0, 1]);
  });

  it('Won takes the card on top with today as its close date, and clears late', () => {
    const after = moveCard(board, 4, 'won', 5, TODAY);
    expect(ids(after, 'won')).toEqual([4, 5]);
    expect(after.find((d) => d.id === 4)).toMatchObject({
      probability: 100,
      expected: 40000,
      close_date: TODAY,
      late: false,
    });
  });

  it('Lost sets probability 0', () => {
    const after = moveCard(board, 2, 'lost', 0, TODAY);
    expect(after.find((d) => d.id === 2)).toMatchObject({
      stage: 'lost',
      probability: 0,
      expected: 0,
      close_date: TODAY,
    });
  });

  it('recalculates column and board totals straight away (P-4)', () => {
    expect(openSummary(board)).toEqual({ count: 4, value: 100000, expected: 26000 });
    const after = moveCard(board, 4, 'won', 0, TODAY);
    expect(openSummary(after)).toEqual({ count: 3, value: 60000, expected: 6000 });
    expect(summarize(column(after, 'won'))).toEqual({ count: 2, value: 90000, expected: 90000 });
  });

  it('leaves the board alone for an unknown card', () => {
    expect(moveCard(board, 99, 'won', 0, TODAY)).toBe(board);
  });
});

describe('visibleCards (P-6)', () => {
  // Board order puts the oldest close date on top, as after a reorder by hand.
  const won = [
    deal({ id: 11, stage: 'won', position: 0, close_date: '2026-01-10' }),
    deal({ id: 12, stage: 'won', position: 1, close_date: '2026-11-02' }),
    deal({ id: 13, stage: 'won', position: 2, close_date: '2026-06-15' }),
    deal({ id: 14, stage: 'won', position: 3, close_date: '2026-12-01' }),
    deal({ id: 15, stage: 'won', position: 4, close_date: '2026-09-20' }),
    deal({ id: 16, stage: 'won', position: 5, close_date: '2026-03-03' }),
  ];
  const shownIds = (deals: Deal[]) => deals.map((d) => d.id);

  it('shows the latest by close date, in board order', () => {
    expect(shownIds(visibleCards(won, 4))).toEqual([12, 13, 14, 15]);
  });
  it('keeps a pinned card in view as well', () => {
    expect(shownIds(visibleCards(won, 4, 11))).toEqual([11, 12, 13, 14, 15]);
  });
  it('shows every card when they fit, or when expanded', () => {
    expect(shownIds(visibleCards(won.slice(0, 3), 4))).toEqual([11, 12, 13]);
    expect(visibleCards(won, Infinity)).toHaveLength(6);
  });
});

describe('useMoveDeal', () => {
  function setup() {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
    client.setQueryData(keys.deals, board);
    const wrapper = ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client }, children);
    return { client, ...renderHook(() => useMoveDeal(), { wrapper }) };
  }

  it('shows the move at once (P-3)', async () => {
    let release: (r: Response) => void = () => {};
    mockApi({ 'POST /api/deals/1/move': () => new Promise<Response>((r) => (release = r)), 'GET /api/deals': board });
    const { client, result } = setup();
    act(() => result.current.mutate({ id: 1, stage: 'qualified', index: 0 }));
    await waitFor(() =>
      expect(client.getQueryData<Deal[]>(keys.deals)!.find((d) => d.id === 1)!.stage).toBe('qualified'),
    );
    release(new Response('{}', { status: 200 }));
  });

  it('puts the board back when the save fails (P-3)', async () => {
    mockApi({ 'POST /api/deals/1/move': new Response(JSON.stringify({ detail: 'Deal not found.' }), { status: 404 }) });
    const { client, result } = setup();
    // Keep the refresh after the failure from replacing what we check.
    client.setQueryDefaults(keys.deals, { queryFn: () => new Promise(() => {}) });
    act(() => result.current.mutate({ id: 1, stage: 'won', index: 0 }));
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(client.getQueryData<Deal[]>(keys.deals)).toEqual(board);
    expect(toast.error).toHaveBeenCalledWith(
      expect.stringMatching(/^Couldn't move .+, so it's back where it was\. Deal not found\.$/),
    );
  });
});
