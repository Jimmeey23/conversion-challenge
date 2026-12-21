// Every new-client sale at each studio against the studio targets.
export function studios({ newSales, studioTargets, targets }) {
  const names = new Set(targets.map((t) => t.key));
  return studioTargets.map((s) => {
    const mine = newSales.filter((r) => r.studio === s.studio);
    const conv = mine.reduce((a, r) => a + r.conversion, 0);
    const rev = Math.round(mine.reduce((a, r) => a + r.revenue, 0));
    const ct = Number(s.conversions_target);
    const rt = Number(s.revenue_target);
    return {
      studio: s.studio,
      conversions: conv,
      conversions_target: ct,
      revenue: rev,
      revenue_target: rt,
      conversions_pct: ct ? conv / ct : 0,
      revenue_pct: rt ? rev / rt : 0,
      both_met: conv >= ct && rev >= rt ? 'Yes' : 'No',
      unassigned_sales: mine.filter((r) => !names.has(r.sold_by.toLowerCase())).length,
    };
  });
}

// New-client sales in the period whose Sold By is blank or names someone
// outside the challenge. These count for a studio but for no associate.
export function unassigned({ newSales, targets }) {
  const names = new Set(targets.map((t) => t.key));
  return newSales
    .filter((r) => !names.has(r.sold_by.toLowerCase()))
    .map((r) => ({
      sale_id: r.sale_id,
      day: r.day,
      studio: r.studio,
      item: r.item,
      sold_by: r.sold_by || 'Blank',
      revenue: Math.round(r.revenue),
      conversion: r.conversion ? 'Yes' : 'No',
    }));
}
