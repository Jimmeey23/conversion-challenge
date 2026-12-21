import { newSales as calcNewSales } from './newSales.js';
import { board as calcBoard } from './board.js';
import { studios as calcStudios, unassigned as calcUnassigned } from './studios.js';
import { totals as calcTotals } from './totals.js';
import { WEEK_BAR } from '../periods.js';

export function prizes({ totals, studios }) {
  return [
    {
      amount: 1500,
      name: 'Closer of the Week',
      how: `${WEEK_BAR.conversions} conversions and ₹${WEEK_BAR.revenue.toLocaleString('en-IN')} in one week. Week 1 and Week 2.`,
      state: totals.week_closers > 0 ? 'open' : 'closed',
    },
    {
      amount: 10000,
      name: 'Top Closer',
      how: '100% of both personal targets. Most conversions wins.',
      state: totals.associates_both_met > 0 ? 'open' : 'closed',
    },
    {
      amount: 15000,
      name: 'Top Studio',
      how: '100% of both studio targets. Team outing, coaches included.',
      state: studios.some((r) => r.both_met === 'Yes') ? 'open' : 'closed',
    },
    {
      amount: 3000,
      name: 'Top Coach',
      how: '8 trial clients taught, 35% buying within 14 days.',
      state: 'tracked', // judged by the coaching team, not from Momence
    },
  ];
}

// Runs the whole chain for one period. Pure: same data in, same board out.
export function computeAll(data, period) {
  const nsRows = calcNewSales({ sales: data.sales, prior: data.prior, period, clients: data.clients });
  const boardRows = calcBoard({ newSales: nsRows, targets: data.targets });
  const studioRows = calcStudios({
    newSales: nsRows,
    studioTargets: data.studioTargets,
    targets: data.targets,
  });
  const unassignedRows = calcUnassigned({ newSales: nsRows, targets: data.targets });
  const totalsRow = calcTotals({
    studios: studioRows,
    board: boardRows,
    sales: data.sales,
    period,
  });
  return {
    period,
    new_sales: nsRows,
    board: boardRows,
    studios: studioRows,
    unassigned: unassignedRows,
    totals: totalsRow,
    prizes: prizes({ totals: totalsRow, studios: studioRows }),
    meta: {
      origin: data.origin,
      fetchedAt: data.fetchedAt,
      takenAt: data.takenAt,
      sheetError: data.sheetError,
      salesRows: data.sales.length,
      returningClients: data.prior.size,
    },
  };
}
