// Shared sample data and chart helpers for the Accountable mockups.
// Mockups only: the real app gets this from the API (see docs/spec.md).

const TODAY = new Date('2026-12-07T09:00:00');

const STAGES = [
  { id: 'new', name: 'New', color: '#118AB2', ink: '#FFFFFF', prob: 10 },
  { id: 'qualified', name: 'Qualified', color: '#FFC145', ink: '#073B4C', prob: 25 },
  { id: 'proposal', name: 'Proposal', color: '#F78C6B', ink: '#073B4C', prob: 50 },
  { id: 'negotiation', name: 'Negotiation', color: '#073B4C', ink: '#FFFFFF', prob: 75 },
  { id: 'won', name: 'Won', color: '#06D6A0', ink: '#073B4C', prob: 100 },
  { id: 'lost', name: 'Lost', color: '#CDD8DB', ink: '#073B4C', prob: 0 },
];
const STAGE = Object.fromEntries(STAGES.map((s, i) => [s.id, { ...s, rank: i }]));
const OPEN_STAGES = ['new', 'qualified', 'proposal', 'negotiation'];

// Deals in board order. `last` is the stage a lost deal was in before Lost.
const DEALS = [
  { name: 'Warehouse sensors pilot', org: 'Copperline Logistics', contact: 'Dana Okafor', stage: 'new', value: 18000, close: '2027-02-15' },
  { name: 'Front desk tablets', org: 'Saltmarsh Hotels', contact: 'Sofia Alvarez', stage: 'new', value: 9500, close: '2027-01-30' },
  { name: 'Clinic scheduling rollout', org: 'Brightwater Health', contact: 'Priya Raman', stage: 'qualified', value: 42000, close: '2027-01-20' },
  { name: 'Store footfall analytics', org: 'Juniper Retail Group', contact: 'Marcus Bell', stage: 'qualified', value: 27500, close: '2026-11-28' },
  { name: 'Plant maintenance contract', org: 'Alder & Finch Manufacturing', contact: 'Tom Whitaker', stage: 'proposal', value: 64000, close: '2026-12-19' },
  { name: 'Developer seats renewal', org: 'Kestrel Software', contact: 'Lena Fischer', stage: 'proposal', value: 31000, close: '2027-01-10' },
  { name: 'Fleet tracking upgrade', org: 'Copperline Logistics', contact: 'Dana Okafor', stage: 'negotiation', value: 88000, close: '2026-12-02' },
  { name: 'Guest Wi-Fi refresh', org: 'Saltmarsh Hotels', contact: 'Ravi Menon', stage: 'negotiation', value: 23000, close: '2026-12-22' },
  { name: 'Ward tablets phase 2', org: 'Brightwater Health', contact: 'Priya Raman', stage: 'won', value: 14000, close: '2026-12-03' },
  { name: 'Line sensors retrofit', org: 'Alder & Finch Manufacturing', contact: 'Tom Whitaker', stage: 'won', value: 30000, close: '2026-11-21' },
  { name: 'Annual support plan', org: 'Kestrel Software', contact: 'Lena Fischer', stage: 'won', value: 22000, close: '2026-11-06' },
  { name: 'POS integration', org: 'Juniper Retail Group', contact: 'Marcus Bell', stage: 'won', value: 18500, close: '2026-10-14' },
  { name: 'Route planning licences', org: 'Copperline Logistics', contact: 'Owen Price', stage: 'won', value: 26000, close: '2026-09-25' },
  { name: 'Patient portal', org: 'Brightwater Health', contact: 'Grace Liu', stage: 'won', value: 18000, close: '2026-09-04' },
  { name: 'Spa booking system', org: 'Saltmarsh Hotels', contact: 'Sofia Alvarez', stage: 'won', value: 9800, close: '2026-08-19' },
  { name: 'Quality audit tooling', org: 'Alder & Finch Manufacturing', contact: 'Hannah Cole', stage: 'won', value: 21000, close: '2026-07-08' },
  { name: 'CI pipeline seats', org: 'Kestrel Software', contact: 'Lena Fischer', stage: 'won', value: 16000, close: '2026-06-24' },
  { name: 'Loyalty app', org: 'Juniper Retail Group', contact: 'Marcus Bell', stage: 'won', value: 22000, close: '2026-06-03' },
  { name: 'Dock scheduling', org: 'Copperline Logistics', contact: 'Dana Okafor', stage: 'won', value: 15500, close: '2026-04-16' },
  { name: 'Staff rota module', org: 'Saltmarsh Hotels', contact: 'Ravi Menon', stage: 'won', value: 11000, close: '2026-03-27' },
  { name: 'Lab results feed', org: 'Brightwater Health', contact: 'Grace Liu', stage: 'won', value: 15000, close: '2026-03-09' },
  { name: 'Starter licences', org: 'Kestrel Software', contact: 'Lena Fischer', stage: 'won', value: 12000, close: '2026-01-22' },
  { name: 'Shelf labels trial', org: 'Juniper Retail Group', contact: 'Marcus Bell', stage: 'lost', last: 'proposal', value: 19000, close: '2026-10-02' },
  { name: 'Conference AV', org: 'Saltmarsh Hotels', contact: 'Sofia Alvarez', stage: 'lost', last: 'new', value: 8000, close: '2026-08-11' },
  { name: 'Forklift telemetry', org: 'Copperline Logistics', contact: 'Owen Price', stage: 'lost', last: 'negotiation', value: 30000, close: '2026-05-20' },
  { name: 'Robot cell planning', org: 'Alder & Finch Manufacturing', contact: 'Hannah Cole', stage: 'lost', last: 'qualified', value: 15000, close: '2026-05-06' },
  { name: 'Security review', org: 'Kestrel Software', contact: 'Lena Fischer', stage: 'lost', last: 'proposal', value: 22000, close: '2026-02-17' },
].map((d) => ({ ...d, prob: STAGE[d.stage].prob }));

const FOLLOW_UPS = [
  { date: '2026-11-30', text: 'Chase the signed NDA', on: 'Store footfall analytics', kind: 'email' },
  { date: '2026-12-01', text: 'Send revised pricing for 40 vans', on: 'Fleet tracking upgrade', kind: 'email' },
  { date: '2026-12-04', text: 'Confirm pilot dates with the clinic leads', on: 'Priya Raman', kind: 'call' },
  { date: '2026-12-08', text: 'Walk Tom through the maintenance proposal', on: 'Plant maintenance contract', kind: 'call' },
  { date: '2026-12-10', text: 'Share the access point survey', on: 'Guest Wi-Fi refresh', kind: 'email' },
  { date: '2026-12-14', text: 'Check seat count before renewal', on: 'Lena Fischer', kind: 'note' },
  { date: '2026-12-18', text: 'Book a site visit at the Leeds depot', on: 'Warehouse sensors pilot', kind: 'call' },
];

const RECENT = [
  { when: '2026-12-07T08:40', kind: 'stage', text: 'Moved from Proposal to Negotiation', on: 'Guest Wi-Fi refresh', from: 'proposal', to: 'negotiation' },
  { when: '2026-12-06T16:10', kind: 'call', text: 'Ravi wants the rollout split across two weekends', on: 'Ravi Menon' },
  { when: '2026-12-05T11:25', kind: 'email', text: 'Sent the clinic scheduling deck and pricing tiers', on: 'Clinic scheduling rollout' },
  { when: '2026-12-04T15:02', kind: 'note', text: 'Marcus is on leave until the 9th; legal has the NDA', on: 'Marcus Bell' },
  { when: '2026-12-03T10:30', kind: 'stage', text: 'Moved from Negotiation to Won', on: 'Ward tablets phase 2', from: 'negotiation', to: 'won' },
  { when: '2026-12-02T14:45', kind: 'call', text: 'Dana asked for a 40-van price before the board meets', on: 'Fleet tracking upgrade' },
];

// ---------- helpers ----------
const fmtMoney = (v) => '$' + Math.round(v).toLocaleString('en-US') + ' USD';
const fmtShort = (v) => (v >= 1e6 ? '$' + (v / 1e6).toFixed(1).replace(/\.0$/, '') + 'M' : v >= 1000 ? '$' + Math.round(v / 1000) + 'k' : '$' + v);
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const parseDate = (s) => new Date(s + (s.length === 10 ? 'T00:00:00' : ''));
const fmtDate = (s) => { const d = parseDate(s); return MONTHS[d.getMonth()] + ' ' + d.getDate(); };
const daysFrom = (s) => Math.round((parseDate(s) - new Date('2026-12-07T00:00:00')) / 86400000);
const relDays = (s) => { const n = daysFrom(s); return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n === -1 ? 'Yesterday' : n < 0 ? `${-n} days overdue` : `In ${n} days`; };
const relTime = (s) => { const h = Math.round((TODAY - parseDate(s)) / 3600000); return h < 1 ? 'Just now' : h < 24 ? `${h} h ago` : `${Math.round(h / 24)} d ago`; };
const isOpen = (d) => OPEN_STAGES.includes(d.stage);
const isLate = (d) => isOpen(d) && daysFrom(d.close) < 0;
const expected = (d) => Math.round((d.value * d.prob) / 100);
const initials = (n) => n.split(' ').map((p) => p[0]).join('');
const sum = (a, f) => a.reduce((t, x) => t + f(x), 0);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

const openDeals = DEALS.filter(isOpen);
const TOTALS = {
  openValue: sum(openDeals, (d) => d.value),
  openCount: openDeals.length,
  expected: sum(openDeals, expected),
  wonValue: sum(DEALS.filter((d) => d.stage === 'won'), (d) => d.value),
  wonCount: DEALS.filter((d) => d.stage === 'won').length,
  lostCount: DEALS.filter((d) => d.stage === 'lost').length,
  lateCount: openDeals.filter(isLate).length,
};
TOTALS.winRate = Math.round((TOTALS.wonCount / (TOTALS.wonCount + TOTALS.lostCount)) * 100);

// Last 12 months including this one: Jan..Dec 2026.
const MONTHLY = MONTHS.map((m, i) => {
  const inMonth = (d) => parseDate(d.close).getMonth() === i && parseDate(d.close).getFullYear() === 2026;
  const won = DEALS.filter((d) => d.stage === 'won' && inMonth(d));
  return { label: m, revenue: sum(won, (d) => d.value), won: won.length, lost: DEALS.filter((d) => d.stage === 'lost' && inMonth(d)).length };
});

// A deal reaches a stage if it is there now or has passed it; lost deals count up to their last stage.
const FUNNEL = ['new', 'qualified', 'proposal', 'negotiation', 'won'].map((id) => {
  const r = STAGE[id].rank;
  const reached = DEALS.filter((d) => (d.stage === 'lost' ? STAGE[d.last].rank : STAGE[d.stage].rank) >= r);
  return { ...STAGE[id], value: sum(reached, (d) => d.value), count: reached.length };
});

const byStage = (id) => DEALS.filter((d) => d.stage === id);

// ---------- SVG charts ----------
// Rounded data-end on top, square at the baseline.
function barPath(x, y, w, h, r = 4) {
  if (h <= 0) return '';
  r = Math.min(r, w / 2, h);
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
}
// Rounded data-end on the right, square at the left baseline.
function hbarPath(x, y, w, h, r = 4) {
  if (w <= 0) return '';
  r = Math.min(r, h / 2, w);
  return `M${x},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h - r}Q${x + w},${y + h} ${x + w - r},${y + h}H${x}Z`;
}

function niceMax(v) {
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  for (const m of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (m * p >= v) return m * p;
  return 10 * p;
}

// Area + line chart of one series. opts: { w, h, values, labels, color, fill, yFmt, ink, muted, grid }
function lineChart(o) {
  const { w, h, values, labels } = o;
  const pad = { l: 52, r: 16, t: 16, b: 28, ...(o.pad || {}) };
  const max = niceMax(Math.max(...values));
  const iw = w - pad.l - pad.r, ih = h - pad.t - pad.b;
  const X = (i) => pad.l + (i * iw) / (values.length - 1);
  const Y = (v) => pad.t + ih - (v / max) * ih;
  const pts = values.map((v, i) => [X(i), Y(v)]);
  const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('');
  const area = line + `L${X(values.length - 1)},${pad.t + ih}L${X(0)},${pad.t + ih}Z`;
  const gid = 'g' + Math.random().toString(36).slice(2, 7);
  let s = `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="${esc(o.label || 'Line chart')}">`;
  s += `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${o.color}" stop-opacity="${o.fillOpacity ?? 0.22}"/><stop offset="1" stop-color="${o.color}" stop-opacity="0"/></linearGradient></defs>`;
  for (let k = 0; k <= 4; k++) {
    const v = (max * k) / 4, y = Y(v);
    s += `<line x1="${pad.l}" x2="${w - pad.r}" y1="${y}" y2="${y}" stroke="${o.grid || 'rgba(7,59,76,.08)'}" ${k === 0 ? '' : 'stroke-dasharray="2 4"'}/>`;
    s += `<text x="${pad.l - 10}" y="${y + 4}" text-anchor="end" class="axis">${(o.yFmt || fmtShort)(v)}</text>`;
  }
  labels.forEach((l, i) => (s += `<text x="${X(i)}" y="${h - 6}" text-anchor="middle" class="axis">${l}</text>`));
  if (o.fill !== false) s += `<path d="${area}" fill="url(#${gid})"/>`;
  s += `<path d="${line}" fill="none" stroke="${o.color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`;
  pts.forEach((p, i) => {
    const last = i === pts.length - 1;
    s += `<circle cx="${p[0]}" cy="${p[1]}" r="${last ? 5 : 3.5}" fill="${last ? o.color : '#fff'}" stroke="${o.color}" stroke-width="2"><title>${labels[i]}: ${fmtMoney(values[i])}</title></circle>`;
  });
  // Selective direct labels: the peak and the latest month.
  const peak = values.indexOf(Math.max(...values));
  [peak, values.length - 1].filter((v, i, a) => a.indexOf(v) === i).forEach((i) => {
    const lastPt = i === pts.length - 1;
    s += `<text x="${pts[i][0] + (lastPt ? -10 : 0)}" y="${pts[i][1] - 12}" text-anchor="${lastPt ? 'end' : 'middle'}" class="dlabel">${fmtShort(values[i])}</text>`;
  });
  return s + '</svg>';
}

// Grouped bars. series: [{ name, color, values }]
function groupedBars(o) {
  const { w, h, labels, series } = o;
  const pad = { l: 28, r: 8, t: 14, b: 28, ...(o.pad || {}) };
  const max = Math.max(o.max || 0, ...series.flatMap((s) => s.values));
  const iw = w - pad.l - pad.r, ih = h - pad.t - pad.b;
  const slot = iw / labels.length;
  const bw = Math.min(o.barWidth || 10, (slot - 6) / series.length - 2);
  const Y = (v) => (v / max) * ih;
  let s = `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="${esc(o.label || 'Bar chart')}">`;
  for (let k = 0; k <= max; k++) {
    const y = pad.t + ih - Y(k);
    s += `<line x1="${pad.l}" x2="${w - pad.r}" y1="${y}" y2="${y}" stroke="rgba(7,59,76,.08)" ${k === 0 ? '' : 'stroke-dasharray="2 4"'}/>`;
    s += `<text x="${pad.l - 8}" y="${y + 4}" text-anchor="end" class="axis">${k}</text>`;
  }
  labels.forEach((l, i) => {
    const cx = pad.l + slot * i + slot / 2;
    const gw = series.length * bw + (series.length - 1) * 2;
    series.forEach((se, j) => {
      const v = se.values[i], bh = Y(v), x = cx - gw / 2 + j * (bw + 2);
      if (v) s += `<path d="${barPath(x, pad.t + ih - bh, bw, bh)}" fill="${se.color}"><title>${l}: ${v} ${se.name.toLowerCase()}</title></path>`;
    });
    s += `<text x="${cx}" y="${h - 6}" text-anchor="middle" class="axis">${o.shortLabels ? l[0] : l}</text>`;
  });
  return s + '</svg>';
}

const ICONS = {
  dashboard: '<path d="M3 13h8V3H3zM13 21h8V11h-8zM3 21h8v-6H3zM13 3v6h8V3z"/>',
  orgs: '<path d="M3 21h18M5 21V7l7-4 7 4v14M9 9h1M14 9h1M9 13h1M14 13h1M9 17h1M14 17h1"/>',
  contacts: '<circle cx="9" cy="8" r="4"/><path d="M2 21v-1a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v1M17 4a4 4 0 0 1 0 8M22 21v-1a6 6 0 0 0-4-5.6"/>',
  deals: '<path d="M12 2v20M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
  pipeline: '<rect x="3" y="3" width="5" height="18" rx="1.5"/><rect x="10" y="3" width="5" height="12" rx="1.5"/><rect x="17" y="3" width="4" height="7" rx="1.5"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  note: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM14 3v6h6M8 13h8M8 17h5"/>',
  call: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
  email: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
  stage: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  alert: '<circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16h.01"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  filter: '<path d="M22 3H2l8 9.5V19l4 2v-8.5z"/>',
  more: '<circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/>',
};
const icon = (n, size = 18) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n]}</svg>`;
const stageBadge = (id) => `<span class="badge" style="background:${STAGE[id].color};color:${STAGE[id].ink}">${STAGE[id].name}</span>`;
