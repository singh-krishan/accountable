import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft, Pencil, Plus, Trash2 } from 'lucide-react';
import { useOrganization } from '../../api/hooks';
import type { Contact, Deal } from '../../api/types';
import { ConfirmDelete } from '../../components/ConfirmDelete';
import { DataTable } from '../../components/DataTable';
import { Money } from '../../components/badges';
import { Loaded } from '../../components/states';
import { Button, Facts, Panel } from '../../components/ui';
import styles from '../../components/pages.module.css';
import { ContactForm } from '../contacts/ContactForm';
import { contactColumns } from '../contacts/columns';
import { DealForm } from '../deals/DealForm';
import { dealColumns } from '../deals/columns';
import { OrganizationForm } from './OrganizationForm';
import { websiteLabel } from './OrganizationsPage';

export function OrganizationPage() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const query = useOrganization(id);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState<{ kind: 'organization' | 'contact' | 'deal'; id: number } | null>(null);
  const [contactForm, setContactForm] = useState<{ contact: Contact | null } | null>(null);
  const [dealForm, setDealForm] = useState<{ deal: Deal | null } | null>(null);
  const cColumns = useMemo(() => contactColumns({ showOrganization: false }), []);
  const dColumns = useMemo(() => dealColumns({ showOrganization: false }), []);

  return (
    <>
      <Link to="/organizations" className={styles.eyebrow}>
        <ArrowLeft size={14} aria-hidden="true" /> Organizations
      </Link>
      <Loaded query={query} label="organization">
        {(org) => (
          <>
            <Panel aria-label="Organization details">
              <div className={styles.headPanel}>
                <div>
                  <h1>{org.name}</h1>
                  <Facts
                    items={[
                      { label: 'Industry', value: org.industry },
                      {
                        label: 'Website',
                        value: org.website ? (
                          <a href={org.website} target="_blank" rel="noreferrer">
                            {websiteLabel(org.website)}
                          </a>
                        ) : null,
                      },
                      { label: 'Contacts', value: <span className="mono">{org.contact_count}</span> },
                      { label: 'Open deals', value: <span className="mono">{org.open_deal_count}</span> },
                      { label: 'Open value', value: <Money value={org.open_value} /> },
                    ]}
                  />
                  {org.notes && (
                    <>
                      <p className={styles.notesLabel}>Notes</p>
                      <p className={styles.notes}>{org.notes}</p>
                    </>
                  )}
                </div>
                <div className={styles.actions}>
                  <Button onClick={() => setEditing(true)}>
                    <Pencil size={15} aria-hidden="true" /> Edit
                  </Button>
                  <Button variant="plain" onClick={() => setDeleting({ kind: 'organization', id: org.id })}>
                    <Trash2 size={15} aria-hidden="true" /> Delete
                  </Button>
                </div>
              </div>
            </Panel>
            <div className={styles.stack}>
              <Panel
                title="Contacts"
                sub={`${org.contacts.length} ${org.contacts.length === 1 ? 'person' : 'people'} at ${org.name}`}
                actions={
                  <Button size="small" onClick={() => setContactForm({ contact: null })}>
                    <Plus size={14} aria-hidden="true" /> Add contact
                  </Button>
                }
              >
                <DataTable
                  data={org.contacts}
                  columns={cColumns}
                  noun="contacts"
                  searchable={org.contacts.length > 5}
                  rowName={(c) => c.name}
                  rowHref={(c) => `/contacts/${c.id}`}
                  onEdit={(c) => setContactForm({ contact: c })}
                  onDelete={(c) => setDeleting({ kind: 'contact', id: c.id })}
                  initialSort={[{ id: 'name', desc: false }]}
                />
              </Panel>
              <Panel
                title="Deals"
                sub={`${org.deals.length} ${org.deals.length === 1 ? 'deal' : 'deals'} with ${org.name}`}
                actions={
                  <Button size="small" onClick={() => setDealForm({ deal: null })}>
                    <Plus size={14} aria-hidden="true" /> Add deal
                  </Button>
                }
              >
                <DataTable
                  data={org.deals}
                  columns={dColumns}
                  noun="deals"
                  searchable={org.deals.length > 5}
                  rowName={(d) => d.name}
                  rowHref={(d) => `/deals/${d.id}`}
                  onEdit={(d) => setDealForm({ deal: d })}
                  onDelete={(d) => setDeleting({ kind: 'deal', id: d.id })}
                  initialSort={[{ id: 'stage', desc: false }]}
                />
              </Panel>
            </div>
            <OrganizationForm open={editing} organization={org} onOpenChange={setEditing} />
            <ContactForm
              open={!!contactForm}
              contact={contactForm?.contact}
              organizationId={org.id}
              onOpenChange={(open) => !open && setContactForm(null)}
            />
            <DealForm
              open={!!dealForm}
              deal={dealForm?.deal}
              organizationId={org.id}
              onOpenChange={(open) => !open && setDealForm(null)}
            />
          </>
        )}
      </Loaded>
      <ConfirmDelete
        kind={deleting?.kind ?? 'organization'}
        id={deleting?.id ?? null}
        onClose={() => setDeleting(null)}
        onDeleted={deleting?.kind === 'organization' ? () => navigate('/organizations') : undefined}
      />
    </>
  );
}
