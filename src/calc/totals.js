// All-studio totals for the period, against the sum of the studio targets.
export function totals({ studios, board, sales, period }) {
  const latestSale = sales.reduce(
    (m, r) => (r.day + ' ' + r.time > m ? r.day + ' ' + r.time : m),
    '',
  );
  return {
    conversions: studios.reduce((a, r) => a + r.conversions, 0),
    conversions_target: studios.reduce((a, r) => a + r.conversions_target, 0),
    revenue: studios.reduce((a, r) => a + r.revenue, 0),
    revenue_target: studios.reduce((a, r) => a + r.revenue_target, 0),
    associates_both_met: board.filter((r) => r.both_met === 'Yes').length,
    week_closers: board.filter((r) => r.week_bar === 'Yes').length,
    unassigned_sales: studios.reduce((a, r) => a + r.unassigned_sales, 0),
    board_label: period.boardLabel,
    period_label: period.periodLabel,
    week_label: period.weekLabel,
    latest_sale: latestSale,
  };
}
