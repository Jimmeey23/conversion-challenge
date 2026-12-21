// Turns a row of the Sales - Raw feed into the fields the board scores on.
//
// The classification is the one the challenge was launched with, ported from
// the SQL that read Momence through Supabase. Column names here are the feed's
// (Challenge Sales tab), which map onto Momence's like this:
//   purchase_type   <- Purchase Type      (payment_category)
//   membership_type <- Sec. Membership Type (membership_type)
//   item            <- Payment Item       (payment_item)
//   location        <- Calculated Location
//   sold_by         <- Sold By            (a person's name here, not an email)

export function classifyKind({ purchase_type, membership_type, item }) {
  const t = String(purchase_type || '').trim().toLowerCase();
  const m = String(membership_type || '').trim().toLowerCase();
  const i = String(item || '').trim().toLowerCase();
  const has = (s) => i.includes(s);

  // Retail, money credits and gift cards never count.
  if (t === 'product' || t === 'money-credit' || m === 'package-money' || has('gift')) return 'Excluded';
  // A class booking, however it was paid for.
  if (t === 'event' || t === 'session') return 'Single class';
  if (has('private')) return 'Private';
  if (has('intro')) return 'Intro offer';
  if (has('2 for 1') || has('newcomers 2 week')) return 'Newcomers Special';
  if (has('single class package') || i.endsWith('single class') || has('credit')) return 'Single class';
  if (has('unlimited') || has('membership') || has('u/l')) return 'Membership';
  if (has('class pack') || has('package')) return 'Class pack';
  return 'Other';
}

export function studioOf(location) {
  const l = String(location || '').toLowerCase();
  if (l.includes('kemps') || l.includes('kwality')) return 'Kemps Corner';
  if (l.includes('bandra') || l.includes('supreme')) return 'Bandra';
  if (l.includes('kenkere') || l.includes('pop')) return 'Bengaluru';
  return 'Unknown';
}

// "1,942.50" -> 1942.5 ; "-" -> 0
export function money(value) {
  const n = Number(String(value ?? '').replace(/[^0-9.-]/g, ''));
  return Number.isFinite(n) ? n : 0;
}

// "2026-12-01 07:17:14" -> { day: "2026-12-01", time: "07:17" }
export function splitStamp(stamp) {
  const s = String(stamp || '').trim();
  const m = s.match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})/);
  if (m) return { day: m[1], time: m[2] };
  const d = s.match(/^(\d{4}-\d{2}-\d{2})/);
  return { day: d ? d[1] : '', time: '' };
}

// Sold By is blank in the sheet as "-" or an empty cell.
export function soldBy(name) {
  const s = String(name || '').trim();
  return s === '-' || s === '' ? '' : s;
}

export function normaliseSale(row) {
  const { day, time } = splitStamp(row.paid_at);
  return {
    sale_id: String(row.sale_id ?? '').trim(),
    member_id: String(row.member_id ?? '').trim(),
    paying_member_id: String(row.paying_member_id ?? '').trim(),
    member_name: String(row.member_name ?? row.customer_name ?? '').trim(),
    day,
    time,
    item: String(row.item ?? '').trim(),
    kind: classifyKind(row),
    studio: studioOf(row.location),
    location: String(row.location ?? '').trim(),
    sold_by: soldBy(row.sold_by),
    revenue: money(row.value),
  };
}
