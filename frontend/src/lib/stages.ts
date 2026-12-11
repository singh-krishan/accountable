export type StageId = 'new' | 'qualified' | 'proposal' | 'negotiation' | 'won' | 'lost';
export type StatusId = 'lead' | 'qualified' | 'customer';

export interface Stage {
  id: StageId;
  label: string;
  /** Fill color (brand). */
  color: string;
  /** Text on that fill. */
  ink: string;
  /** Badge fill, where the brand fill is too light for its text. */
  badge?: string;
  probability: number;
  open: boolean;
}

/** Stage colors decided in docs/spec.md concern 1. Raspberry is kept for alerts only. */
export const STAGES: Stage[] = [
  { id: 'new', label: 'New', color: '#118AB2', badge: '#0E7396', ink: '#FFFFFF', probability: 10, open: true },
  { id: 'qualified', label: 'Qualified', color: '#FFC145', ink: '#073B4C', probability: 25, open: true },
  { id: 'proposal', label: 'Proposal', color: '#F78C6B', ink: '#073B4C', probability: 50, open: true },
  { id: 'negotiation', label: 'Negotiation', color: '#073B4C', ink: '#FFFFFF', probability: 75, open: true },
  { id: 'won', label: 'Won', color: '#06D6A0', ink: '#073B4C', probability: 100, open: false },
  { id: 'lost', label: 'Lost', color: '#CDD8DB', ink: '#073B4C', probability: 0, open: false },
];

export const STAGE: Record<StageId, Stage> = Object.fromEntries(STAGES.map((s) => [s.id, s])) as Record<StageId, Stage>;
export const OPEN_STAGES = STAGES.filter((s) => s.open).map((s) => s.id);

export function stageOrder(id: StageId): number {
  return STAGES.findIndex((s) => s.id === id);
}

export function isOpenStage(id: StageId): boolean {
  return STAGE[id].open;
}

export const STATUSES: { id: StatusId; label: string }[] = [
  { id: 'lead', label: 'Lead' },
  { id: 'qualified', label: 'Qualified' },
  { id: 'customer', label: 'Customer' },
];

export const STATUS_LABEL: Record<StatusId, string> = { lead: 'Lead', qualified: 'Qualified', customer: 'Customer' };

/** How many cards the Won and Lost columns show before "Show all" (spec P-6). */
export const CLOSED_COLUMN_LIMIT = 4;
