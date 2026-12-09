import type { Activity, Contact, Deal } from '../api/types';

export function deal(over: Partial<Deal> & Pick<Deal, 'id'>): Deal {
  return {
    name: `Deal ${over.id}`,
    organization_id: 1,
    organization_name: 'Northwind',
    contact_id: null,
    contact_name: null,
    stage: 'new',
    value: 10000,
    probability: 10,
    close_date: null,
    position: 0,
    expected: 1000,
    late: false,
    ...over,
  };
}

export function contact(over: Partial<Contact> & Pick<Contact, 'id' | 'name'>): Contact {
  return {
    email: null,
    phone: null,
    job_title: null,
    organization_id: 1,
    organization_name: 'Northwind',
    status: 'lead',
    ...over,
  } as Contact;
}

export function activity(over: Partial<Activity> & Pick<Activity, 'id'>): Activity {
  return {
    kind: 'note',
    contact_id: null,
    deal_id: 1,
    contact_name: null,
    deal_name: 'Fleet upgrade',
    description: `Activity ${over.id}`,
    occurred_at: '2026-12-01T10:00:00',
    follow_up_date: null,
    done: false,
    from_stage: null,
    to_stage: null,
    editable: over.kind !== 'stage_change',
    ...over,
  };
}
