import { useEffect, useMemo, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { useContacts, useOrganizations, useSaveDeal } from '../../api/hooks';
import type { Deal } from '../../api/types';
import { Field, FormDialog, fieldClass, gridClass } from '../../components/FormDialog';
import { applyServerErrors, invalidSummary } from '../../lib/formErrors';
import { STAGE, STAGES, type StageId } from '../../lib/stages';

const wholeNumber = (v: string) => /^\d+$/.test(v.replace(/[,$\s]/g, ''));

export const dealSchema = z.object({
  name: z.string().trim().min(1, 'Name is required.'),
  organization_id: z.string().min(1, 'Organization is required.'),
  contact_id: z.string(),
  stage: z.string().min(1, 'Stage is required.'),
  value: z
    .string()
    .trim()
    .min(1, 'Value is required.')
    .refine(wholeNumber, 'Value must be a whole number of dollars, 0 or more.'),
  probability: z
    .string()
    .trim()
    .refine((v) => v === '' || (/^\d+$/.test(v) && Number(v) <= 100), 'Probability must be between 0 and 100.'),
  close_date: z.string(),
});
type Values = z.infer<typeof dealSchema>;

const REQUIRED = { name: 'name', organization_id: 'organization', stage: 'stage', value: 'value' } as const;

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  deal?: Deal | null;
  /** Start a new deal at this stage, e.g. from a pipeline column (spec P-5). */
  stage?: StageId;
  organizationId?: number;
  contactId?: number;
};

/** The deal's own values, or a new deal's: at the given stage, with that stage's usual probability. */
function startValues({ deal, stage = 'new', organizationId, contactId }: Props): Values {
  if (deal) {
    return {
      name: deal.name,
      organization_id: String(deal.organization_id),
      contact_id: String(deal.contact_id ?? contactId ?? ''),
      stage: deal.stage,
      value: String(deal.value),
      probability: String(deal.probability),
      close_date: deal.close_date ?? '',
    };
  }
  return {
    name: '',
    organization_id: String(organizationId ?? ''),
    contact_id: String(contactId ?? ''),
    stage,
    value: '',
    probability: String(STAGE[stage].probability),
    close_date: '',
  };
}

/**
 * The form is mounted only while the dialog is open, once per record, so each opening starts from the
 * record's values and a background refresh never wipes what's being typed.
 */
export function DealForm(props: Props) {
  const key = [props.deal?.id ?? 'new', props.stage, props.organizationId, props.contactId].join('-');
  return props.open ? <DealDialog key={key} {...props} /> : null;
}

function DealDialog(props: Props) {
  const { open, onOpenChange, deal } = props;
  const save = useSaveDeal();
  const organizations = useOrganizations();
  const contacts = useContacts();
  const [summary, setSummary] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    getValues,
    control,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(dealSchema),
    defaultValues: startValues(props),
  });
  const orgId = useWatch({ control, name: 'organization_id' });
  const contactValue = useWatch({ control, name: 'contact_id' });

  // The main contact must work at the deal's organization (spec concern 5).
  const orgContacts = useMemo(
    () => (contacts.data ?? []).filter((c) => orgId && c.organization_id === Number(orgId)),
    [contacts.data, orgId],
  );
  useEffect(() => {
    const org = getValues('organization_id');
    const current = getValues('contact_id');
    if (!current || !contacts.data) return;
    const fits = contacts.data.some((c) => String(c.id) === current && String(c.organization_id) === org);
    if (!fits) setValue('contact_id', '');
  }, [orgId, contacts.data, getValues, setValue]);

  const stageField = register('stage');

  const submit = handleSubmit(
    (values) => {
      setSummary(null);
      const data = {
        name: values.name.trim(),
        organization_id: Number(values.organization_id),
        contact_id: values.contact_id ? Number(values.contact_id) : null,
        stage: values.stage as StageId,
        value: Number(values.value.replace(/[,$\s]/g, '')),
        probability: values.probability === '' ? null : Number(values.probability),
        close_date: values.close_date || null,
      };
      save.mutate(
        { id: deal?.id, data },
        {
          onSuccess: () => {
            toast.success('Deal saved');
            onOpenChange(false);
          },
          onError: (error) =>
            setSummary(
              applyServerErrors(error, setError, [
                'name',
                'organization_id',
                'contact_id',
                'stage',
                'value',
                'probability',
                'close_date',
              ]),
            ),
        },
      );
    },
    (formErrors) => setSummary(invalidSummary(formErrors, REQUIRED, 'deal')),
  );

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={deal ? 'Edit deal' : 'Add deal'}
      onSubmit={submit}
      saving={save.isPending}
      summary={summary}
      initialFocus="deal-name"
    >
      <div className={gridClass}>
        <Field id="deal-name" label="Name" required error={errors.name?.message} wide>
          <input id="deal-name" className={fieldClass} aria-invalid={!!errors.name} {...register('name')} />
        </Field>
        <Field id="deal-org" label="Organization" required error={errors.organization_id?.message}>
          {/* Controlled, because the options may arrive after the form opens. */}
          <select
            id="deal-org"
            className={fieldClass}
            aria-invalid={!!errors.organization_id}
            {...register('organization_id')}
            value={orgId ?? ''}
          >
            <option value="">Choose an organization</option>
            {(organizations.data ?? []).map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>
        </Field>
        <Field
          id="deal-contact"
          label="Main contact"
          error={errors.contact_id?.message}
          hint={orgId ? undefined : 'Choose the organization first'}
        >
          <select
            id="deal-contact"
            className={fieldClass}
            disabled={!orgId}
            {...register('contact_id')}
            value={contactValue ?? ''}
          >
            <option value="">No main contact</option>
            {orgContacts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field id="deal-stage" label="Stage" required error={errors.stage?.message}>
          <select
            id="deal-stage"
            className={fieldClass}
            {...stageField}
            onChange={(event) => {
              stageField.onChange(event);
              // A new stage brings its usual probability (spec D-3); it can still be changed by hand.
              setValue('probability', String(STAGE[event.target.value as StageId].probability));
            }}
          >
            {STAGES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </Field>
        <Field id="deal-probability" label="Probability of close (%)" error={errors.probability?.message}>
          <input
            id="deal-probability"
            inputMode="numeric"
            className={fieldClass}
            aria-invalid={!!errors.probability}
            {...register('probability')}
          />
        </Field>
        <Field id="deal-value" label="Value (USD)" required error={errors.value?.message}>
          <input
            id="deal-value"
            inputMode="numeric"
            className={fieldClass}
            placeholder="25000"
            aria-invalid={!!errors.value}
            {...register('value')}
          />
        </Field>
        <Field id="deal-close" label="Close date" error={errors.close_date?.message}>
          <input id="deal-close" type="date" className={fieldClass} {...register('close_date')} />
        </Field>
      </div>
    </FormDialog>
  );
}
