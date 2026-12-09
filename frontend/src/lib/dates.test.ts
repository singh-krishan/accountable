import { describe, expect, it } from 'vitest';
import { isLate, isOverdue, todayISO, toLocalDateTime } from './dates';

const TODAY = '2026-12-07';

describe('late and overdue', () => {
  it('late means open and past the close date', () => {
    expect(isLate('proposal', '2026-12-06', TODAY)).toBe(true);
    expect(isLate('proposal', '2026-12-07', TODAY)).toBe(false);
    expect(isLate('won', '2026-01-01', TODAY)).toBe(false);
    expect(isLate('lost', '2026-01-01', TODAY)).toBe(false);
    expect(isLate('new', null, TODAY)).toBe(false);
  });
  it('overdue means not done and due before today', () => {
    expect(isOverdue('2026-12-06', false, TODAY)).toBe(true);
    expect(isOverdue('2026-12-06', true, TODAY)).toBe(false);
    expect(isOverdue('2026-12-07', false, TODAY)).toBe(false);
    expect(isOverdue(null, false, TODAY)).toBe(false);
  });
  it('uses the local date and time', () => {
    const d = new Date(2026, 0, 5, 7, 4);
    expect(todayISO(d)).toBe('2026-01-05');
    expect(toLocalDateTime(d)).toBe('2026-01-05T07:04');
  });
});
