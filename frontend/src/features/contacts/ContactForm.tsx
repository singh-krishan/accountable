import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { useOrganizations, useSaveContact } from '../../api/hooks';
import type { Contact } from '../../api/types';
import { Field, FormDialog, fieldClass, gridClass } from '../../components/FormDialog';
import { applyServerErrors, invalidSummary } from '../../lib/formErrors';
import { STATUSES, type StatusId } from '../../lib/stages';

export const contactSchema = z.object({
  name: z.string().trim().min(1, 'Name is required.'),
  email: z
    .string()
    .trim()
    .refine(
      (v) => v === '' || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v),
      'Enter an email address, such as name@example.com.',
    ),
  phone: z.string(),
  job_title: z.string(),
  organization_id: z.string(),
  status: z.enum(['lead', 'qualified', 'customer']),
});
type Values = z.infer<typeof contactSchema>;

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contact?: Contact | null;
  /** Fill in the organization when adding from its page. */
  organizationId?: number;
};

/** The contact's own values, or a new lead's, at the given organization. */
function startValues({ contact, organizationId }: Props): Values {
  if (!contact)
    return {
      name: '',
      email: '',
      phone: '',
      job_title: '',
      organization_id: String(organizationId ?? ''),
      status: 'lead',
    };
  return {
    name: contact.name,
    email: contact.email ?? '',
    phone: contact.phone ?? '',
    job_title: contact.job_title ?? '',
    organization_id: String(contact.organization_id ?? organizationId ?? ''),
    status: contact.status as StatusId,
  };
}

/**
 * The form is mounted only while the dialog is open, once per record, so each opening starts from the
 * record's values and a background refresh never wipes what's being typed.
 */
export function ContactForm(props: Props) {
  return props.open ? (
    <ContactDialog key={`${props.contact?.id ?? 'new'}-${props.organizationId ?? ''}`} {...props} />
  ) : null;
}

function ContactDialog({ open, onOpenChange, contact, organizationId }: Props) {
  const save = useSaveContact();
  const organizations = useOrganizations();
  const [summary, setSummary] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(contactSchema),
    defaultValues: startValues({ open, onOpenChange, contact, organizationId }),
  });
  const orgValue = useWatch({ control, name: 'organization_id' });

  const submit = handleSubmit(
    (values) => {
      setSummary(null);
      const data = {
        name: values.name.trim(),
        email: values.email.trim() || null,
        phone: values.phone.trim() || null,
        job_title: values.job_title.trim() || null,
        organization_id: values.organization_id ? Number(values.organization_id) : null,
        status: values.status,
      };
      save.mutate(
        { id: contact?.id, data },
        {
          onSuccess: () => {
            toast.success('Contact saved');
            onOpenChange(false);
          },
          onError: (error) =>
            setSummary(
              applyServerErrors(error, setError, ['name', 'email', 'phone', 'job_title', 'organization_id', 'status']),
            ),
        },
      );
    },
    (formErrors) => setSummary(invalidSummary(formErrors, { name: 'name' }, 'contact')),
  );

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={contact ? 'Edit contact' : 'Add contact'}
      onSubmit={submit}
      saving={save.isPending}
      summary={summary}
      initialFocus="contact-name"
    >
      <div className={gridClass}>
        <Field id="contact-name" label="Name" required error={errors.name?.message} wide>
          <input id="contact-name" className={fieldClass} aria-invalid={!!errors.name} {...register('name')} />
        </Field>
        <Field id="contact-email" label="Email" error={errors.email?.message}>
          <input
            id="contact-email"
            type="email"
            className={fieldClass}
            aria-invalid={!!errors.email}
            {...register('email')}
          />
        </Field>
        <Field id="contact-phone" label="Phone">
          <input id="contact-phone" type="tel" className={fieldClass} {...register('phone')} />
        </Field>
        <Field id="contact-title" label="Job title">
          <input id="contact-title" className={fieldClass} {...register('job_title')} />
        </Field>
        <Field id="contact-status" label="Status">
          <select id="contact-status" className={fieldClass} {...register('status')}>
            {STATUSES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </Field>
        <Field
          id="contact-org"
          label="Organization"
          error={errors.organization_id?.message}
          hint={
            contact?.organization_id && orgValue !== String(contact.organization_id)
              ? `If they're the main contact on deals with ${contact.organization_name}, they won't be any more. The deals stay.`
              : undefined
          }
          wide
        >
          {/* Controlled, because the options may arrive after the form opens. */}
          <select id="contact-org" className={fieldClass} {...register('organization_id')} value={orgValue ?? ''}>
            <option value="">No organization</option>
            {(organizations.data ?? []).map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>
        </Field>
      </div>
    </FormDialog>
  );
}
