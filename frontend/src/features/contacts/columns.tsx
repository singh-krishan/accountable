import { Link } from 'react-router';
import { createColumnHelper } from '@tanstack/react-table';
import type { Contact } from '../../api/types';
import { StatusBadge } from '../../components/badges';
import styles from '../../components/pages.module.css';
import { STATUS_LABEL, STATUSES } from '../../lib/stages';

const col = createColumnHelper<Contact>();
const statusOrder = (s: Contact['status']) => STATUSES.findIndex((x) => x.id === s);

export function contactColumns({ showOrganization = true } = {}) {
  return [
    col.accessor('name', {
      header: 'Name',
      cell: (c) => (
        <Link className={styles.link} to={`/contacts/${c.row.original.id}`}>
          {c.getValue()}
        </Link>
      ),
    }),
    ...(showOrganization
      ? [
          col.accessor('organization_name', {
            header: 'Organization',
            cell: (c) => {
              const id = c.row.original.organization_id;
              return id ? (
                <Link className={styles.subLink} to={`/organizations/${id}`}>
                  {c.getValue()}
                </Link>
              ) : (
                <span className="muted">No organization</span>
              );
            },
          }),
        ]
      : []),
    col.accessor('job_title', { header: 'Job title', cell: (c) => c.getValue() ?? '' }),
    col.accessor('email', {
      header: 'Email',
      cell: (c) =>
        c.getValue() ? (
          <a className={styles.subLink} href={`mailto:${c.getValue()}`}>
            {c.getValue()}
          </a>
        ) : (
          ''
        ),
    }),
    col.accessor('phone', { header: 'Phone', cell: (c) => <span className="mono">{c.getValue() ?? ''}</span> }),
    col.accessor((c) => STATUS_LABEL[c.status], {
      id: 'status',
      header: 'Status',
      sortingFn: (a, b) => statusOrder(a.original.status) - statusOrder(b.original.status),
      cell: (c) => <StatusBadge status={c.row.original.status} />,
    }),
  ];
}
