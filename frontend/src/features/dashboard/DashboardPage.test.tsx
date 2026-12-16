import { cloneElement, isValidElement, type ReactElement, type ReactNode } from 'react';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Dashboard } from '../../api/types';
import { activity } from '../../test/factories';
import { mockApi, renderWithProviders } from '../../test/utils';
import { DashboardPage } from './DashboardPage';

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

// jsdom has no layout, so give the charts a fixed size in place of measuring their container.
vi.mock('recharts', async (importOriginal) => {
  const recharts = await importOriginal<typeof import('recharts')>();
  return {
    ...recharts,
    ResponsiveContainer: ({ children }: { children: ReactNode }) =>
      isValidElement(children)
        ? cloneElement(children as ReactElement<{ width: number; height: number }>, { width: 800, height: 270 })
        : null,
  };
});

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const dashboard: Dashboard = {
  today: '2026-12-07',
  totals: {
    open_value: 210000,
    open_count: 8,
    expected: 64000,
    late_count: 2,
    won_value: 390000,
    won_count: 13,
    lost_count: 4,
    win_rate: 76,
  },
  months: MONTHS.map((label, i) => ({
    month: `2026-${String(i + 1).padStart(2, '0')}`,
    label,
    revenue: i === 5 ? 90000 : i * 1000,
    won: i % 3,
    lost: i % 2,
  })),
  funnel: [
    { stage: 'new', value: 400000, count: 25 },
    { stage: 'qualified', value: 300000, count: 18 },
    { stage: 'proposal', value: 200000, count: 1 },
    { stage: 'negotiation', value: 0, count: 0 },
    { stage: 'won', value: 0, count: 0 },
  ],
  follow_ups: {
    overdue: [activity({ id: 1, description: 'Chase the signed quote', follow_up_date: '2026-12-01', deal_id: 7 })],
    upcoming: [
      activity({
        id: 2,
        kind: 'call',
        description: 'Call Dana back',
        follow_up_date: '2026-12-10',
        deal_id: null,
        deal_name: null,
        contact_id: 5,
        contact_name: 'Dana Okafor',
      }),
    ],
  },
  recent: [
    activity({
      id: 3,
      kind: 'stage_change',
      description: 'Moved from Proposal to Negotiation',
      from_stage: 'proposal',
      to_stage: 'negotiation',
      occurred_at: '2026-12-06T15:00:00',
    }),
    activity({ id: 4, kind: 'email', description: 'Sent the contract', occurred_at: '2026-12-05T10:00:00' }),
    activity({
      id: 5,
      description: 'An orphaned note',
      deal_id: null,
      deal_name: null,
      occurred_at: '2026-12-04T10:00:00',
    }),
  ],
};

afterEach(() => vi.useRealTimers());

describe('DashboardPage', () => {
  it('shows the headline figures (DB-1)', async () => {
    mockApi({ 'GET /api/dashboard': dashboard });
    renderWithProviders(<DashboardPage />);
    expect(await screen.findByTestId('kpi-open-pipeline')).toHaveTextContent('$210,000 USD');
    expect(screen.getByText('8 open deals · 2 late')).toBeInTheDocument();
    expect(screen.getByTestId('kpi-expected-revenue')).toHaveTextContent('$64,000 USD');
    expect(screen.getByTestId('kpi-revenue-won')).toHaveTextContent('$390,000 USD');
    expect(screen.getByTestId('kpi-deals-won')).toHaveTextContent('13');
    expect(screen.getByText('76% win rate · 4 lost')).toBeInTheDocument();
    expect(screen.getByText(/7 December 2026/)).toBeInTheDocument();
  });

  it('draws both charts, with every month described for screen readers (DB-2, DB-3)', async () => {
    mockApi({ 'GET /api/dashboard': dashboard });
    const { container } = renderWithProviders(<DashboardPage />);
    const line = await screen.findByRole('img', { name: /Revenue won by month: Jan \$0 USD, Feb \$1,000 USD/ });
    expect(line).toHaveAccessibleName(expect.stringContaining('Jun $90,000 USD'));
    expect(screen.getByRole('img', { name: /Deals won and lost by month: Jan 0 won, 0 lost; Feb 1 won, 1 lost/ }));
    // The peak month and the latest month carry labels; the latest month's dot is solid.
    await waitFor(() => expect(container.querySelectorAll('svg text').length).toBeGreaterThan(0));
    expect(within(line).getByText('$90k')).toBeInTheDocument();
    expect(within(line).getByText('$11k')).toBeInTheDocument();
    expect(line.querySelectorAll('circle[fill="#06D6A0"]').length).toBeGreaterThan(0);
  });

  it('shows the funnel with each stage’s value, count and share of the stage before (DB-4)', async () => {
    mockApi({ 'GET /api/dashboard': dashboard });
    renderWithProviders(<DashboardPage />);
    const funnel = await screen.findByRole('list', { name: 'Sales funnel' });
    const rows = within(funnel).getAllByRole('listitem');
    expect(rows[0]).toHaveTextContent('New$400,000 USD25 deals');
    expect(rows[1]).toHaveTextContent('75%');
    expect(rows[2]).toHaveTextContent('1 deal');
    expect(rows[4]).toHaveTextContent('Won$0 USD0 deals');
    expect(screen.getByText('0% of value won')).toBeInTheDocument();
  });

  it('lists overdue follow-ups before upcoming ones, with links and a done tick box (DB-5)', async () => {
    const calls = mockApi({
      'GET /api/dashboard': dashboard,
      'PATCH /api/activities/2': { ...dashboard.follow_ups.upcoming[0], done: true },
    });
    renderWithProviders(<DashboardPage />);
    const list = await screen.findByRole('list', { name: 'Follow-ups' });
    const items = within(list).getAllByTestId('follow-up');
    expect(items[0]).toHaveTextContent('Chase the signed quote');
    expect(within(items[0]).getByText('Overdue')).toBeInTheDocument();
    expect(within(items[0]).getByRole('link', { name: 'Fleet upgrade' })).toHaveAttribute('href', '/deals/7');
    expect(within(items[1]).getByRole('link', { name: 'Dana Okafor' })).toHaveAttribute('href', '/contacts/5');
    expect(screen.getByText('1 overdue · 1 in the next 14 days')).toBeInTheDocument();
    await userEvent.click(within(items[1]).getByRole('checkbox'));
    await waitFor(() =>
      expect(calls).toContainEqual({ method: 'PATCH', path: '/api/activities/2', body: { done: true } }),
    );
  });

  it('lists recent activity, showing a stage change by its stages (DB-6)', async () => {
    mockApi({ 'GET /api/dashboard': dashboard });
    renderWithProviders(<DashboardPage />);
    const list = await screen.findByRole('list', { name: 'Recent activity' });
    const items = within(list).getAllByRole('listitem');
    expect(within(items[0]).getByText('Proposal')).toBeInTheDocument();
    expect(within(items[0]).getByText('Negotiation')).toBeInTheDocument();
    expect(items[1]).toHaveTextContent('Sent the contract');
    expect(within(items[2]).queryByRole('link')).toBeNull();
  });

  it('says so when nothing is due or logged, and when nothing has closed', async () => {
    mockApi({
      'GET /api/dashboard': {
        ...dashboard,
        totals: { ...dashboard.totals, open_count: 1, win_rate: null },
        funnel: dashboard.funnel.map((f) => ({ ...f, value: 0, count: 0 })),
        follow_ups: { overdue: [], upcoming: [] },
        recent: [],
      },
    });
    renderWithProviders(<DashboardPage />);
    expect(await screen.findByText('None closed yet')).toBeInTheDocument();
    expect(screen.getByText('1 open deal · 2 late')).toBeInTheDocument();
    expect(screen.getByText(/No follow-ups due/)).toBeInTheDocument();
    expect(screen.getByText('Nothing logged yet.')).toBeInTheDocument();
    expect(screen.queryByText(/of value won/)).toBeNull();
  });

  it.each([
    [9, 'Good morning'],
    [14, 'Good afternoon'],
    [20, 'Good evening'],
  ])('greets by the time of day (%s:00)', (hour, text) => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 7, hour));
    mockApi({ 'GET /api/dashboard': dashboard });
    renderWithProviders(<DashboardPage />);
    expect(screen.getByText(text)).toBeInTheDocument();
  });
});
