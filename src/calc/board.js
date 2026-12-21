import { WEEK_BAR } from '../periods.js';

const sum = (rows, key) => rows.reduce((s, r) => s + (Number(r[key]) || 0), 0);

// Conversions and revenue for each associate against their personal targets,
// ranked by conversions, then revenue, then name.
export function board({ newSales, targets }) {
  const out = targets.map((t) => {
    const mine = newSales.filter((r) => r.sold_by.toLowerCase() === t.key);
    const wk = mine.filter((r) => r.in_week);
    const conv = sum(mine, 'conversion');
    const rev = Math.round(sum(mine, 'revenue'));
    const wconv = sum(wk, 'conversion');
    const wrev = Math.round(sum(wk, 'revenue'));
    const ct = Number(t.conversions_target);
    const rt = Number(t.revenue_target);
    return {
      key: t.key,
      associate: t.associate,
      studio: t.studio,
      conversions: conv,
      conversions_target: ct,
      revenue: rev,
      revenue_target: rt,
      conversions_pct: ct ? conv / ct : 0,
      revenue_pct: rt ? rev / rt : 0,
      both_met: conv >= ct && rev >= rt ? 'Yes' : 'No',
      week_conversions: wconv,
      week_revenue: wrev,
      week_bar: wconv >= WEEK_BAR.conversions && wrev >= WEEK_BAR.revenue ? 'Yes' : 'No',
    };
  });

  out.sort(
    (a, b) =>
      b.conversions - a.conversions ||
      b.revenue - a.revenue ||
      a.associate.localeCompare(b.associate),
  );
  out.forEach((r, i) => {
    r.rank = i + 1;
  });
  return out;
}
