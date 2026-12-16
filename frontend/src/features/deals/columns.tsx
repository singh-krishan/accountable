import { Link } from 'react-router';
import { createColumnHelper } from '@tanstack/react-table';
import type { Deal } from '../../api/types';
import { DateText, LateBadge, Money, StageBadge } from '../../components/badges';
import styles from '../../components/pages.module.css';
import { STAGE, stageOrder } from '../../lib/stages';

const col = createColumnHelper<Deal>();

export function dealColumns({ showOrganization = true, showContact = true, compact = false } = {}) {
  return [
    col.accessor('name', {
      header: 'Name',
      cell: (c) => (
        <Link className={styles.link} to={`/deals/${c.row.original.id}`}>
          {c.getValue()}
        </Link>
      ),
    }),
    ...(showOrganization
      ? [
          col.accessor('organization_name', {
            header: 'Organization',
            cell: (c) => (
              <Link className={styles.subLink} to={`/organizations/${c.row.original.organization_id}`}>
                {c.getValue()}
              </Link>
            ),
          }),
        ]
      : []),
    ...(showContact
      ? [
          col.accessor('contact_name', {
            header: 'Main contact',
            cell: (c) => {
              const id = c.row.original.contact_id;
              return id ? (
                <Link className={styles.subLink} to={`/contacts/${id}`}>
                  {c.getValue()}
                </Link>
              ) : (
                ''
              );
            },
          }),
        ]
      : []),
    col.accessor((d) => STAGE[d.stage].label, {
      id: 'stage',
      header: 'Stage',
      sortingFn: (a, b) => stageOrder(a.original.stage) - stageOrder(b.original.stage),
      cell: (c) => <StageBadge stage={c.row.original.stage} />,
    }),
    col.accessor('value', { header: 'Value', meta: { numeric: true }, cell: (c) => <Money value={c.getValue()} /> }),
    ...(compact
      ? []
      : [
          col.accessor('probability', {
            header: 'Probability',
            meta: { numeric: true },
            cell: (c) => <span className="mono">{c.getValue()}%</span>,
          }),
          col.accessor('expected', {
            header: 'Expected',
            meta: { numeric: true },
            cell: (c) => <Money value={c.getValue()} />,
          }),
        ]),
    col.accessor('close_date', {
      header: 'Close date',
      cell: (c) => (
        <span className={styles.lateCell}>
          <DateText value={c.getValue()} />
          {c.row.original.late && <LateBadge />}
        </span>
      ),
    }),
  ];
}
