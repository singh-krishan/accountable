import type { DeleteImpact } from '../api/types';
import { formatMoney } from './format';

function count(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** The confirmation sentence for a delete (spec R-DEL-2). */
export function deleteMessage(impact: DeleteImpact): string {
  const parts: string[] = [];
  if (impact.contacts) parts.push(count(impact.contacts, 'contact', 'contacts'));
  // A deal's own impact counts the deal itself, which is not "also" deleted.
  if (impact.deals && impact.kind !== 'deal') {
    parts.push(`${count(impact.deals, 'deal', 'deals')} worth ${formatMoney(impact.deals_value)}`);
  }
  if (impact.activities) parts.push(count(impact.activities, 'activity', 'activities'));
  const also = parts.length ? ` This also deletes ${joinList(parts)}.` : '';
  return `Delete ${impact.name}?${also}${dealNames(impact)} This can't be undone.`;
}

const NAMED = 5;

/** Names the deals that go, so a large one is never lost by surprise (spec concern 4). */
function dealNames(impact: DeleteImpact): string {
  const names = impact.kind === 'deal' ? [] : (impact.deal_names ?? []);
  if (names.length === 0) return '';
  const more = names.length - NAMED;
  const listed = more > 0 ? [...names.slice(0, NAMED), `${more} more`] : names;
  return names.length === 1 ? ` The deal is ${names[0]}.` : ` The deals are ${joinList(listed)}.`;
}

export function joinList(items: string[]): string {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}
