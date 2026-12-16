import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { useDeleteImpact, useDeleteRecord } from '../api/hooks';
import type { RecordKind } from '../api/types';
import { deleteMessage } from '../lib/deleteMessage';
import { Button } from './ui';
import styles from './forms.module.css';

const LABEL: Record<RecordKind, string> = { organization: 'organization', contact: 'contact', deal: 'deal' };

/**
 * Asks before deleting, and says how many linked records go with it (spec T-5, R-DEL-2).
 * Nothing is deleted until "Delete" is pressed.
 */
export function ConfirmDelete({
  kind,
  id,
  onClose,
  onDeleted,
}: {
  kind: RecordKind;
  id: number | null;
  onClose: () => void;
  /** Called as the delete starts, e.g. to leave the record's own page. */
  onDeleted?: () => void;
}) {
  const impact = useDeleteImpact(kind, id);
  const remove = useDeleteRecord();

  const confirm = () => {
    if (id === null || !impact.data) return;
    onDeleted?.();
    remove.mutate({ kind, id });
    onClose();
  };

  return (
    <Dialog.Root open={id !== null} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className={styles.overlay} />
        <Dialog.Content className={`${styles.dialog} ${styles.small}`} role="alertdialog">
          <div className={styles.dialogHead}>
            <Dialog.Title className={styles.dialogTitle}>Delete {LABEL[kind]}</Dialog.Title>
            <Dialog.Close className={styles.close} aria-label="Close">
              <X size={18} aria-hidden="true" />
            </Dialog.Close>
          </div>
          <Dialog.Description className={styles.message}>
            {impact.data
              ? deleteMessage(impact.data)
              : impact.isError
                ? 'This record could not be found.'
                : 'Checking what else goes with it…'}
          </Dialog.Description>
          <div className={styles.footer}>
            <Dialog.Close asChild>
              <Button variant="plain">Cancel</Button>
            </Dialog.Close>
            <Button variant="danger" onClick={confirm} disabled={!impact.data || remove.isPending}>
              Delete
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
