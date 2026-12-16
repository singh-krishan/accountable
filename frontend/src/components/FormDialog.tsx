import { useRef, type FormEventHandler, type ReactNode } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { AlertCircle, X } from 'lucide-react';
import { Button } from './ui';
import styles from './forms.module.css';

/** A centred dialog holding a form (spec 3.6 Dialogs). Escape closes it; focus is trapped and returned. */
export function FormDialog({
  open,
  onOpenChange,
  title,
  onSubmit,
  saving,
  summary,
  submitLabel = 'Save',
  initialFocus,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  onSubmit: FormEventHandler<HTMLFormElement>;
  saving?: boolean;
  summary?: string | null;
  submitLabel?: string;
  /** The id of the field to focus when the dialog opens. Without it, the first control (Close) gets focus. */
  initialFocus?: string;
  children: ReactNode;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const focusField = (event: Event) => {
    const field = initialFocus ? formRef.current?.querySelector<HTMLElement>(`#${initialFocus}`) : null;
    if (!field) return;
    event.preventDefault();
    field.focus();
  };
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className={styles.overlay} />
        <Dialog.Content className={styles.dialog} aria-describedby={undefined} onOpenAutoFocus={focusField}>
          <div className={styles.dialogHead}>
            <Dialog.Title className={styles.dialogTitle}>{title}</Dialog.Title>
            <Dialog.Close className={styles.close} aria-label="Close">
              <X size={18} aria-hidden="true" />
            </Dialog.Close>
          </div>
          <form ref={formRef} onSubmit={onSubmit} noValidate className={styles.form}>
            {summary && (
              <p role="alert" className={styles.summary}>
                <AlertCircle size={16} aria-hidden="true" /> {summary}
              </p>
            )}
            {children}
            <div className={styles.footer}>
              <Dialog.Close asChild>
                <Button variant="plain">Cancel</Button>
              </Dialog.Close>
              <Button type="submit" variant="primary" disabled={saving}>
                {saving ? 'Saving…' : submitLabel}
              </Button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function Field({
  id,
  label,
  required,
  error,
  hint,
  wide,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={`${styles.field} ${wide ? styles.wide : ''} ${error ? styles.invalid : ''}`}>
      <label htmlFor={id}>
        {label}
        {required && (
          <span className={styles.required} aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </label>
      {children}
      {error ? (
        <p className={styles.error} id={`${id}-error`}>
          {error}
        </p>
      ) : (
        hint && <p className={styles.hint}>{hint}</p>
      )}
    </div>
  );
}

export const fieldClass = styles.input;
export const gridClass = styles.grid;
