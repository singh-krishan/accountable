import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Link } from 'react-router';
import type { Deal } from '../../api/types';
import { LateBadge } from '../../components/badges';
import { formatDateShort, formatMoney, formatMoneyShort } from '../../lib/format';
import { isOpenStage } from '../../lib/stages';
import styles from './Pipeline.module.css';

function initials(name: string) {
  return name
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export function DealCard({ deal, overlay, dragging }: { deal: Deal; overlay?: boolean; dragging?: boolean }) {
  return (
    <article
      className={`${styles.card} ${isOpenStage(deal.stage) ? '' : styles.cardClosed} ${overlay ? styles.lifted : ''} ${dragging ? styles.placeholder : ''}`}
      aria-label={`${deal.name}, ${deal.organization_name}, ${formatMoney(deal.value)}${deal.late ? ', late' : ''}`}
    >
      <Link to={`/deals/${deal.id}`} className={styles.cardName} draggable={false}>
        {deal.name}
      </Link>
      <p className={styles.cardOrg}>{deal.organization_name}</p>
      <div className={styles.cardFoot}>
        {deal.contact_name && (
          <span className={styles.avatar} title={deal.contact_name}>
            {initials(deal.contact_name)}
          </span>
        )}
        <span className={styles.cardValue} title={formatMoney(deal.value)}>
          {formatMoneyShort(deal.value)}
        </span>
        {deal.late && <LateBadge />}
        {deal.close_date && <span className={styles.cardDate}>{formatDateShort(deal.close_date)}</span>}
      </div>
    </article>
  );
}

export function SortableDealCard({ deal }: { deal: Deal }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: deal.id });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={styles.sortable}
      data-testid="deal-card"
      data-deal-id={deal.id}
      {...attributes}
      {...listeners}
      aria-roledescription="Deal card. Press space to move it."
    >
      <DealCard deal={deal} dragging={isDragging} />
    </div>
  );
}
