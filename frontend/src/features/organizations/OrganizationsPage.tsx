import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { createColumnHelper } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { useOrganizations } from '../../api/hooks';
import type { Organization } from '../../api/types';
import { ConfirmDelete } from '../../components/ConfirmDelete';
import { DataTable } from '../../components/DataTable';
import { Money } from '../../components/badges';
import { Loaded } from '../../components/states';
import { Button, PageHeader, Panel } from '../../components/ui';
import styles from '../../components/pages.module.css';
import { OrganizationForm } from './OrganizationForm';

const col = createColumnHelper<Organization>();

export function websiteLabel(url: string) {
  return url.replace(/^https?:\/\//i, '').replace(/\/$/, '');
}

export function OrganizationsPage() {
  const query = useOrganizations();
  const [editing, setEditing] = useState<Organization | null>(null);
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<number | null>(null);

  const columns = useMemo(
    () => [
      col.accessor('name', {
        header: 'Name',
        cell: (c) => (
          <Link className={styles.link} to={`/organizations/${c.row.original.id}`}>
            {c.getValue()}
          </Link>
        ),
      }),
      col.accessor('industry', { header: 'Industry', cell: (c) => c.getValue() ?? '' }),
      col.accessor('website', {
        header: 'Website',
        cell: (c) => {
          const url = c.getValue();
          return url ? (
            <a className={styles.subLink} href={url} target="_blank" rel="noreferrer">
              {websiteLabel(url)}
            </a>
          ) : (
            ''
          );
        },
      }),
      col.accessor('contact_count', {
        header: 'Contacts',
        meta: { numeric: true },
        cell: (c) => <span className="mono">{c.getValue()}</span>,
      }),
      col.accessor('open_deal_count', {
        header: 'Open deals',
        meta: { numeric: true },
        cell: (c) => <span className="mono">{c.getValue()}</span>,
      }),
      col.accessor('open_value', {
        header: 'Open value',
        meta: { numeric: true },
        cell: (c) => <Money value={c.getValue()} />,
      }),
    ],
    [],
  );

  return (
    <>
      <PageHeader
        title="Organizations"
        sub="The companies you do business with"
        actions={
          <Button variant="primary" onClick={() => setAdding(true)}>
            <Plus size={16} aria-hidden="true" /> Add organization
          </Button>
        }
      />
      <Loaded query={query} label="organizations">
        {(organizations) => (
          <Panel aria-label="Organizations table">
            <DataTable
              data={organizations}
              columns={columns}
              noun="organizations"
              rowName={(o) => o.name}
              rowHref={(o) => `/organizations/${o.id}`}
              onEdit={setEditing}
              onDelete={(o) => setDeleting(o.id)}
              onAdd={() => setAdding(true)}
              addLabel="Add organization"
              initialSort={[{ id: 'name', desc: false }]}
            />
          </Panel>
        )}
      </Loaded>
      <OrganizationForm
        open={adding || !!editing}
        organization={editing}
        onOpenChange={(open) => {
          if (!open) {
            setAdding(false);
            setEditing(null);
          }
        }}
      />
      <ConfirmDelete kind="organization" id={deleting} onClose={() => setDeleting(null)} />
    </>
  );
}
