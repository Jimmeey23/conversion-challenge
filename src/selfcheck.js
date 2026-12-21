// Builds the board for every period and prints a summary, without starting a
// server. Handy for checking the data and the arithmetic on their own:
//   npm run check
//   DATA_SOURCE=sample npm run check

import { PERIOD_IDS, resolvePeriod } from './periods.js';
import { getData } from './sources/index.js';
import { computeAll } from './calc/index.js';

const inr = (n) => '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN');

let data;
try {
  data = await getData();
} catch (err) {
  console.error(err?.name === 'MissingDataFile' ? err.message : err);
  process.exit(1);
}

console.log(
  `Source: ${data.origin} · ${data.sales.length} December sales · ` +
    `${data.prior.size} returning clients · ${data.targets.length} associates · read in ${data.tookMs} ms`,
);

for (const view of PERIOD_IDS) {
  const period = resolvePeriod(view);
  const m = computeAll(data, period);
  const t = m.totals;
  console.log(`\n${period.option}  (${period.start} to ${period.end})`);
  console.log(
    `  conversions ${t.conversions}/${t.conversions_target} · revenue ${inr(t.revenue)}/${inr(t.revenue_target)} · ` +
      `new-client sales ${m.new_sales.length} · no Sold By ${t.unassigned_sales} · ` +
      `both targets ${t.associates_both_met} · week bar ${t.week_closers}`,
  );
  for (const r of m.board.slice(0, 3)) {
    console.log(`  ${r.rank}. ${r.associate} (${r.studio}) — ${r.conversions} conv, ${inr(r.revenue)}`);
  }
}
