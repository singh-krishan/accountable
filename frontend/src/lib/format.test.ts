import { describe, expect, it } from 'vitest';
import {
  formatDate,
  formatDateLong,
  formatDateShort,
  formatDateTime,
  formatMoney,
  formatMoneyShort,
  formatRelative,
  parseLocal,
} from './format';

describe('money', () => {
  it('always shows the currency', () => {
    expect(formatMoney(48000)).toBe('$48,000 USD');
    expect(formatMoney(0)).toBe('$0 USD');
    expect(formatMoney(1234567)).toBe('$1,234,567 USD');
  });
  it('has a short form for cards and axes', () => {
    expect(formatMoneyShort(48000)).toBe('$48k');
    expect(formatMoneyShort(1_200_000)).toBe('$1.2M');
    expect(formatMoneyShort(2_000_000)).toBe('$2M');
    expect(formatMoneyShort(950)).toBe('$950');
    expect(formatMoneyShort(27500)).toBe('$28k');
  });
});

describe('dates', () => {
  it('reads ISO dates as local time, not UTC', () => {
    const d = parseLocal('2026-12-07');
    expect([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours()]).toEqual([2026, 11, 7, 0]);
  });
  it('formats dates', () => {
    expect(formatDate('2026-12-07')).toBe('Dec 7, 2026');
    expect(formatDateShort('2026-01-30')).toBe('Jan 30');
    expect(formatDateTime('2026-12-07T09:05:00')).toBe('Dec 7, 2026 at 09:05');
    expect(formatDate(null)).toBe('');
    expect(formatDateLong('2026-12-07')).toBe('Monday 7 December 2026');
    expect(formatDateLong(null)).toBe('');
  });
  it('formats relative times', () => {
    const now = new Date(2026, 11, 7, 12, 0);
    expect(formatRelative('2026-12-07T11:59:40', now)).toBe('Just now');
    expect(formatRelative('2026-12-07T11:30:00', now)).toBe('30 min ago');
    expect(formatRelative('2026-12-07T09:00:00', now)).toBe('3 h ago');
    expect(formatRelative('2026-12-05T12:00:00', now)).toBe('2 d ago');
    expect(formatRelative('2026-11-01T12:00:00', now)).toBe('Nov 1');
  });
});
