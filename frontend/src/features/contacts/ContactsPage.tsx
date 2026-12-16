import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { useContacts } from '../../api/hooks';
import type { Contact } from '../../api/types';
import { ConfirmDelete } from '../../components/ConfirmDelete';
import { DataTable } from '../../components/DataTable';
import { Loaded } from '../../components/states';
import { Button, PageHeader, Panel } from '../../components/ui';
import styles from '../../components/pages.module.css';
import { STATUSES, type StatusId } from '../../lib/stages';
import { ContactForm } from './ContactForm';
import { contactColumns } from './columns';

type Filter = 'all' | StatusId;

export function StatusTabs({
  contacts,
  value,
  onChange,
}: {
  contacts: Contact[];
  value: Filter;
  onChange: (f: Filter) => void;
}) {
  const tabs: { id: Filter; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: contacts.length },
    ...STATUSES.map((s) => ({
      id: s.id as Filter,
      label: s.label,
      count: contacts.filter((c) => c.status === s.id).length,
    })),
  ];
  return (
    <div role="tablist" aria-label="Filter by status" className={styles.tabs}>
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          aria-selected={value === t.id}
          className={styles.tab}
          onClick={() => onChange(t.id)}
        >
          {t.label} <span className={styles.tabCount}>{t.count}</span>
        </button>
      ))}
    </div>
  );
}

export function ContactsPage() {
  const query = useContacts();
  const [filter, setFilter] = useState<Filter>('all');
  const [editing, setEditing] = useState<Contact | null>(null);
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<number | null>(null);
  const columns = useMemo(() => contactColumns(), []);

  return (
    <>
      <PageHeader
        title="Contacts"
        sub="The people you deal with: leads, qualified contacts and customers"
        actions={
          <Button variant="primary" onClick={() => setAdding(true)}>
            <Plus size={16} aria-hidden="true" /> Add contact
          </Button>
        }
      />
      <Loaded query={query} label="contacts">
        {(contacts) => (
          <Panel aria-label="Contacts table">
            <DataTable
              data={filter === 'all' ? contacts : contacts.filter((c) => c.status === filter)}
              columns={columns}
              noun="contacts"
              rowName={(c) => c.name}
              rowHref={(c) => `/contacts/${c.id}`}
              onEdit={setEditing}
              onDelete={(c) => setDeleting(c.id)}
              onAdd={() => setAdding(true)}
              addLabel="Add contact"
              toolbar={<StatusTabs contacts={contacts} value={filter} onChange={setFilter} />}
              initialSort={[{ id: 'name', desc: false }]}
              emptyText={
                filter === 'all'
                  ? undefined
                  : `No ${filter === 'lead' ? 'leads' : filter === 'qualified' ? 'qualified contacts' : 'customers'} yet.`
              }
            />
          </Panel>
        )}
      </Loaded>
      <ContactForm
        open={adding || !!editing}
        contact={editing}
        onOpenChange={(open) => {
          if (!open) {
            setAdding(false);
            setEditing(null);
          }
        }}
      />
      <ConfirmDelete kind="contact" id={deleting} onClose={() => setDeleting(null)} />
    </>
  );
}
