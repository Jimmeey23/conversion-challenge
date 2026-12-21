import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(here, '..');

const bool = (v, fallback = false) => {
  if (v === undefined || v === '') return fallback;
  return ['1', 'true', 'yes', 'on'].includes(String(v).toLowerCase());
};

const num = (v, fallback) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

export const config = {
  port: num(process.env.PORT, 3000),

  sheet: {
    // Published CSV of the "Challenge Sales" and "Challenge Prior" tabs of the
    // Sales - Raw spreadsheet. File -> Share -> Publish to web -> pick the tab
    // -> Comma-separated values. With both set, the board reads them live.
    salesCsvUrl: (process.env.SHEET_SALES_CSV_URL || '').trim(),
    priorCsvUrl: (process.env.SHEET_PRIOR_CSV_URL || '').trim(),
    // If a published read fails, serve the committed snapshot rather than an
    // error page. The page says which one it is showing either way.
    fallbackToSnapshot: bool(process.env.SHEET_FALLBACK_TO_SNAPSHOT, true),
    link:
      process.env.SHEET_LINK ||
      'https://docs.google.com/spreadsheets/d/1HbGnJk-peffUp7XoXSlsL55924E9yUt8cP_h93cdTT0/edit',
  },

  // New-client tracker (Member Id, names, Conversion Status). Used only for
  // client names in the drill-down and as a cross-check on conversion status.
  clientsCsvUrl: (
    process.env.CLIENTS_CSV_URL ||
    'https://docs.google.com/spreadsheets/d/149ILDqovzZA6FRUJKOwzutWdVqmqWBtWPfzG3A0zxTI/export?format=csv&gid=1398234978'
  ).trim(),

  fetchTimeoutMs: num(process.env.FETCH_TIMEOUT_MS, 20000),

  // How long a read of the sheet is reused. The sheet itself fills from the
  // studio's own Momence sync, so there is nothing to gain from going faster.
  refreshMinutes: num(process.env.REFRESH_MINUTES, 720),

  dataDir: process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(ROOT, 'data'),

  defaultView: process.env.DEFAULT_VIEW || 'to31',
};

config.cacheTtlMs = config.refreshMinutes * 60 * 1000;
