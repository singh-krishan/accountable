import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api, failureReason } from './client';
import type {
  Activity,
  Contact,
  ContactDetail,
  Dashboard,
  Deal,
  DeleteImpact,
  Organization,
  OrganizationDetail,
  RecordKind,
} from './types';
import type { StageId } from '../lib/stages';
import { moveCard } from '../features/pipeline/board';

export const keys = {
  organizations: ['organizations'] as const,
  organization: (id: number) => ['organizations', id] as const,
  contacts: ['contacts'] as const,
  contact: (id: number) => ['contacts', id] as const,
  contactTimeline: (id: number) => ['contacts', id, 'timeline'] as const,
  deals: ['deals'] as const,
  deal: (id: number) => ['deals', id] as const,
  dealTimeline: (id: number) => ['deals', id, 'timeline'] as const,
  dashboard: ['dashboard'] as const,
  impact: (kind: RecordKind, id: number) => ['impact', kind, id] as const,
};

/**
 * Any change can move figures on several screens (lists, record pages, the board, the
 * dashboard), and the data is small, so every change refreshes everything (spec DB-7).
 */
export function refreshAll(client: QueryClient) {
  return client.invalidateQueries();
}

function useChange<TVars, TResult>(fn: (vars: TVars) => Promise<TResult>) {
  const client = useQueryClient();
  return useMutation({ mutationFn: fn, onSettled: () => refreshAll(client) });
}

// Organizations -------------------------------------------------------------------

export const useOrganizations = () =>
  useQuery({ queryKey: keys.organizations, queryFn: () => api<Organization[]>('/organizations') });

export const useOrganization = (id: number) =>
  useQuery({ queryKey: keys.organization(id), queryFn: () => api<OrganizationDetail>(`/organizations/${id}`) });

export type OrganizationInput = { name: string; website: string | null; industry: string | null; notes: string | null };

export const useSaveOrganization = () =>
  useChange(({ id, data }: { id?: number; data: OrganizationInput }) =>
    id
      ? api<Organization>(`/organizations/${id}`, { method: 'PATCH', body: data })
      : api<Organization>('/organizations', { method: 'POST', body: data }),
  );

// Contacts --------------------------------------------------------------------------

export const useContacts = () => useQuery({ queryKey: keys.contacts, queryFn: () => api<Contact[]>('/contacts') });

export const useContact = (id: number) =>
  useQuery({ queryKey: keys.contact(id), queryFn: () => api<ContactDetail>(`/contacts/${id}`) });

export const useContactTimeline = (id: number) =>
  useQuery({ queryKey: keys.contactTimeline(id), queryFn: () => api<Activity[]>(`/contacts/${id}/timeline`) });

export type ContactInput = Pick<Contact, 'name' | 'email' | 'phone' | 'job_title' | 'organization_id' | 'status'>;

export const useSaveContact = () =>
  useChange(({ id, data }: { id?: number; data: ContactInput }) =>
    id
      ? api<Contact>(`/contacts/${id}`, { method: 'PATCH', body: data })
      : api<Contact>('/contacts', { method: 'POST', body: data }),
  );

// Deals -------------------------------------------------------------------------------

export const useDeals = () => useQuery({ queryKey: keys.deals, queryFn: () => api<Deal[]>('/deals') });

export const useDeal = (id: number) => useQuery({ queryKey: keys.deal(id), queryFn: () => api<Deal>(`/deals/${id}`) });

export const useDealTimeline = (id: number) =>
  useQuery({ queryKey: keys.dealTimeline(id), queryFn: () => api<Activity[]>(`/deals/${id}/timeline`) });

export type DealInput = Pick<Deal, 'name' | 'organization_id' | 'contact_id' | 'stage' | 'value' | 'close_date'> & {
  probability: number | null;
};

export const useSaveDeal = () =>
  useChange(({ id, data }: { id?: number; data: DealInput }) =>
    id
      ? api<Deal>(`/deals/${id}`, { method: 'PATCH', body: data })
      : api<Deal>('/deals', { method: 'POST', body: data }),
  );

/**
 * Move a card on the board. The board changes at once (optimistic update); if the save
 * fails, it goes back to how it was (spec P-3).
 */
export function useMoveDeal() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, stage, index }: { id: number; stage: StageId; index: number }) =>
      api(`/deals/${id}/move`, { method: 'POST', body: { stage, index } }),
    onMutate: async ({ id, stage, index }) => {
      await client.cancelQueries({ queryKey: keys.deals });
      const previous = client.getQueryData<Deal[]>(keys.deals);
      if (previous) client.setQueryData<Deal[]>(keys.deals, moveCard(previous, id, stage, index));
      return { previous };
    },
    onError: (error, { id }, context) => {
      if (context?.previous) client.setQueryData(keys.deals, context.previous);
      const name = context?.previous?.find((d) => d.id === id)?.name ?? 'the deal';
      toast.error(`Couldn't move ${name}, so it's back where it was. ${failureReason(error)}`);
    },
    onSettled: () => refreshAll(client),
  });
}

// Activities ---------------------------------------------------------------------------

export type ActivityInput = {
  kind: 'note' | 'call' | 'email';
  description: string;
  occurred_at: string;
  follow_up_date: string | null;
  done: boolean;
  contact_id?: number | null;
  deal_id?: number | null;
};

export const useSaveActivity = () =>
  useChange(({ id, data }: { id?: number; data: Partial<ActivityInput> }) =>
    id
      ? api<Activity>(`/activities/${id}`, { method: 'PATCH', body: data })
      : api<Activity>('/activities', { method: 'POST', body: data }),
  );

export const useDeleteActivity = () => useChange((id: number) => api(`/activities/${id}`, { method: 'DELETE' }));

// Deletes -------------------------------------------------------------------------------

const PATHS: Record<RecordKind, string> = { organization: 'organizations', contact: 'contacts', deal: 'deals' };

export const useDeleteImpact = (kind: RecordKind, id: number | null) =>
  useQuery({
    queryKey: keys.impact(kind, id ?? 0),
    queryFn: () => api<DeleteImpact>(`/${PATHS[kind]}/${id}/delete-impact`),
    enabled: id !== null,
    staleTime: 0,
    gcTime: 0,
  });

/**
 * Delete a record. The kind travels with the id, so a dialog that resets its kind as it
 * closes can't change which kind of record the delete goes to.
 */
export function useDeleteRecord() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ kind, id }: { kind: RecordKind; id: number }) =>
      api<DeleteImpact>(`/${PATHS[kind]}/${id}`, { method: 'DELETE' }),
    onSuccess: (result, { kind, id }) => {
      // The record is gone: drop its own queries rather than refetch them into a 404.
      client.removeQueries({ queryKey: [PATHS[kind], id] });
      toast.success(`${result.name} deleted`);
    },
    onError: (error) => toast.error(error.message),
    onSettled: () => refreshAll(client),
  });
}

// Dashboard -----------------------------------------------------------------------------

export const useDashboard = () => useQuery({ queryKey: keys.dashboard, queryFn: () => api<Dashboard>('/dashboard') });
