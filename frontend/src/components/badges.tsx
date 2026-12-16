import { AlertCircle } from 'lucide-react';
import { STAGE, STATUS_LABEL, type StageId, type StatusId } from '../lib/stages';
import { formatDate, formatMoney } from '../lib/format';
import { Badge } from './ui';

export function StageBadge({ stage }: { stage: StageId }) {
  const s = STAGE[stage];
  return (
    <Badge color={s.badge ?? s.color} ink={s.ink}>
      {s.label}
    </Badge>
  );
}

const STATUS_COLORS: Record<StatusId, [string, string]> = {
  lead: ['rgb(17 138 178 / 0.12)', '#0B6A8A'],
  qualified: ['rgb(255 193 69 / 0.28)', '#8A6100'],
  customer: ['rgb(6 214 160 / 0.18)', '#047A5C'],
};

export function StatusBadge({ status }: { status: StatusId }) {
  const [bg, ink] = STATUS_COLORS[status];
  return (
    <Badge color={bg} ink={ink} pill>
      {STATUS_LABEL[status]}
    </Badge>
  );
}

export function LateBadge() {
  return (
    <Badge color="var(--alert-strong)" ink="#fff" pill>
      <AlertCircle size={12} aria-hidden="true" /> Late
    </Badge>
  );
}

export function OverdueBadge() {
  return (
    <Badge color="var(--alert-strong)" ink="#fff" pill>
      <AlertCircle size={12} aria-hidden="true" /> Overdue
    </Badge>
  );
}

export function Money({ value }: { value: number }) {
  return <span className="mono">{formatMoney(value)}</span>;
}

export function DateText({ value }: { value: string | null }) {
  if (!value) return <span className="muted">—</span>;
  return <span className="mono">{formatDate(value)}</span>;
}
