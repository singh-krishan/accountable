import { useState } from 'react';
import { toast } from 'sonner';
import { failureReason } from '../api/client';
import { Link } from 'react-router';
import * as Dialog from '@radix-ui/react-dialog';
import { ArrowRight, CalendarClock, FileText, Mail, Pencil, Phone, Trash2, X } from 'lucide-react';
import { useDeleteActivity, useSaveActivity } from '../api/hooks';
import type { Activity } from '../api/types';
import { isOverdue, todayISO } from '../lib/dates';
import { formatDateShort, formatDateTime, formatRelative } from '../lib/format';
import { EditActivity } from './ActivityForm';
import { OverdueBadge, StageBadge } from './badges';
import { Button, EmptyState, IconButton } from './ui';
import formStyles from './forms.module.css';
import styles from './Timeline.module.css';

const ICONS = { note: FileText, call: Phone, email: Mail, stage_change: ArrowRight };
const KIND_LABEL = { note: 'Note', call: 'Call', email: 'Email', stage_change: 'Stage change' };

/** A small inline icon for an activity's kind, labelled for screen readers. */
export function KindGlyph({ kind }: { kind: Activity['kind'] }) {
  const Icon = ICONS[kind];
  return <Icon size={13} aria-label={KIND_LABEL[kind]} role="img" />;
}

/** A follow-up's tick box: ticking it marks it done (spec A-2). */
export function DoneToggle({ activity }: { activity: Activity }) {
  const save = useSaveActivity();
  // Show the tick at once, while the save is on its way.
  const checked =
    save.isPending && save.variables?.data.done !== undefined ? !!save.variables.data.done : activity.done;
  return (
    <label className={styles.done}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) =>
          save.mutate(
            { id: activity.id, data: { done: e.target.checked } },
            { onError: (error) => toast.error(`Couldn't update the follow-up. ${failureReason(error)}`) },
          )
        }
        aria-label={`Mark "${activity.description}" done`}
      />
    </label>
  );
}

export function ActivityIcon({ kind }: { kind: Activity['kind'] }) {
  const Icon = ICONS[kind];
  return (
    <span className={`${styles.icon} ${styles[kind]}`} title={KIND_LABEL[kind]}>
      <Icon size={15} aria-hidden="true" />
      <span className="visually-hidden">{KIND_LABEL[kind]}</span>
    </span>
  );
}

/** A record's timeline, newest first (spec A-3, A-4). */
export function Timeline({ entries, showDeal }: { entries: Activity[]; showDeal?: boolean }) {
  const [editing, setEditing] = useState<Activity | null>(null);
  const [deleting, setDeleting] = useState<Activity | null>(null);
  const remove = useDeleteActivity();
  const today = todayISO();

  const sorted = [...entries].sort((a, b) => b.occurred_at.localeCompare(a.occurred_at) || b.id - a.id);

  if (entries.length === 0)
    return <EmptyState>Nothing has happened here yet. Log a note, call or email above.</EmptyState>;

  return (
    <>
      <ol className={styles.list} aria-label="Timeline">
        {sorted.map((entry) => (
          <li key={entry.id} className={styles.entry}>
            <ActivityIcon kind={entry.kind} />
            <div className={styles.body}>
              {entry.kind === 'stage_change' && entry.from_stage && entry.to_stage ? (
                <p className={styles.stageLine}>
                  <StageBadge stage={entry.from_stage} />
                  <ArrowRight size={14} aria-hidden="true" />
                  <StageBadge stage={entry.to_stage} />
                  <span className="visually-hidden">{entry.description}</span>
                </p>
              ) : (
                <p className={styles.text}>{entry.description}</p>
              )}
              <p className={styles.meta}>
                <time dateTime={entry.occurred_at} title={formatDateTime(entry.occurred_at)}>
                  {formatRelative(entry.occurred_at)}
                </time>
                {showDeal && entry.deal_id && (
                  <>
                    {' · '}
                    <Link className={styles.tag} to={`/deals/${entry.deal_id}`}>
                      {entry.deal_name}
                    </Link>
                  </>
                )}
              </p>
              {entry.follow_up_date && (
                <div className={`${styles.followUp} ${entry.done ? styles.followUpDone : ''}`}>
                  <DoneToggle activity={entry} />
                  <CalendarClock size={14} aria-hidden="true" />
                  <span>
                    Follow up <span className="mono">{formatDateShort(entry.follow_up_date)}</span>
                  </span>
                  {entry.done ? (
                    <span className={styles.doneText}>Done</span>
                  ) : (
                    isOverdue(entry.follow_up_date, entry.done, today) && <OverdueBadge />
                  )}
                </div>
              )}
            </div>
            {entry.editable && (
              <div className={styles.entryActions}>
                <IconButton label={`Edit "${entry.description}"`} onClick={() => setEditing(entry)}>
                  <Pencil size={14} aria-hidden="true" />
                </IconButton>
                <IconButton label={`Delete "${entry.description}"`} danger onClick={() => setDeleting(entry)}>
                  <Trash2 size={14} aria-hidden="true" />
                </IconButton>
              </div>
            )}
          </li>
        ))}
      </ol>
      <EditActivity activity={editing} onClose={() => setEditing(null)} />
      <Dialog.Root open={!!deleting} onOpenChange={(open) => !open && setDeleting(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className={formStyles.overlay} />
          <Dialog.Content className={`${formStyles.dialog} ${formStyles.small}`} role="alertdialog">
            <div className={formStyles.dialogHead}>
              <Dialog.Title className={formStyles.dialogTitle}>Delete activity</Dialog.Title>
              <Dialog.Close className={formStyles.close} aria-label="Close">
                <X size={18} aria-hidden="true" />
              </Dialog.Close>
            </div>
            <Dialog.Description className={formStyles.message}>
              Delete this {deleting ? KIND_LABEL[deleting.kind].toLowerCase() : 'activity'}? This can't be undone.
            </Dialog.Description>
            <div className={formStyles.footer}>
              <Dialog.Close asChild>
                <Button variant="plain">Cancel</Button>
              </Dialog.Close>
              <Button
                variant="danger"
                onClick={() => {
                  if (deleting) {
                    remove.mutate(deleting.id, {
                      onSuccess: () => toast.success('Activity deleted'),
                      onError: (error) => toast.error(`Couldn't delete the activity. ${failureReason(error)}`),
                    });
                  }
                  setDeleting(null);
                }}
              >
                Delete
              </Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
