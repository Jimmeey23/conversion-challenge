// Writes data/snapshot.json: the committed copy of the two feed tabs, used
// when the published-CSV URLs are not set or the sheet cannot be reached.
//
//   SHEET_SALES_CSV_URL=... SHEET_PRIOR_CSV_URL=... node scripts/build-snapshot.mjs
//
// It takes the same two CSVs the live board reads, so the snapshot and the
// live read can never drift apart in shape. The file holds no customer names
// or email addresses — the feed tabs do not carry them.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { csvToObjects } from '../src/sources/sheet.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const salesUrl = process.env.SHEET_SALES_CSV_URL;
const priorUrl = process.env.SHEET_PRIOR_CSV_URL;
if (!salesUrl || !priorUrl) {
  console.error('Set SHEET_SALES_CSV_URL and SHEET_PRIOR_CSV_URL first.');
  process.exit(1);
}

const get = async (url, label) => {
  const res = await fetch(url, { redirect: 'follow' });
  if (!res.ok) throw new Error(`${label}: ${res.status} ${res.statusText}`);
  const text = await res.text();
  if (/^\s*</.test(text)) throw new Error(`${label}: that URL returned a web page, not CSV.`);
  return text;
};

const KEEP = [
  'member_id',
  'paying_member_id',
  'sale_id',
  'paid_at',
  'value',
  'sold_by',
  'location',
  'purchase_type',
  'membership_type',
  'item',
];

const sales = csvToObjects(await get(salesUrl, 'Challenge Sales')).map((r) =>
  Object.fromEntries(KEEP.map((k) => [k, r[k] ?? ''])),
);
const prior = csvToObjects(await get(priorUrl, 'Challenge Prior'))
  .filter((r) => Number(String(r.prior_sales).replace(/[^0-9.-]/g, '')) > 0)
  .map((r) => String(r.member_id).trim())
  .filter(Boolean);

const out = { fetchedAt: new Date().toISOString(), source: 'Sales - Raw', sales, prior };
fs.writeFileSync(path.join(root, 'data', 'snapshot.json'), JSON.stringify(out) + '\n');
console.log(`Wrote ${sales.length} sales and ${prior.length} returning members to data/snapshot.json`);
