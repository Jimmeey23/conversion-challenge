# December Conversion Challenge — leaderboard

The Physique 57 December Conversion Challenge board, as a standalone Node app
deployed on Vercel. It reads the **Sales - Raw** Google Sheet, scores the
challenge rules, and renders one page.

## Where the numbers come from

Two tabs were added to the Sales - Raw spreadsheet. Both are formulas over the
`Sales` tab, so they refill themselves whenever the Momence sync appends rows —
there is nothing to run and nothing to keep in step.

**`Challenge Sales`** — every succeeded sale from 1 Dec 2026 on:

```
=QUERY(Sales!A:AW,"select A, D, E, F, G, N, P, T, AQ, AW
  where J = 'succeeded' and F >= datetime '2026-12-01 00:00:00' order by F
  label A 'member_id', D 'paying_member_id', E 'sale_id', F 'paid_at', G 'value',
        N 'sold_by', P 'location', T 'purchase_type', AQ 'membership_type', AW 'item'",1)
```

**`Challenge Prior`** — for each December client, how many sales they had before
1 Oct 2026, over the whole history back to July 2023. `prior_sales = 0` is a new
client:

```
A2: =UNIQUE(QUERY(Sales!A:AW,"select A where J = 'succeeded' and F >= datetime '2026-12-01 00:00:00'",0))
B2: =ARRAYFORMULA(IF(A2:A="","",
      COUNTIFS(Sales!$A:$A,A2:A,Sales!$F:$F,"<"&DATE(2026,10,1))
    + COUNTIFS(Sales!$D:$D,A2:A,Sales!$F:$F,"<"&DATE(2026,10,1))))
```

These two tabs carry member IDs, amounts, item names, studios and staff names —
**no customer names, no email addresses, no payment tokens**. That is deliberate:
they are the tabs that get published to the web, and the raw `Sales` tab never is.

The app fetches both as CSV, classifies each sale, and scores it. If the
published links are not set, or a read fails, it falls back to
`data/snapshot.json` — a copy of the same two feeds committed with the app — and
says so on the page.

## Turning on live reads

1. In Sales - Raw: **File → Share → Publish to web**, pick `Challenge Sales`,
   format **Comma-separated values (.csv)**, Publish. Repeat for `Challenge Prior`.
2. On Vercel: **Settings → Environment Variables**, add `SHEET_SALES_CSV_URL`
   and `SHEET_PRIOR_CSV_URL` with those two links, then redeploy.

The published links are public to anyone holding them. Unpublish at any time
from the same dialog; the board falls back to the snapshot.

## Scoring

1. **New client** — nobody with a sale before 1 Oct 2026, under their own member
   id or the id that paid for them.
2. **Kind** — each sale is classified from `Purchase Type`, `Sec. Membership Type`
   and `Payment Item`, the same way the challenge was launched: retail, money
   credits and gift cards are excluded; class bookings, intro offers, Newcomers
   2-for-1, single classes, class packs, memberships and private sessions are
   the rest. See `src/sources/classify.js`.
3. **Conversion** — a new client's **first** class pack or membership. One per
   client, whatever they buy afterwards.
4. **Revenue** — everything a new client pays in the period, single classes
   included.
5. **Credit** — `Sold By` is matched to the associate's name in
   `data/targets.json`. Blank Sold By still counts for the studio and the team
   goal, never for an associate: that is what the warning banner counts.

`?view=` picks the period — `to22` (Week 1), `to29` (Week 2), `to31` (Final),
`dry` (the 1–14 Dec practice run). They live in `src/periods.js`.

## Running it locally

```bash
npm install
cp .env.example .env     # optional: add the two published CSV links
npm start                # http://localhost:3000
npm run check            # every period's totals in the terminal, no server
npm run snapshot         # refresh data/snapshot.json from the published CSVs
```

## Routes

| Route | What it gives |
| --- | --- |
| `GET /?view=to31` | the board |
| `GET /?refresh=1` | re-reads the sheet now, bypassing the cache |
| `GET /api/board?view=…` | totals, standings, studios, prizes |
| `GET /api/new-sales?view=…` | every new-client sale behind those numbers |
| `GET /api/unassigned?view=…` | new-client sales with no name in Sold By |
| `GET /api/sources` | where each input came from and how fresh it is |
| `POST /api/refresh` | drop the cache |
| `GET /healthz` | liveness |

## Layout

```
api/index.js         Vercel entry point — the Express app as a function
src/
  app.js             routes and cache headers
  server.js          local listener
  config.js          env
  periods.js         the four periods and their labels
  sources/
    sheet.js         fetches and parses the two published CSVs
    classify.js      sale -> kind, studio, money, Sold By
    files.js         targets.json, studio_targets.json
    index.js         one cached read shared by every visitor
    describe.js      what the Sources panel says
  calc/              newSales -> board / studios / unassigned -> totals
  views/page.js      the HTML
public/              styles.css, app.js
data/                targets, studio targets, snapshot
```

## Changing a target

Edit `data/targets.json` or `data/studio_targets.json` and push. Vercel
redeploys and the board picks it up.

## Caching

One read of the sheet is shared by every visitor and reused for
`REFRESH_MINUTES` (720 — twice a day), with the same value sent as
`s-maxage` so Vercel's CDN serves the page without waking the function.
"Refresh now" at the foot of the page forces a fresh read.
