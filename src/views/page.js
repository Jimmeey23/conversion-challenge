import { CHALLENGE, PERIODS, PERIOD_IDS } from '../periods.js';

const esc = (v) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export const inr = (n) => '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN');
export const pct = (x) => Math.round((Number(x) || 0) * 100) + '%';
const clampPct = (x) => Math.min(100, Math.max(0, Math.round((Number(x) || 0) * 100)));

function daysLeftPill(now = Date.now()) {
  const start = Date.parse(CHALLENGE.startsAt);
  const end = Date.parse(CHALLENGE.endsAt);
  if (now < start) return '⏳ Starts Tue 15 Dec';
  if (now >= end) return '🏁 Challenge closed';
  const d = Math.ceil((end - now) / 86400000);
  return '⏳ ' + d + (d === 1 ? ' day' : ' days') + ' left';
}

function badges(r) {
  const out = [];
  if (r.conversions >= 1) out.push('🔥 On the board');
  if (r.conversions_pct >= 0.5 && r.revenue_pct >= 0.5) out.push('⚡ Halfway');
  if (r.week_bar === 'Yes') out.push('⭐ Closer of the Week bar');
  if (r.both_met === 'Yes') out.push('🏆 Both targets hit');
  return out;
}

function toGo(r) {
  const c = Math.max(0, r.conversions_target - r.conversions);
  const v = Math.max(0, r.revenue_target - r.revenue);
  if (!c && !v) return 'Qualified for Top Closer';
  const parts = [];
  if (c) parts.push(c + ' conversion' + (c === 1 ? '' : 's'));
  if (v) parts.push(inr(v));
  return parts.join(' and ') + ' to go';
}

function meter(label, frac, valueHtml, target) {
  const full = Number(frac) >= 1;
  return `<div class="mt">
          <div class="mt-top"><span>${esc(label)}</span><span>${valueHtml} / ${esc(target)}</span></div>
          <div class="mt-bar"><span class="${full ? 'mt-full' : ''}" style="width:${clampPct(frac)}%"></span></div>
        </div>`;
}

function podium(board) {
  if (!board.some((r) => r.conversions || r.revenue)) {
    return `<p class="gm-empty">🏆 The podium is empty. The first new client you convert puts you on it.</p>`;
  }
  const medals = ['🥇', '🥈', '🥉'];
  // Second place on the left, first in the middle, third on the right.
  const cols = [1, 0, 2]
    .map((i) => {
      const r = board[i];
      if (!r) return `<div class="pod-col pod-${i + 1}"></div>`;
      return `<div class="pod-col pod-${i + 1}">
          <div class="pod-medal">${medals[i]}</div>
          <div class="pod-name">${esc(r.associate)}</div>
          <div class="pod-studio">${esc(r.studio)}</div>
          <div class="pod-step">
            <div class="pod-num">${esc(r.conversions)}</div>
            <div class="pod-unit">${r.conversions === 1 ? 'conversion' : 'conversions'}</div>
            <div class="pod-unit">${esc(inr(r.revenue))}</div>
          </div>
        </div>`;
    })
    .join('');
  return `<div class="pod">${cols}</div>`;
}

function race(studios) {
  const progress = (r) => (Math.min(1, r.conversions_pct) + Math.min(1, r.revenue_pct)) / 2;
  const rows = studios.slice().sort((a, b) => progress(b) - progress(a));
  if (!rows.length) return `<p class="gm-empty">No studio targets are set.</p>`;
  return rows
    .map((r) => {
      const p = progress(r);
      return `<div class="lane">
        <div class="lane-top">
          <span class="lane-name">${r.both_met === 'Yes' ? '🎉 ' : ''}${esc(r.studio)}</span>
          <span class="lane-stats"><b>${esc(r.conversions)}</b> of ${esc(r.conversions_target)} conversions · <b>${esc(inr(r.revenue))}</b> of ${esc(inr(r.revenue_target))}</span>
        </div>
        <div class="lane-road" role="img" aria-label="${esc(r.studio)} is ${esc(pct(p))} of the way to both targets">
          <div class="lane-fill" style="width:${p * 100}%"></div>
          <span class="lane-flag">🏁</span>
          <span class="lane-runner" style="left: clamp(14px, ${p * 100}%, calc(100% - 30px))">🏃</span>
        </div>
      </div>`;
    })
    .join('');
}

function leaderboard(board) {
  if (!board.length) return `<p class="gm-empty">No associates are set up in targets.json.</p>`;
  return board
    .map((r) => {
      const classes =
        'pl' +
        (r.both_met === 'Yes' ? ' pl-met' : '') +
        (r.rank <= 3 && (r.conversions || r.revenue) ? ' pl-top' : '');
      return `<article class="${classes}">
        <div class="pl-rank">${esc(r.rank)}</div>
        <div class="pl-main">
          <div class="pl-head">
            <span class="pl-name">${esc(r.associate)}</span>
            <span class="pl-studio">${esc(r.studio)}</span>
          </div>
          <div class="pl-bars">
            ${meter('Conversions', r.conversions_pct, `<b>${esc(r.conversions)}</b>`, String(r.conversions_target))}
            ${meter('Revenue', r.revenue_pct, `<b>${esc(inr(r.revenue))}</b>`, inr(r.revenue_target))}
          </div>
          <div class="pl-foot">
            ${badges(r).map((b) => `<span class="bd">${esc(b)}</span>`).join('')}
            <span class="pl-togo">${esc(toGo(r))}</span>
          </div>
        </div>
      </article>`;
    })
    .join('');
}

function prizeCards(prizes) {
  return prizes
    .map((p) => {
      const open = p.state === 'open';
      const tracked = p.state === 'tracked';
      const icon = open ? '🔓' : tracked ? '🎯' : '🔒';
      const state = open
        ? 'Someone has cleared the bar'
        : tracked
          ? 'Tracked by the coaching team'
          : 'Not cleared yet';
      return `<article class="pz${open ? ' pz-open' : ''}">
        <div class="pz-icon" aria-hidden="true">${icon}</div>
        <div class="pz-amt">${esc(inr(p.amount))}</div>
        <div class="pz-name">${esc(p.name)}</div>
        <p class="pz-how">${esc(p.how)}</p>
        <div class="pz-state">${esc(state)}</div>
      </article>`;
    })
    .join('');
}

function sourcesSection(sources) {
  const items = sources
    .map(
      (s) => `<div class="src-item">
        <div class="src-title">${esc(s.title)}</div>
        <p class="src-desc">${esc(s.description)}</p>
        <p class="src-desc">${esc(s.freshness)}${s.link ? ` · <a href="${esc(s.link)}" rel="noreferrer noopener" target="_blank">open the source</a>` : ''}</p>
      </div>`,
    )
    .join('');
  return `<div class="src">${items}</div>`;
}

export function renderPage(model) {
  const { period, board, studios, totals, prizes, meta, sources } = model;
  const teamPct = totals.conversions_target
    ? (totals.conversions / totals.conversions_target) * 100
    : 0;

  const options = PERIOD_IDS.map(
    (id) =>
      `<option value="${id}"${id === period.id ? ' selected' : ''}>${esc(PERIODS[id].option)}</option>`,
  ).join('');

  const warnings = [];
  if (totals.unassigned_sales > 0) {
    warnings.push(`<section class="gm-card gm-alert" id="sold-by">
      <span class="gm-alert-icon" aria-hidden="true">⚠️</span>
      <p><b>${esc(totals.unassigned_sales)}</b> new-client sales have no challenge name in Sold By. Fill in Sold By on every sale in Momence, or the sale won't count for you.</p>
    </section>`);
  }
  if (meta.origin === 'snapshot') {
    const taken = meta.takenAt
      ? new Date(meta.takenAt).toISOString().replace('T', ' ').slice(0, 16) + ' UTC'
      : 'an earlier run';
    warnings.push(`<section class="gm-card gm-alert" id="snapshot">
      <span class="gm-alert-icon" aria-hidden="true">📋</span>
      <p>Showing the copy of the sheet taken ${esc(taken)}${meta.sheetError ? ', because the live read failed' : ''}. It stops being live until the two Challenge tabs are published as CSV and their links are set on the deployment.</p>
    </section>`);
  }

  return `<!DOCTYPE html>
<html lang="en" data-reload="${esc(model.reloadMinutes ?? 10)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>December Conversion Challenge · Physique 57</title>
<meta name="description" content="Leaderboard for the Physique 57 December Conversion Challenge.">
<link rel="stylesheet" href="/styles.css">
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'><text y='14' font-size='14'>🏆</text></svg>">
</head>
<body>
<div class="wrap">
<div class="gm">
  <header class="gm-card gm-hero" id="top">
    <p class="gm-kicker">Physique 57 · Kemps Corner · Bandra · Bengaluru</p>
    <h1 class="gm-title">December Conversion Challenge</h1>
    <p class="gm-tag">Close it or lose it. Convert new clients, climb the board, unlock the prizes.</p>
    <div class="gm-row">
      <span class="gm-pill gm-pill-hot" id="days-left">${esc(daysLeftPill())}</span>
      <form class="gm-pick" method="get" action="/">
        <select id="lb-view" name="view" aria-label="Leaderboard period">${options}</select>
        <noscript><button type="submit">Show</button></noscript>
      </form>
    </div>
    <div class="gm-team" id="team-goal">
      <div class="gm-team-top">
        <span>Team goal: conversions</span>
        <span><b>${esc(totals.conversions)}</b> of ${esc(totals.conversions_target)}</span>
      </div>
      <div class="gm-xp"><span style="width:${Math.min(100, teamPct)}%"></span></div>
    </div>
  </header>

  <section class="gm-card" id="podium">
    <h2 class="gm-h">Top closers</h2>
    ${podium(board)}
  </section>

  <section class="gm-card" id="studio-race">
    <h2 class="gm-h">Studio race</h2>
    <p class="gm-sub">First to 100% of both targets wins a ₹15,000 team outing.</p>
    <div class="track">${race(studios)}</div>
  </section>

  <section class="gm-card" id="leaderboard">
    <h2 class="gm-h">Leaderboard</h2>
    <p class="gm-sub">Hit both targets to qualify for a prize. Period: ${esc(totals.period_label)}.</p>
    <div class="board">${leaderboard(board)}</div>
  </section>

  ${warnings.join('\n  ')}

  <section class="gm-card" id="prizes">
    <h2 class="gm-h">Prizes to unlock</h2>
    <div class="prz">${prizeCards(prizes)}</div>
    <p class="gm-sub" style="margin-top: var(--gap-md)">One winner per prize. Ties go to higher new-client revenue. Winners on 5 January, paid with January payroll.</p>
  </section>

  <details class="gm-card" id="rules">
    <summary>Rules</summary>
    <ul>
      <li>Only sales from 15 to 31 December count, and only with your name in Sold By on Momence.</li>
      <li>A new client is anyone whose first-ever purchase at Physique 57 was on or after 1 October 2026.</li>
      <li>A conversion is a new client buying a class pack or membership. Each client counts once.</li>
      <li>Revenue is everything new clients pay after discounts, single classes included. Retail, gift cards and money credits don't count.</li>
      <li>Use only the approved December offers. Returns, refunds, cancellations or transfers up to 10 January 2027 come off your totals.</li>
      <li>Duplicate profiles, split purchases or holding back sales lead to disqualification.</li>
      <li>The board reads the Sales sheet twice a day, and the sheet fills from Momence. Questions go to Saachi or Mitali.</li>
    </ul>
  </details>

  <details class="gm-card" id="sources">
    <summary>Where these numbers come from</summary>
    ${sourcesSection(sources)}
  </details>

  <p class="foot">
    ${esc(totals.latest_sale ? 'Latest sale counted: ' + totals.latest_sale + ' IST.' : 'No sales in the data yet.')}
    ${esc(meta.origin === 'sheet' ? 'Read from the sheet' : 'Board built')} ${esc(new Date(meta.fetchedAt).toISOString().replace('T', ' ').slice(0, 16))} UTC.
    <a href="/?view=${esc(period.id)}&amp;refresh=1">Refresh now</a> ·
    <a href="/api/board?view=${esc(period.id)}">JSON</a>
  </p>
</div>
</div>
<script src="/app.js" defer></script>
</body>
</html>`;
}
