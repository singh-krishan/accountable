/** Money always shows its currency (brand tone, spec concern 13). Values are whole US dollars. */
export function formatMoney(value: number): string {
  return `$${Math.round(value).toLocaleString('en-US')} USD`;
}

/** Short form for cards and chart axes, where the panel or axis title says USD. */
export function formatMoneyShort(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1_000_000) return `${sign}$${trim(abs / 1_000_000)}M`;
  if (abs >= 1_000) return `${sign}$${Math.round(abs / 1_000)}k`;
  return `${sign}$${Math.round(abs)}`;
}

function trim(n: number): string {
  return n.toFixed(1).replace(/\.0$/, '');
}

export function formatPercent(value: number): string {
  return `${Math.round(value)}%`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Parse "2026-12-07" or "2026-12-07T09:30:00" as local time, never UTC. */
export function parseLocal(value: string): Date {
  const [datePart, timePart = '00:00:00'] = value.split('T');
  const [y, m, d] = datePart.split('-').map(Number);
  const [hh = 0, mm = 0, ss = 0] = timePart.split(':').map((p) => Number(p.slice(0, 2)));
  return new Date(y, m - 1, d, hh, mm, ss);
}

/** "Dec 7, 2026" */
export function formatDate(value: string | null | undefined): string {
  if (!value) return '';
  const d = parseLocal(value);
  return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

const LONG_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** "Monday 7 December 2026", for the dashboard header (mockup A). */
export function formatDateLong(value: string | null | undefined): string {
  if (!value) return '';
  const d = parseLocal(value);
  return `${WEEKDAYS[d.getDay()]} ${d.getDate()} ${LONG_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/** "Dec 7" */
export function formatDateShort(value: string | null | undefined): string {
  if (!value) return '';
  const d = parseLocal(value);
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

/** "Dec 7, 2026 at 09:30" */
export function formatDateTime(value: string): string {
  const d = parseLocal(value);
  const time = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  return `${formatDate(value)} at ${time}`;
}

/** "Just now", "3 h ago", "2 d ago", then the date after a week. */
export function formatRelative(value: string, now: Date = new Date()): string {
  const minutes = Math.round((now.getTime() - parseLocal(value).getTime()) / 60_000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days <= 7) return `${days} d ago`;
  return formatDateShort(value);
}
