import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { useSaveOrganization } from '../../api/hooks';
import type { Organization } from '../../api/types';
import { Field, FormDialog, fieldClass, gridClass } from '../../components/FormDialog';
import { applyServerErrors, invalidSummary } from '../../lib/formErrors';

export const organizationSchema = z.object({
  name: z.string().trim().min(1, 'Name is required.'),
  website: z
    .string()
    .trim()
    .refine(
      (v) => v === '' || /^(https?:\/\/)?[^\s/]+\.[^\s/]+(\/\S*)?$/i.test(v),
      'Enter a web address, such as example.com.',
    ),
  industry: z.string(),
  notes: z.string(),
});
type Values = z.infer<typeof organizationSchema>;

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  organization?: Pick<Organization, 'id' | 'name' | 'website' | 'industry' | 'notes'> | null;
  onSaved?: (org: Organization) => void;
};

/**
 * The form is mounted only while the dialog is open, once per record, so each opening starts from the
 * record's values and a background refresh never wipes what's being typed.
 */
export function OrganizationForm(props: Props) {
  return props.open ? <OrganizationDialog key={props.organization?.id ?? 'new'} {...props} /> : null;
}

function OrganizationDialog({ open, onOpenChange, organization, onSaved }: Props) {
  const save = useSaveOrganization();
  const [summary, setSummary] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(organizationSchema),
    defaultValues: {
      name: organization?.name ?? '',
      website: organization?.website ?? '',
      industry: organization?.industry ?? '',
      notes: organization?.notes ?? '',
    },
  });

  const submit = handleSubmit(
    (values) => {
      setSummary(null);
      const data = {
        name: values.name.trim(),
        website: values.website.trim() || null,
        industry: values.industry.trim() || null,
        notes: values.notes.trim() || null,
      };
      save.mutate(
        { id: organization?.id, data },
        {
          onSuccess: (saved) => {
            toast.success('Organization saved');
            onOpenChange(false);
            onSaved?.(saved);
          },
          onError: (error) => setSummary(applyServerErrors(error, setError, ['name', 'website', 'industry', 'notes'])),
        },
      );
    },
    (formErrors) => setSummary(invalidSummary(formErrors, { name: 'name' }, 'organization')),
  );

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={organization ? 'Edit organization' : 'Add organization'}
      onSubmit={submit}
      saving={save.isPending}
      summary={summary}
      initialFocus="org-name"
    >
      <div className={gridClass}>
        <Field id="org-name" label="Name" required error={errors.name?.message} wide>
          <input id="org-name" className={fieldClass} aria-invalid={!!errors.name} {...register('name')} />
        </Field>
        <Field id="org-industry" label="Industry" error={errors.industry?.message}>
          <input id="org-industry" className={fieldClass} {...register('industry')} />
        </Field>
        <Field id="org-website" label="Website" error={errors.website?.message}>
          <input
            id="org-website"
            className={fieldClass}
            placeholder="example.com"
            aria-invalid={!!errors.website}
            {...register('website')}
          />
        </Field>
        <Field id="org-notes" label="Notes" wide>
          <textarea id="org-notes" className={fieldClass} rows={3} {...register('notes')} />
        </Field>
      </div>
    </FormDialog>
  );
}
