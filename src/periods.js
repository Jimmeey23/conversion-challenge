// The four periods the board can be read over. `start`/`end` bound the
// challenge window being scored; `weekStart`/`weekEnd` bound the week that
// Closer of the Week is judged on. Dates are inclusive, in India time.

export const PERIODS = {
  to22: {
    id: 'to22',
    option: 'Week 1 · 15 to 22 Dec',
    start: '2026-12-15',
    end: '2026-12-22',
    weekStart: '2026-12-15',
    weekEnd: '2026-12-22',
    boardLabel: 'Wed 23 Dec',
    periodLabel: '15 to 22 Dec',
    weekLabel: 'Week 1, 15 to 22 Dec',
  },
  to29: {
    id: 'to29',
    option: 'Week 2 · 15 to 29 Dec',
    start: '2026-12-15',
    end: '2026-12-29',
    weekStart: '2026-12-23',
    weekEnd: '2026-12-29',
    boardLabel: 'Wed 30 Dec',
    periodLabel: '15 to 29 Dec',
    weekLabel: 'Week 2 so far, 23 to 29 Dec',
  },
  to31: {
    id: 'to31',
    option: 'Final · 15 to 31 Dec',
    start: '2026-12-15',
    end: '2026-12-31',
    weekStart: '2026-12-23',
    weekEnd: '2026-12-31',
    boardLabel: 'final',
    periodLabel: '15 to 31 Dec',
    weekLabel: 'Week 2, 23 to 31 Dec',
  },
  dry: {
    id: 'dry',
    option: 'Practice run · 1 to 14 Dec',
    start: '2026-12-01',
    end: '2026-12-14',
    weekStart: '2026-12-07',
    weekEnd: '2026-12-14',
    boardLabel: 'dry run',
    periodLabel: '1 to 14 Dec',
    weekLabel: 'dry-run week, 7 to 14 Dec',
  },
};

export const PERIOD_IDS = Object.keys(PERIODS);

export function resolvePeriod(view, fallback = 'to22') {
  return PERIODS[view] || PERIODS[fallback] || PERIODS.to22;
}

// The challenge itself: used for the countdown pill.
export const CHALLENGE = {
  startsAt: '2026-12-15T00:00:00+05:30',
  endsAt: '2027-01-01T00:00:00+05:30',
};

// Closer of the Week bar, and the prize pot.
export const WEEK_BAR = { conversions: 3, revenue: 35000 };
