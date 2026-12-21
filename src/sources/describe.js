import { config } from '../config.js';

const when = (iso) =>
  iso ? new Date(iso).toISOString().replace('T', ' ').slice(0, 16) + ' UTC' : 'unknown';

const live = (data) => data.origin === 'sheet';

export function describeSources(data) {
  const latest = data.sales.reduce((m, r) => (r.day + ' ' + r.time > m ? r.day + ' ' + r.time : m), '');
  return [
    {
      id: 'sales',
      title: 'December sales',
      description:
        'Every succeeded Momence sale from 1 Dec 2026 on, with its type, studio and Sold By — ' +
        'the Challenge Sales tab of the Sales - Raw sheet, which your Momence sync fills.',
      freshness: live(data)
        ? `${data.sales.length} rows, read live ${when(data.fetchedAt)}. Latest sale ${latest} IST`
        : `${data.sales.length} rows, from the copy taken ${when(data.takenAt)}. Latest sale ${latest} IST`,
      link: config.sheet.link,
    },
    {
      id: 'prior',
      title: 'Who had already bought',
      description:
        'For each December client, how many sales they had before 1 October 2026, over the whole ' +
        'history back to July 2023 — the Challenge Prior tab. Nobody on that list counts as a new client.',
      freshness: `${data.prior.size} returning clients${live(data) ? ', read live' : ', from the committed copy'}`,
      link: config.sheet.link,
    },
    {
      id: 'targets',
      title: 'Personal targets',
      description: "Each associate's conversion and revenue target, from the 14 Dec launch mail.",
      freshness: `${data.targets.length} associates, from data/targets.json in the repo`,
      link: null,
    },
    {
      id: 'studio_targets',
      title: 'Studio targets',
      description: "Each studio's conversion and revenue target, from the 14 Dec launch mail.",
      freshness: `${data.studioTargets.length} studios, from data/studio_targets.json in the repo`,
      link: null,
    },
  ];
}
