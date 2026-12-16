import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react';
import { useDeal, useDealTimeline } from '../../api/hooks';
import { LogActivity } from '../../components/ActivityForm';
import { ConfirmDelete } from '../../components/ConfirmDelete';
import { DateText, LateBadge, Money, StageBadge } from '../../components/badges';
import { Loaded } from '../../components/states';
import { Timeline } from '../../components/Timeline';
import { Button, Facts, Panel } from '../../components/ui';
import styles from '../../components/pages.module.css';
import { STAGES, stageOrder } from '../../lib/stages';
import { DealForm } from './DealForm';

export function DealPage() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const query = useDeal(id);
  const timeline = useDealTimeline(id);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState<number | null>(null);

  return (
    <>
      <Link to="/deals" className={styles.eyebrow}>
        <ArrowLeft size={14} aria-hidden="true" /> Deals
      </Link>
      <Loaded query={query} label="deal">
        {(deal) => (
          <>
            <Panel aria-label="Deal details">
              <div className={styles.headPanel}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className={styles.titleRow}>
                    <h1>{deal.name}</h1>
                    <StageBadge stage={deal.stage} />
                    {deal.late && <LateBadge />}
                  </div>
                  <Facts
                    items={[
                      {
                        label: 'Organization',
                        value: <Link to={`/organizations/${deal.organization_id}`}>{deal.organization_name}</Link>,
                      },
                      {
                        label: 'Main contact',
                        value: deal.contact_id ? (
                          <Link to={`/contacts/${deal.contact_id}`}>{deal.contact_name}</Link>
                        ) : null,
                      },
                      { label: 'Value', value: <Money value={deal.value} /> },
                      { label: 'Probability of close', value: <span className="mono">{deal.probability}%</span> },
                      { label: 'Expected revenue', value: <Money value={deal.expected} /> },
                      {
                        label: deal.stage === 'won' || deal.stage === 'lost' ? 'Closed' : 'Expected close',
                        value: <DateText value={deal.close_date} />,
                      },
                    ]}
                  />
                  <div className={styles.stageTrack} aria-hidden="true">
                    {STAGES.map((s) => (
                      <div
                        key={s.id}
                        className={styles.stageStep}
                        style={
                          deal.stage === 'lost'
                            ? { background: s.id === 'lost' ? s.color : undefined }
                            : stageOrder(s.id) <= stageOrder(deal.stage) && s.id !== 'lost'
                              ? { background: s.color }
                              : undefined
                        }
                      />
                    ))}
                  </div>
                  <div className={styles.stageLabels} aria-hidden="true">
                    {STAGES.map((s) => (
                      <span key={s.id} className={s.id === deal.stage ? styles.current : undefined}>
                        {s.label}
                      </span>
                    ))}
                  </div>
                </div>
                <div className={styles.actions}>
                  <Button onClick={() => setEditing(true)}>
                    <Pencil size={15} aria-hidden="true" /> Edit
                  </Button>
                  <Button variant="plain" onClick={() => setDeleting(deal.id)}>
                    <Trash2 size={15} aria-hidden="true" /> Delete
                  </Button>
                </div>
              </div>
            </Panel>
            <Panel title="Timeline" sub="Activities and changes of stage, newest first">
              <LogActivity target={{ deal_id: deal.id }} />
              <Loaded query={timeline} label="timeline">
                {(entries) => <Timeline entries={entries} />}
              </Loaded>
            </Panel>
            <DealForm open={editing} deal={deal} onOpenChange={setEditing} />
          </>
        )}
      </Loaded>
      <ConfirmDelete kind="deal" id={deleting} onClose={() => setDeleting(null)} onDeleted={() => navigate('/deals')} />
    </>
  );
}
