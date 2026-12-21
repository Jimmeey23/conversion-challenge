import fs from 'node:fs';
import path from 'node:path';
import { config } from '../config.js';

export class MissingDataFile extends Error {
  constructor(file, hint) {
    super(`${file} is missing from ${config.dataDir}. ${hint}`);
    this.name = 'MissingDataFile';
    this.file = file;
  }
}

function rowsOf(parsed, file) {
  if (Array.isArray(parsed)) return parsed;
  for (const key of ['rows', 'data', 'results']) {
    if (Array.isArray(parsed?.[key])) return parsed[key];
  }
  throw new Error(`${file} holds no rows: expected an array, or an object with a "rows" array.`);
}

export function readRows(file, { hint = '' } = {}) {
  const full = path.join(config.dataDir, file);
  if (!fs.existsSync(full)) throw new MissingDataFile(file, hint);
  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(full, 'utf8'));
  } catch (err) {
    throw new Error(`${file} is not valid JSON: ${err.message}`);
  }
  return rowsOf(parsed, file);
}

// Sold By in the sheet is a person's name, so the board matches on the name.
// The email is kept for reference and for anyone wiring this to Momence later.
export function loadTargets() {
  const rows = readRows('targets.json', { hint: 'It holds one row per associate.' });
  return rows.map((r) => ({
    associate: String(r.associate ?? '').trim(),
    key: String(r.associate ?? '').trim().toLowerCase(),
    email: String(r.email ?? '').trim().toLowerCase(),
    studio: String(r.studio ?? '').trim(),
    conversions_target: Number(r.conversions_target) || 0,
    revenue_target: Number(r.revenue_target) || 0,
  }));
}

export function loadStudioTargets() {
  const rows = readRows('studio_targets.json', { hint: 'It holds one row per studio.' });
  return rows.map((r) => ({
    studio: String(r.studio ?? '').trim(),
    conversions_target: Number(r.conversions_target) || 0,
    revenue_target: Number(r.revenue_target) || 0,
  }));
}
