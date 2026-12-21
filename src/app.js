import path from 'node:path';
import express from 'express';
import { config, ROOT } from './config.js';
import { resolvePeriod, PERIOD_IDS } from './periods.js';
import { getData } from './sources/index.js';
import { describeSources } from './sources/describe.js';
import { computeAll } from './calc/index.js';
import { renderPage } from './views/page.js';

const app = express();
app.disable('x-powered-by');
app.use(express.static(path.join(ROOT, 'public'), { maxAge: '1h' }));

async function model(view, { force = false } = {}) {
  const period = resolvePeriod(view, config.defaultView);
  const data = await getData({ force });
  return {
    ...computeAll(data, period),
    sources: describeSources(data),
    reloadMinutes: Math.max(1, Math.round(config.cacheTtlMs / 60000)),
  };
}

function fail(res, err, asJson) {
  console.error('[board]', err);
  const detail = err?.name === 'MissingDataFile' ? err.message : 'Could not build the board.';
  if (asJson) return res.status(500).json({ error: detail });
  res
    .status(500)
    .type('html')
    .send(
      `<!DOCTYPE html><meta charset="utf-8"><title>Challenge board</title>` +
        `<style>body{font:16px/1.6 system-ui;margin:3rem auto;max-width:40rem;padding:0 1rem}code{background:#eee;padding:1px 4px}</style>` +
        `<h1>The board could not be built</h1><p>${detail.replace(/[<>&]/g, '')}</p>` +
        `<p>Check the server log for the full error.</p>`,
    );
}

app.get('/', async (req, res) => {
  try {
    const force = req.query.refresh === '1';
    const m = await model(req.query.view, { force });
    const seconds = Math.max(60, Math.round(config.cacheTtlMs / 1000));
    res.set(
      'Cache-Control',
      force ? 'no-store' : `public, max-age=0, s-maxage=${seconds}, stale-while-revalidate=86400`,
    );
    res.type('html').send(renderPage(m));
  } catch (err) {
    fail(res, err, false);
  }
});

app.get('/api/board', async (req, res) => {
  try {
    const m = await model(req.query.view);
    res.json({
      period: m.period,
      totals: m.totals,
      board: m.board,
      studios: m.studios,
      prizes: m.prizes,
      meta: m.meta,
    });
  } catch (err) {
    fail(res, err, true);
  }
});

// The sales behind a number, for anyone checking the board.
app.get('/api/new-sales', async (req, res) => {
  try {
    const m = await model(req.query.view);
    res.json({ period: m.period, rows: m.new_sales });
  } catch (err) {
    fail(res, err, true);
  }
});

// New-client sales with no challenge name in Sold By.
app.get('/api/unassigned', async (req, res) => {
  try {
    const m = await model(req.query.view);
    res.json({ period: m.period, rows: m.unassigned });
  } catch (err) {
    fail(res, err, true);
  }
});

app.get('/api/sources', async (req, res) => {
  try {
    res.json({ sources: describeSources(await getData()) });
  } catch (err) {
    fail(res, err, true);
  }
});

// Drops the cache and reads the sales again.
app.post('/api/refresh', async (req, res) => {
  try {
    const data = await getData({ force: true });
    res.json({ ok: true, fetchedAt: data.fetchedAt, rows: data.sales.length, tookMs: data.tookMs });
  } catch (err) {
    fail(res, err, true);
  }
});

app.get('/healthz', (req, res) => res.json({ ok: true, views: PERIOD_IDS }));

export default app;
