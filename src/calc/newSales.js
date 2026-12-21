// December sales by clients whose first-ever purchase was on or after
// 1 October 2026, inside the chosen period. Marks each client's first class
// purchase as the conversion. Any purchase counts except intro offers
// (incl. Newcomers Special); retail, gift cards and credits are already Excluded.
//
// `prior` is the set of member ids with at least one sale before 1 Oct 2026,
// worked out in the sheet itself (Challenge Prior tab), over the full history
// back to July 2023. A member counts as known under either their own id or the
// id that paid for them, which is how family and shared profiles are caught.

const NEW_SINCE = '2026-10-01';
// Members new since October count, but only sales from the challenge start convert.
const CHALLENGE_START = '2026-12-15';
const NON_CONVERTING_KINDS = new Set(['Intro offer', 'Newcomers Special', 'Excluded']);

export function newSales({ sales, prior, period, clients = new Map() }) {
  // New members come from the client tracker: marked "New - ..." there, with a
  // first visit on or after NEW_SINCE. The Sales sheet holds every member's
  // transactions, so it can't say who is new. Only if the tracker can't be
  // read does the old prior-sales check stand in.
  const isNew = clients.size
    ? (r) => {
        const c = clients.get(r.member_id);
        return !!c && c.isNew && c.firstVisit >= NEW_SINCE;
      }
    : (r) => !prior.has(r.member_id) && !(r.paying_member_id && prior.has(r.paying_member_id));

  // A member whose first real purchase came before the challenge started is
  // already converted: their December sales are repeat purchases and don't
  // count at all, not for conversions and not for revenue. Checked against the tracker's
  // First Purchase Date and against every earlier sale in the feed.
  const convertedBefore = new Set();
  for (const [id, c] of clients) {
    if (c.firstPurchase && c.firstPurchase < CHALLENGE_START) convertedBefore.add(id);
  }
  for (const r of sales) {
    const c = clients.get(r.member_id);
    if (!c || r.day >= CHALLENGE_START || NON_CONVERTING_KINDS.has(r.kind) || !(r.revenue > 0)) continue;
    const stamp = `${r.day} ${r.time}`;
    const trial = !!c.firstVisitPass && r.item.toLowerCase() === c.firstVisitPass && r.day <= c.firstVisit.slice(0, 10);
    if (c.firstVisit && stamp >= c.firstVisit && !trial) convertedBefore.add(r.member_id);
  }

  const rows = sales.filter(
    (r) => r.day >= period.start && r.day <= period.end && r.kind !== 'Excluded' && r.revenue > 0 && isNew(r) && !convertedBefore.has(r.member_id),
  );

  // Ordered so "first pack or membership" is decided the same way every run.
  rows.sort((a, b) => (a.day + a.time + a.sale_id).localeCompare(b.day + b.time + b.sale_id));

  const seen = new Set();
  return rows.map((r) => {
    const pack = !NON_CONVERTING_KINDS.has(r.kind);
    // Only a sale on or after the member's first visit (per the client
    // tracker) converts. No visit on record means no conversion yet.
    const visit = clients.get(r.member_id)?.firstVisit || '';
    const afterVisit = !!visit && `${r.day} ${r.time}` >= visit;
    // The pass used for the first visit (bought on or before that day) is the
    // trial, not a conversion; only a purchase after it can convert.
    const c = clients.get(r.member_id);
    const trialPass =
      !!c?.firstVisitPass && r.item.toLowerCase() === c.firstVisitPass && r.day <= visit.slice(0, 10);
    const conversion = pack && afterVisit && !trialPass && r.day >= CHALLENGE_START && !seen.has(r.member_id);
    if (conversion) seen.add(r.member_id);
    return {
      sale_id: r.sale_id,
      member_id: r.member_id,
      name: clients.get(r.member_id)?.name || clients.get(r.paying_member_id)?.name || r.member_name || '',
      sheet_status: clients.get(r.member_id)?.status || '',
      first_visit: clients.get(r.member_id)?.firstVisit || '',
      day: r.day,
      time: r.time,
      item: r.item,
      kind: r.kind,
      studio: r.studio,
      sold_by: r.sold_by,
      revenue: r.revenue,
      conversion: conversion ? 1 : 0,
      trial: trialPass ? 1 : 0,
      in_week: r.day >= period.weekStart && r.day <= period.weekEnd ? 1 : 0,
    };
  }).filter((r) => !r.trial); // the first-visit pass counts for nothing
}
