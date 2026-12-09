import { joinList } from './deleteMessage';

/** The summary a form shows when required fields are empty, e.g. "Add a name and a value to save this deal." */
export function missingSummary(missing: string[], record: string): string {
  return `Add ${joinList(missing.map(withArticle))} to save this ${record}.`;
}

function withArticle(label: string): string {
  return /^[aeiou]/i.test(label) ? `an ${label}` : `a ${label}`;
}
