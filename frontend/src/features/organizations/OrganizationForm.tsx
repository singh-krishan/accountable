import { useEffect, useState } from 'react';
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
    .refine((v) => v === '' || /^(https?:\/\/)?[^\s/]+\.[^\s/]+(\/\S*)?$/i.test(v), 'Enter a web address, such as example.com.'),
  industry: z.string(),
  notes: z.string(),
});
type Values = z.infer<typeof organizationSchema>;

const empty: Values = { name: '', website: '', industry: '', notes: '' };

export function OrganizationForm({
  open,
  onOpenChange,
  organization,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  organization?: Pick<Organization, 'id' | 'name' | 'website' | 'industry' | 'notes'> | null;
  onSaved?: (org: Organization) => void;
}) {
  const save = useSaveOrganization();
  const [summary, setSummary] = useState<string | null>(null);
  const { register, handleSubmit, reset, setError, formState: { errors } } = useForm<Values>({
    resolver: zodResolver(organizationSchema),
    defaultValues: empty,
  });

  useEffect(() => {
    if (!open) return;
    setSummary(null);
    reset(organization
      ? { name: organization.name, website: organization.website ?? '', industry: organization.industry ?? '', notes: organization.notes ?? '' }
      : empty);
    // Only when the dialog opens or switches record, so a background refresh never wipes typing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, organization?.id]);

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
    >
      <div className={gridClass}>
        <Field id="org-name" label="Name" required error={errors.name?.message} wide>
          <input id="org-name" className={fieldClass} autoFocus aria-invalid={!!errors.name} {...register('name')} />
        </Field>
        <Field id="org-industry" label="Industry" error={errors.industry?.message}>
          <input id="org-industry" className={fieldClass} {...register('industry')} />
        </Field>
        <Field id="org-website" label="Website" error={errors.website?.message}>
          <input id="org-website" className={fieldClass} placeholder="example.com" aria-invalid={!!errors.website} {...register('website')} />
        </Field>
        <Field id="org-notes" label="Notes" wide>
          <textarea id="org-notes" className={fieldClass} rows={3} {...register('notes')} />
        </Field>
      </div>
    </FormDialog>
  );
}
