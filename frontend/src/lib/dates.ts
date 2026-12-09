import type { StageId } from './stages';
import { isOpenStage } from './stages';

/** Today's date on this computer as "YYYY-MM-DD". */
export function todayISO(now: Date = new Date()): string {
  return toISODate(now);
}

export function toISODate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** "YYYY-MM-DDTHH:MM" for a datetime-local input. */
export function toLocalDateTime(d: Date): string {
  return `${toISODate(d)}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** Still open after its expected close date (spec D-2). ISO dates compare as strings. */
export function isLate(stage: StageId, closeDate: string | null, today: string): boolean {
  return isOpenStage(stage) && !!closeDate && closeDate < today;
}

/** A follow-up not done and due before today (spec A-5). */
export function isOverdue(followUp: string | null, done: boolean, today: string): boolean {
  return !!followUp && !done && followUp < today;
}
