import { config } from '../config.js';
import { loadSales } from './sheet.js';
import { loadStudioTargets, loadTargets } from './files.js';

let cache = null;
let inFlight = null;

async function load() {
  const started = Date.now();
  const feed = await loadSales();
  return {
    sales: feed.sales,
    prior: feed.prior,
    origin: feed.origin,
    takenAt: feed.takenAt || null,
    sheetError: feed.sheetError || null,
    targets: loadTargets(),
    studioTargets: loadStudioTargets(),
    fetchedAt: new Date().toISOString(),
    tookMs: Date.now() - started,
  };
}

// One read of the sheet serves every visitor until it goes stale.
export async function getData({ force = false } = {}) {
  const fresh = cache && Date.now() - Date.parse(cache.fetchedAt) < config.cacheTtlMs;
  if (fresh && !force) return cache;
  if (inFlight) return inFlight;
  inFlight = load()
    .then((data) => {
      cache = data;
      return data;
    })
    .catch((err) => {
      if (cache) {
        // Keep showing the last good board rather than an error page.
        console.error('[data] refresh failed, keeping the last read:', err.message);
        return cache;
      }
      throw err;
    })
    .finally(() => {
      inFlight = null;
    });
  return inFlight;
}

export function peekCache() {
  return cache;
}
