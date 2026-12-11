import type { StageId, StatusId } from '../lib/stages';

export interface Organization {
  id: number;
  name: string;
  website: string | null;
  industry: string | null;
  notes: string | null;
  contact_count: number;
  open_deal_count: number;
  open_value: number;
  created_at: string;
}

export interface Contact {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  job_title: string | null;
  organization_id: number | null;
  organization_name: string | null;
  status: StatusId;
}

export interface Deal {
  id: number;
  name: string;
  organization_id: number;
  organization_name: string;
  contact_id: number | null;
  contact_name: string | null;
  stage: StageId;
  value: number;
  probability: number;
  close_date: string | null;
  position: number;
  expected: number;
  late: boolean;
}

export interface OrganizationDetail extends Organization {
  contacts: Contact[];
  deals: Deal[];
}

export interface ContactDetail extends Contact {
  deals: Deal[];
}

export type ActivityKind = 'note' | 'call' | 'email' | 'stage_change';

export interface Activity {
  id: number;
  kind: ActivityKind;
  contact_id: number | null;
  deal_id: number | null;
  contact_name: string | null;
  deal_name: string | null;
  description: string;
  occurred_at: string;
  follow_up_date: string | null;
  done: boolean;
  from_stage: StageId | null;
  to_stage: StageId | null;
  editable: boolean;
}

export type RecordKind = 'organization' | 'contact' | 'deal';

export interface DeleteImpact {
  kind: RecordKind;
  id: number;
  name: string;
  contacts: number;
  deals: number;
  deals_value: number;
  /** The deals that go with it, most valuable first (empty when deleting a deal). */
  deal_names: string[];
  activities: number;
}

export interface Dashboard {
  today: string;
  totals: {
    open_value: number;
    open_count: number;
    expected: number;
    late_count: number;
    won_value: number;
    won_count: number;
    lost_count: number;
    win_rate: number | null;
  };
  months: { month: string; label: string; revenue: number; won: number; lost: number }[];
  funnel: { stage: StageId; value: number; count: number }[];
  follow_ups: { overdue: Activity[]; upcoming: Activity[] };
  recent: Activity[];
}
