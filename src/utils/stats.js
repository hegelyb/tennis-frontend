// Pure helpers for match statistics. Rows come straight from the CSV.

export const toDate = (iso) => new Date(`${iso}T00:00:00`);

export const toISO = (d) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const winnerKey = (row) => (row?.winner || '').toLowerCase(); // 'bence' | 'berec' | 'draw'

export function sortByDate(rows) {
  return [...rows].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

export function formatDate(iso, opts = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) {
  if (!iso) return '';
  return toDate(iso).toLocaleDateString('en-GB', opts);
}

export function daysAgo(iso, today = new Date()) {
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const days = Math.round((start - toDate(iso)) / 86400000);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  return `${days} days ago`;
}

const SETS = ['set1', 'set2', 'set3'];

function parseSet(s) {
  const m = /^(\d+)\s*-\s*(\d+)$/.exec((s || '').trim());
  return m ? [Number(m[1]), Number(m[2])] : null;
}

// Set scores are always written Bence–Berec: "6-2" is a Bence set, "3-6" a Berec set.
export function setScores(row) {
  return SETS.map((k) => row[k]).filter((s) => parseSet(s));
}

export function gamesFor(row) {
  let w = 0;
  let l = 0;
  setScores(row).forEach((s) => {
    const [a, b] = parseSet(s);
    w += a;
    l += b;
  });
  return { bence: w, berec: l };
}

export function computeStats(sorted) {
  const s = {
    total: sorted.length,
    bence: 0,
    berec: 0,
    draw: 0,
    games: { bence: 0, berec: 0 },
    longest: { bence: 0, berec: 0 },
    current: { who: null, count: 0 },
    byCourt: {},
    lead: [{ date: null, lead: 0 }],
  };
  let run = { who: null, count: 0 };
  let lead = 0;
  sorted.forEach((row) => {
    const w = winnerKey(row);
    if (w === 'bence' || w === 'berec' || w === 'draw') s[w] += 1;
    const g = gamesFor(row);
    s.games.bence += g.bence;
    s.games.berec += g.berec;

    const court = row.court || 'unknown';
    s.byCourt[court] = s.byCourt[court] || { bence: 0, berec: 0, draw: 0 };
    if (s.byCourt[court][w] !== undefined) s.byCourt[court][w] += 1;

    run = run.who === w ? { who: w, count: run.count + 1 } : { who: w, count: 1 };
    if (w === 'bence' || w === 'berec') s.longest[w] = Math.max(s.longest[w], run.count);

    if (w === 'bence') lead += 1;
    if (w === 'berec') lead -= 1;
    s.lead.push({ date: row.date, lead, row });
  });
  s.current = run;
  s.pct = (n) => (s.total ? Math.round((n / s.total) * 100) : 0);
  return s;
}

export const PRESETS = [
  { id: 'last5', label: 'Last 5' },
  { id: 'last10', label: 'Last 10' },
  { id: '3m', label: 'Last 3 months' },
  { id: 'all', label: 'Whole season' },
];

// ---- Seasons ----
// One season per calendar year. A year can be renamed here (2025 was just two warm-up matches).
const SEASON_NAMES = { 2025: '2025 Preseason' };

export function seasonsFrom(rows) {
  const years = [...new Set(rows.map((r) => (r.date || '').slice(0, 4)).filter(Boolean))].sort();
  return [
    ...years.map((y) => ({ id: y, label: SEASON_NAMES[y] || `${y} Season` })),
    { id: 'all', label: 'All-time' },
  ];
}

export function filterSeason(rows, season) {
  return season === 'all' ? rows : rows.filter((r) => r.date.startsWith(season));
}

export function applyFilters(sorted, f, today = new Date()) {
  let r = sorted.filter(
    (x) => (!f.location || x.location === f.location) && (!f.court || x.court === f.court)
  );
  switch (f.preset) {
    case 'last5':
      return r.slice(-5);
    case 'last10':
      return r.slice(-10);
    case '3m': {
      const d = new Date(today);
      d.setMonth(d.getMonth() - 3);
      const cutoff = toISO(d);
      return r.filter((x) => x.date >= cutoff);
    }
    case 'custom':
      return r.filter((x) => (!f.from || x.date >= f.from) && (!f.to || x.date <= f.to));
    default:
      return r;
  }
}

// ---- Season finale ----

export const seasonEndDate = (year) => `${year}-12-31`;

// The finale card appears on the last day of the year (add ?finale to the URL to preview it early).
export function finaleVisible(year, today = new Date(), preview = false) {
  return preview || toISO(today) >= seasonEndDate(year);
}

const margin = (row) => {
  const g = gamesFor(row);
  return Math.abs(g.bence - g.berec);
};

export function seasonSummary(rows) {
  const s = computeStats(rows);
  const decided = rows.filter((r) => ['bence', 'berec'].includes(winnerKey(r)));
  const champion = s.bence > s.berec ? 'bence' : s.berec > s.bence ? 'berec' : 'shared';

  const biggest = decided.reduce((best, r) => (!best || margin(r) > margin(best) ? r : best), null);
  const closest = decided.reduce((best, r) => (!best || margin(r) <= margin(best) ? r : best), null);

  const leads = s.lead.slice(1);
  const low = leads.reduce((a, p) => (!a || p.lead < a.lead ? p : a), null);
  const high = leads.reduce((a, p) => (!a || p.lead > a.lead ? p : a), null);
  const final = leads.length ? leads[leads.length - 1].lead : 0;
  let comeback = null;
  if (low && low.lead < 0 && final > 0) comeback = { who: 'Bence', from: low.lead, to: final, date: low.date };
  if (high && high.lead > 0 && final < 0) comeback = { who: 'Berec', from: -high.lead, to: -final, date: high.date };

  const byMonth = {};
  rows.forEach((r) => {
    const m = r.date.slice(0, 7);
    byMonth[m] = (byMonth[m] || 0) + 1;
  });
  const busiest = Object.entries(byMonth).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? 1 : -1))[0];

  return { ...s, champion, biggest, closest, comeback, busiest, final };
}
