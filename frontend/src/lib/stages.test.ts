import { describe, expect, it } from 'vitest';
import { OPEN_STAGES, STAGE, STAGES, stageOrder } from './stages';

describe('stages', () => {
  it('are in pipeline order with the usual probabilities', () => {
    expect(STAGES.map((s) => [s.id, s.probability])).toEqual([
      ['new', 10],
      ['qualified', 25],
      ['proposal', 50],
      ['negotiation', 75],
      ['won', 100],
      ['lost', 0],
    ]);
    expect(OPEN_STAGES).toEqual(['new', 'qualified', 'proposal', 'negotiation']);
    expect(stageOrder('won')).toBe(4);
  });
  it('use the colors chosen in the spec, keeping Raspberry for alerts', () => {
    expect(STAGES.map((s) => s.color)).toEqual(['#118AB2', '#FFC145', '#F78C6B', '#073B4C', '#06D6A0', '#CDD8DB']);
    expect(STAGES.some((s) => s.color.toUpperCase() === '#EF476F')).toBe(false);
    expect(STAGE.new.ink).toBe('#FFFFFF');
    expect(STAGE.qualified.ink).toBe('#073B4C');
  });
});
