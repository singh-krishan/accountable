import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { mockApi } from './test/utils';
import { App } from './App';

const dashboard = {
  today: '2026-12-07',
  totals: {
    open_value: 0,
    open_count: 0,
    expected: 0,
    late_count: 0,
    won_value: 0,
    won_count: 0,
    lost_count: 0,
    win_rate: null,
  },
  months: [],
  funnel: [],
  follow_ups: { overdue: [], upcoming: [] },
  recent: [],
};

afterEach(() => window.history.pushState({}, '', '/'));

describe('App', () => {
  it('opens on the dashboard, and the sidebar reaches each section', async () => {
    mockApi({ 'GET /api/dashboard': dashboard, 'GET /api/organizations': [], 'GET /api/deals': [] });
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: /Organizations/ }));
    expect(await screen.findByRole('heading', { name: 'Organizations' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: /Pipeline/ }));
    expect(await screen.findByRole('heading', { name: 'Pipeline' })).toBeInTheDocument();
  });

  it('says when a page does not exist, with a way back', async () => {
    window.history.pushState({}, '', '/nowhere');
    mockApi({});
    render(<App />);
    expect(await screen.findByText('This page does not exist.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to the dashboard' })).toHaveAttribute('href', '/');
  });

  it('starts from main.tsx into the #root element', async () => {
    mockApi({ 'GET /api/dashboard': dashboard });
    const root = document.createElement('div');
    root.id = 'root';
    document.body.appendChild(root);
    await act(async () => {
      await import('./main');
    });
    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
    expect(root).toContainElement(screen.getByRole('heading', { name: 'Dashboard' }));
  });
});
