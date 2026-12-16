import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Plus } from 'lucide-react';
import type { Deal } from '../../api/types';
import { formatMoneyShort } from '../../lib/format';
import type { Stage } from '../../lib/stages';
import { summarize, visibleCards } from './board';
import { SortableDealCard } from './DealCard';
import styles from './Pipeline.module.css';

export function StageColumn({
  stage,
  droppableId,
  deals,
  totalsFrom,
  limit,
  expanded,
  onShowAll,
  pinnedId,
  onAdd,
}: {
  stage: Stage;
  droppableId: string;
  /** The cards to show, top to bottom (including one being dragged over). */
  deals: Deal[];
  /** The column's deals as saved: its totals always cover all of them (spec P-6). */
  totalsFrom: Deal[];
  limit: number;
  expanded: boolean;
  onShowAll: () => void;
  /** A card to keep in view past the limit: one being dragged, or just dropped. */
  pinnedId: number | null;
  onAdd: () => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: droppableId });
  const totals = summarize(totalsFrom);
  const shown = visibleCards(deals, limit, pinnedId);
  const hidden = deals.length - shown.length;
  const headingId = `column-${stage.id}`;

  return (
    <section
      ref={setNodeRef}
      className={`${styles.column} ${stage.open ? '' : styles.closed} ${isOver ? styles.over : ''}`}
      aria-labelledby={headingId}
      data-testid={`column-${stage.id}`}
    >
      <header className={styles.columnHead}>
        <h2 id={headingId} className={styles.columnTitle}>
          <i style={{ background: stage.color }} aria-hidden="true" />
          {stage.label}
          <span className={styles.count} data-testid="column-count">
            {totals.count}
          </span>
        </h2>
        <div className={styles.figures}>
          <span>
            Value <b data-testid="column-value">{formatMoneyShort(totals.value)}</b>
          </span>
          <span>
            Expected <b data-testid="column-expected">{formatMoneyShort(totals.expected)}</b>
          </span>
        </div>
      </header>
      <SortableContext id={droppableId} items={shown.map((d) => d.id)} strategy={verticalListSortingStrategy}>
        <ul className={styles.cards}>
          {shown.map((deal) => (
            <li key={deal.id}>
              <SortableDealCard deal={deal} />
            </li>
          ))}
        </ul>
      </SortableContext>
      {(hidden > 0 || expanded) && (
        <button type="button" className={styles.more} onClick={onShowAll}>
          {expanded ? 'Show fewer' : `Show all ${deals.length}`}
        </button>
      )}
      <button type="button" className={styles.add} onClick={onAdd} aria-label={`Add deal to ${stage.label}`}>
        <Plus size={14} aria-hidden="true" /> Add deal
      </button>
    </section>
  );
}
