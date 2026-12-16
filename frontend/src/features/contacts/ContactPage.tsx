import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft, Pencil, Plus, Trash2 } from 'lucide-react';
import { useContact, useContactTimeline } from '../../api/hooks';
import type { Deal } from '../../api/types';
import { LogActivity } from '../../components/ActivityForm';
import { ConfirmDelete } from '../../components/ConfirmDelete';
import { DataTable } from '../../components/DataTable';
import { StatusBadge } from '../../components/badges';
import { Loaded } from '../../components/states';
import { Timeline } from '../../components/Timeline';
import { Button, Facts, Panel } from '../../components/ui';
import styles from '../../components/pages.module.css';
import { DealForm } from '../deals/DealForm';
import { dealColumns } from '../deals/columns';
import { ContactForm } from './ContactForm';

export function ContactPage() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const query = useContact(id);
  const timeline = useContactTimeline(id);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState<{ kind: 'contact' | 'deal'; id: number } | null>(null);
  const [dealForm, setDealForm] = useState<{ deal: Deal | null } | null>(null);
  const columns = useMemo(() => dealColumns({ showContact: false, showOrganization: false, compact: true }), []);

  return (
    <>
      <Link to="/contacts" className={styles.eyebrow}>
        <ArrowLeft size={14} aria-hidden="true" /> Contacts
      </Link>
      <Loaded query={query} label="contact">
        {(contact) => (
          <>
            <Panel aria-label="Contact details">
              <div className={styles.headPanel}>
                <div>
                  <div className={styles.titleRow}>
                    <h1>{contact.name}</h1>
                    <StatusBadge status={contact.status} />
                  </div>
                  <Facts
                    items={[
                      {
                        label: 'Organization',
                        value: contact.organization_id ? (
                          <Link to={`/organizations/${contact.organization_id}`}>{contact.organization_name}</Link>
                        ) : (
                          'No organization'
                        ),
                      },
                      { label: 'Job title', value: contact.job_title },
                      {
                        label: 'Email',
                        value: contact.email ? <a href={`mailto:${contact.email}`}>{contact.email}</a> : null,
                      },
                      { label: 'Phone', value: contact.phone ? <span className="mono">{contact.phone}</span> : null },
                    ]}
                  />
                </div>
                <div className={styles.actions}>
                  <Button onClick={() => setEditing(true)}>
                    <Pencil size={15} aria-hidden="true" /> Edit
                  </Button>
                  <Button variant="plain" onClick={() => setDeleting({ kind: 'contact', id: contact.id })}>
                    <Trash2 size={15} aria-hidden="true" /> Delete
                  </Button>
                </div>
              </div>
            </Panel>
            <div className={styles.recordCol}>
              <Panel
                title="Deals"
                sub={`Deals where ${contact.name} is the main contact`}
                actions={
                  contact.organization_id ? (
                    <Button size="small" onClick={() => setDealForm({ deal: null })}>
                      <Plus size={14} aria-hidden="true" /> Add deal
                    </Button>
                  ) : undefined
                }
              >
                <DataTable
                  data={contact.deals}
                  columns={columns}
                  noun="deals"
                  searchable={false}
                  rowName={(d) => d.name}
                  rowHref={(d) => `/deals/${d.id}`}
                  onEdit={(d) => setDealForm({ deal: d })}
                  onDelete={(d) => setDeleting({ kind: 'deal', id: d.id })}
                  initialSort={[{ id: 'stage', desc: false }]}
                />
              </Panel>
              <Panel title="Timeline" sub="Everything that has happened with them, newest first">
                <LogActivity target={{ contact_id: contact.id }} />
                <Loaded query={timeline} label="timeline">
                  {(entries) => <Timeline entries={entries} showDeal />}
                </Loaded>
              </Panel>
            </div>
            <ContactForm open={editing} contact={contact} onOpenChange={setEditing} />
            <DealForm
              open={!!dealForm}
              deal={dealForm?.deal}
              organizationId={contact.organization_id ?? undefined}
              contactId={contact.id}
              onOpenChange={(open) => !open && setDealForm(null)}
            />
          </>
        )}
      </Loaded>
      <ConfirmDelete
        kind={deleting?.kind ?? 'contact'}
        id={deleting?.id ?? null}
        onClose={() => setDeleting(null)}
        onDeleted={deleting?.kind === 'contact' ? () => navigate('/contacts') : undefined}
      />
    </>
  );
}
