import { useState } from 'react';
import { useForm, useWatch, type UseFormRegister, type FieldErrors, type Control } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { FileText, Mail, Phone } from 'lucide-react';
import { useSaveActivity } from '../api/hooks';
import type { Activity } from '../api/types';
import { toLocalDateTime } from '../lib/dates';
import { applyServerErrors, invalidSummary } from '../lib/formErrors';
import { Field, FormDialog, fieldClass } from './FormDialog';
import { Button } from './ui';
import formStyles from './forms.module.css';
import styles from './Timeline.module.css';

export const activitySchema = z.object({
  kind: z.string().min(1, 'Type is required.'),
  description: z.string().trim().min(1, 'Description is required.'),
  occurred_at: z.string().min(1, 'Date is required.'),
  follow_up_date: z.string(),
  done: z.boolean(),
});
type Values = z.infer<typeof activitySchema>;
const REQUIRED = { kind: 'type', description: 'description', occurred_at: 'date' } as const;
const FIELDS: (keyof Values)[] = ['kind', 'description', 'occurred_at', 'follow_up_date', 'done'];

export const KINDS = [
  { id: 'note', label: 'Note', icon: FileText },
  { id: 'call', label: 'Call', icon: Phone },
  { id: 'email', label: 'Email', icon: Mail },
] as const;

function fresh(): Values {
  return { kind: 'note', description: '', occurred_at: toLocalDateTime(new Date()), follow_up_date: '', done: false };
}

function toInput(values: Values) {
  return {
    kind: values.kind as 'note' | 'call' | 'email',
    description: values.description.trim(),
    occurred_at: values.occurred_at,
    follow_up_date: values.follow_up_date || null,
    done: values.done,
  };
}

function Fields({
  register,
  errors,
  control,
  prefix,
}: {
  register: UseFormRegister<Values>;
  errors: FieldErrors<Values>;
  control: Control<Values>;
  prefix: string;
}) {
  const kind = useWatch({ control, name: 'kind' });
  return (
    <>
      <fieldset className={styles.kinds}>
        <legend className="visually-hidden">Type</legend>
        {KINDS.map(({ id, label, icon: Icon }) => (
          <label key={id} className={`${styles.kind} ${kind === id ? styles.kindOn : ''}`}>
            <input type="radio" value={id} className="visually-hidden" {...register('kind')} />
            <Icon size={14} aria-hidden="true" /> {label}
          </label>
        ))}
      </fieldset>
      <Field id={`${prefix}-description`} label="What happened" required error={errors.description?.message}>
        <textarea
          id={`${prefix}-description`}
          rows={2}
          className={fieldClass}
          aria-invalid={!!errors.description}
          {...register('description')}
        />
      </Field>
      <div className={styles.formRow}>
        <Field id={`${prefix}-when`} label="Date" required error={errors.occurred_at?.message}>
          <input
            id={`${prefix}-when`}
            type="datetime-local"
            className={fieldClass}
            aria-invalid={!!errors.occurred_at}
            {...register('occurred_at')}
          />
        </Field>
        <Field id={`${prefix}-follow-up`} label="Follow-up date">
          <input id={`${prefix}-follow-up`} type="date" className={fieldClass} {...register('follow_up_date')} />
        </Field>
      </div>
    </>
  );
}

/** The "Log activity" form at the top of a timeline (spec A-1). */
export function LogActivity({ target }: { target: { contact_id: number } | { deal_id: number } }) {
  const save = useSaveActivity();
  const [summary, setSummary] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    control,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(activitySchema),
    defaultValues: fresh(),
  });

  const submit = handleSubmit(
    (values) => {
      setSummary(null);
      save.mutate(
        { data: { ...toInput(values), ...target } },
        {
          onSuccess: () => {
            toast.success('Activity logged');
            reset(fresh());
          },
          onError: (error) => setSummary(applyServerErrors(error, setError, FIELDS)),
        },
      );
    },
    (formErrors) => setSummary(invalidSummary(formErrors, REQUIRED, 'activity')),
  );

  return (
    <form className={styles.logForm} onSubmit={submit} noValidate aria-label="Log activity">
      {summary && (
        <p role="alert" className={formStyles.summary}>
          {summary}
        </p>
      )}
      <Fields register={register} errors={errors} control={control} prefix="log" />
      <div className={styles.logFooter}>
        <Button type="submit" variant="primary" size="small" disabled={save.isPending}>
          Log activity
        </Button>
      </div>
    </form>
  );
}

/**
 * Edit an activity in a dialog (spec A-2). The form is mounted only while an activity is open, once per
 * activity, so it always starts from that activity's values.
 */
export function EditActivity({ activity, onClose }: { activity: Activity | null; onClose: () => void }) {
  return activity ? <EditActivityDialog key={activity.id} activity={activity} onClose={onClose} /> : null;
}

function EditActivityDialog({ activity, onClose }: { activity: Activity; onClose: () => void }) {
  const save = useSaveActivity();
  const [summary, setSummary] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(activitySchema),
    defaultValues: {
      kind: activity.kind,
      description: activity.description,
      occurred_at: activity.occurred_at.slice(0, 16),
      follow_up_date: activity.follow_up_date ?? '',
      done: activity.done,
    },
  });

  const submit = handleSubmit(
    (values) => {
      save.mutate(
        { id: activity.id, data: toInput(values) },
        {
          onSuccess: () => {
            toast.success('Activity saved');
            onClose();
          },
          onError: (error) => setSummary(applyServerErrors(error, setError, FIELDS)),
        },
      );
    },
    (formErrors) => setSummary(invalidSummary(formErrors, REQUIRED, 'activity')),
  );

  return (
    <FormDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title="Edit activity"
      onSubmit={submit}
      saving={save.isPending}
      summary={summary}
    >
      <Fields register={register} errors={errors} control={control} prefix="edit" />
      <label className={formStyles.checkbox}>
        <input type="checkbox" {...register('done')} /> Follow-up done
      </label>
    </FormDialog>
  );
}
