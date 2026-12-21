import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { config } from '../config.js';
import { normaliseSale } from './classify.js';

// --- CSV ------------------------------------------------------------------

// Google's published CSV quotes any cell holding a comma, so a split(',')
// would cut "1,942.50" in half. This reader handles quotes and newlines.
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else quoted = false;
      } else field += c;
      continue;
    }
    if (c === '"') {
      quoted = true;
      continue;
    }
    if (c === ',') {
      row.push(field);
      field = '';
      continue;
    }
    if (c === '\r') continue;
    if (c === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      continue;
    }
    field += c;
  }
  if (field.length || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((v) => v !== ''));
}

export function csvToObjects(text) {
  const rows = parseCsv(text);
  if (!rows.length) return [];
  const header = rows[0].map((h) => String(h).trim());
  return rows.slice(1).map((r) => {
    const o = {};
    header.forEach((h, i) => {
      o[h] = r[i] ?? '';
    });
    return o;
  });
}

async function fetchCsv(url, label) {
  const res = await fetch(url, {
    redirect: 'follow',
    headers: { 'user-agent': 'december-challenge-board' },
    signal: AbortSignal.timeout(config.fetchTimeoutMs),
  });
  if (!res.ok) throw new Error(`${label}: the sheet answered ${res.status} ${res.statusText}`);
  const text = await res.text();
  // A sheet that is not published answers with an HTML sign-in page, not CSV.
  if (/^\s*</.test(text)) {
    throw new Error(
      `${label}: that URL returned a web page, not CSV. Publish the tab (File -> Share -> ` +
        `Publish to web -> pick the tab -> Comma-separated values) and use the published link.`,
    );
  }
  return text;
}

// --- The two feeds --------------------------------------------------------

// Challenge Sales: every succeeded sale from 1 Dec 2026 on.
// Challenge Prior: each December member, with how many sales they had
// before 1 Oct 2026. prior_sales = 0 means a new client.
export async function loadFromSheet() {
  const [salesCsv, priorCsv] = await Promise.all([
    fetchCsv(config.sheet.salesCsvUrl, 'Challenge Sales'),
    fetchCsv(config.sheet.priorCsvUrl, 'Challenge Prior'),
  ]);
  const sales = csvToObjects(salesCsv).map(normaliseSale);
  const prior = csvToObjects(priorCsv)
    .filter((r) => Number(String(r.prior_sales).replace(/[^0-9.-]/g, '')) > 0)
    .map((r) => String(r.member_id).trim())
    .filter(Boolean);
  if (!sales.length) throw new Error('The Challenge Sales feed came back empty.');
  return { sales, prior: new Set(prior), origin: 'sheet' };
}

// --- Client names ---------------------------------------------------------

// Member Id -> { name, status } from the new-client tracker. Only these three
// columns are kept; contact details in that sheet are never read into the app.
export async function loadClients() {
  if (!config.clientsCsvUrl) return new Map();
  const rows = csvToObjects(await fetchCsv(config.clientsCsvUrl, 'Client tracker'));
  const out = new Map();
  for (const r of rows) {
    const id = String(r['Member Id'] ?? '').trim();
    if (!id) continue;
    const name = [r['First Name'], r['Last Name']].map((v) => String(v ?? '').trim()).filter(Boolean).join(' ');
    out.set(id, {
      name,
      status: String(r['Conversion Status'] ?? '').trim(),
      // What paid for the first visit; buying it is not a conversion.
      firstVisitPass: String(r['Membership Used'] ?? '').trim().toLowerCase(),
      // First purchase after the trial, per the tracker ('' if none yet).
      firstPurchase: String(r['First Purchase Date'] ?? '').trim().slice(0, 16),
      isNew: /^new\b/i.test(String(r['Is New'] ?? '').trim()),
      // 'YYYY-MM-DD HH:MM', compared as text against the sale's day + time.
      firstVisit: String(r['First Visit Date'] ?? '').trim().slice(0, 16),
    });
  }
  return out;
}

// --- The snapshot committed with the app ----------------------------------

export function loadFromSnapshot() {
  const plain = path.join(config.dataDir, 'snapshot.json');
  const gz = plain + '.gz';
  let text;
  if (fs.existsSync(plain)) text = fs.readFileSync(plain, 'utf8');
  else if (fs.existsSync(gz)) text = zlib.gunzipSync(fs.readFileSync(gz)).toString('utf8');
  else {
    throw new Error(
      'No snapshot at data/snapshot.json(.gz) and no published sheet URLs set ' +
        '(SHEET_SALES_CSV_URL, SHEET_PRIOR_CSV_URL).',
    );
  }
  const snap = JSON.parse(text);
  return {
    sales: (snap.sales || []).map(normaliseSale),
    prior: new Set((snap.prior || []).map(String)),
    origin: 'snapshot',
    takenAt: snap.fetchedAt || null,
  };
}

export async function loadSales() {
  if (config.sheet.salesCsvUrl && config.sheet.priorCsvUrl) {
    try {
      return await loadFromSheet();
    } catch (err) {
      if (!config.sheet.fallbackToSnapshot) throw err;
      console.error('[sheet] falling back to the snapshot:', err.message);
      return { ...loadFromSnapshot(), sheetError: err.message };
    }
  }
  return loadFromSnapshot();
}
