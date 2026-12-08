// Mockup C: slim icon rail shell.
function renderRail(active) {
  const nav = [['dashboard', 'Home'], ['orgs', 'Orgs'], ['contacts', 'Contacts'], ['deals', 'Deals'], ['pipeline', 'Pipeline']];
  document.getElementById('rail').innerHTML = `<div class="mark" title="Accountable">A</div>` +
    nav.map(([id, n]) => `<a class="${id === active ? 'active' : ''}" href="#">${icon(id, 20)}<span>${n}</span></a>`).join('');
}
// Funnel of stacked trapezoids, labels to the right.
function funnelSvg(w, h) {
  const n = FUNNEL.length, gap = 4, bh = (h - gap * (n - 1)) / n, fw = w * 0.52, cx = fw / 2, max = FUNNEL[0].value;
  const half = (v) => Math.max(16, (v / max) * fw / 2);
  let s = `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="Sales funnel">`;
  FUNNEL.forEach((f, i) => {
    const y = i * (bh + gap), a = half(f.value), b = half(FUNNEL[Math.min(i + 1, n - 1)].value) * (i === n - 1 ? 1 : 1);
    s += `<path d="M${cx - a},${y} H${cx + a} L${cx + b},${y + bh} H${cx - b} Z" fill="${f.color}"><title>${f.name}: ${fmtMoney(f.value)}</title></path>`;
    const lx = fw + 20, pct = i ? Math.round((f.value / FUNNEL[i - 1].value) * 100) + '% of previous' : 'all deals';
    s += `<text x="${lx}" y="${y + bh / 2 - 4}" class="flabel">${f.name}</text>`;
    s += `<text x="${w}" y="${y + bh / 2 - 4}" text-anchor="end" class="fval">${fmtMoney(f.value)}</text>`;
    s += `<text x="${lx}" y="${y + bh / 2 + 12}" class="fsub">${f.count} deals · ${pct}</text>`;
  });
  return s + '</svg>';
}
// Won above the baseline, lost below it.
function wonLostSvg(w, h) {
  const pad = { l: 24, r: 6, t: 10, b: 22 }, ih = h - pad.t - pad.b, mid = pad.t + ih * 0.6, up = ih * 0.6, dn = ih * 0.4;
  const slot = (w - pad.l - pad.r) / 12, bw = Math.min(16, slot - 8);
  let s = `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="Deals won and lost by month">`;
  [1, 2, 3].forEach((k) => (s += `<line x1="${pad.l}" x2="${w - pad.r}" y1="${mid - (k / 3) * up}" y2="${mid - (k / 3) * up}" stroke="rgba(7,59,76,.08)" stroke-dasharray="2 4"/><text x="${pad.l - 8}" y="${mid - (k / 3) * up + 4}" text-anchor="end" class="axis">${k}</text>`));
  s += `<line x1="${pad.l}" x2="${w - pad.r}" y1="${mid}" y2="${mid}" stroke="rgba(7,59,76,.25)"/>`;
  s += `<text x="${pad.l - 8}" y="${mid + dn * 0.75 + 4}" text-anchor="end" class="axis">2</text>`;
  MONTHLY.forEach((m, i) => {
    const x = pad.l + slot * i + (slot - bw) / 2;
    if (m.won) { const hh = (m.won / 3) * up; s += `<path d="${barPath(x, mid - hh - 1, bw, hh)}" fill="#06D6A0"><title>${m.label}: ${m.won} won</title></path>`; }
    if (m.lost) { const hh = (m.lost / 2) * dn * 0.75; s += `<path d="${barPath(x, mid + 1, bw, hh)}" transform="rotate(180 ${x + bw / 2} ${mid + 1 + hh / 2})" fill="#CDD8DB"><title>${m.label}: ${m.lost} lost</title></path>`; }
    s += `<text x="${x + bw / 2}" y="${h - 4}" text-anchor="middle" class="axis">${m.label}</text>`;
  });
  return s + '</svg>';
}
