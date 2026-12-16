import type { Deal } from '../../api/types';
import { todayISO } from '../../lib/dates';
import { STAGE, STAGES, isOpenStage, stageOrder, type StageId } from '../../lib/stages';

/** One board column's deals, top to bottom. */
export function column(deals: Deal[], stage: StageId): Deal[] {
  return deals.filter((d) => d.stage === stage).sort((a, b) => a.position - b.position || a.id - b.id);
}

export interface Summary {
  count: number;
  value: number;
  expected: number;
}

export function summarize(deals: Deal[]): Summary {
  return {
    count: deals.length,
    value: deals.reduce((t, d) => t + d.value, 0),
    expected: deals.reduce((t, d) => t + d.expected, 0),
  };
}

/** Totals for the deals still open (spec P-4). */
export function openSummary(deals: Deal[]): Summary {
  return summarize(deals.filter((d) => isOpenStage(d.stage)));
}

function expectedRevenue(value: number, probability: number): number {
  return Math.floor((value * probability + 50) / 100);
}

/**
 * The board after moving a card, worked out in the browser so it changes at once.
 * Mirrors the backend's move rules: a new stage takes its usual probability, Won and Lost
 * set today's close date and put the card on top, and positions run 0..n-1.
 */
export function moveCard(deals: Deal[], id: number, stage: StageId, index: number, today = todayISO()): Deal[] {
  const card = deals.find((d) => d.id === id);
  if (!card) return deals;
  const across = card.stage !== stage;
  let moved: Deal = card;
  if (across) {
    const probability = STAGE[stage].probability;
    const closeDate = isOpenStage(stage) ? card.close_date : today;
    moved = {
      ...card,
      stage,
      probability,
      close_date: closeDate,
      expected: expectedRevenue(card.value, probability),
      late: isOpenStage(stage) && !!closeDate && closeDate < today,
    };
    if (!isOpenStage(stage)) index = 0;
  }
  const target = column(deals, stage).filter((d) => d.id !== id);
  target.splice(Math.max(0, Math.min(index, target.length)), 0, moved);
  const renumbered = new Map<number, Deal>();
  target.forEach((d, position) => renumbered.set(d.id, { ...d, position }));
  if (across)
    column(deals, card.stage)
      .filter((d) => d.id !== id)
      .forEach((d, position) => renumbered.set(d.id, { ...d, position }));
  return deals
    .map((d) => renumbered.get(d.id) ?? d)
    .sort((a, b) => stageOrder(a.stage) - stageOrder(b.stage) || a.position - b.position || a.id - b.id);
}

/**
 * The cards a column shows. Past `limit`, it shows the latest `limit` by close date (spec P-6),
 * kept in board order, plus any card pinned in view (one being dragged or just dropped).
 */
export function visibleCards(deals: Deal[], limit: number, pinned: number | null = null): Deal[] {
  if (deals.length <= limit) return deals;
  const latest = new Set(
    [...deals]
      .sort((a, b) => (b.close_date ?? '').localeCompare(a.close_date ?? '') || a.position - b.position || a.id - b.id)
      .slice(0, limit)
      .map((d) => d.id),
  );
  return deals.filter((d) => latest.has(d.id) || d.id === pinned);
}

export { STAGES };
