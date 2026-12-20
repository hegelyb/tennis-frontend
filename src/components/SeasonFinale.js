import React from 'react';
import { formatDate, seasonEndDate, seasonSummary, setScores } from '../utils/stats';

// Per-season extras. Gyula only joined in February 2026, so he has no opinion on 2025.
const SEASONS = {
  2025: { kind: 'preseason' },
  2026: {
    kind: 'season',
    highlights: 'the petition, the stamp, the statue, UNESCO and one NASA incident',
    gyulaPick: { title: 'A Ballad of Five-Four', date: '2026-10-26' },
  },
};

const short = (iso) => formatDate(iso, { day: 'numeric', month: 'short' });
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 'es'}`;

function finaleStory(year, s, cfg) {
  const kind = cfg.kind || 'season';
  const gyula = Number(year) >= 2026;
  const diff = Math.abs(s.bence - s.berec);

  if (s.champion === 'bence') {
    const lines = [
      gyula
        ? `GYULA’S ANNUAL REPORT, ${year}. Prepared by Sir Gyula, pigeon, after a full ${kind} of careful observation from the fence.`
        : `THE OFFICIAL ${year} REPORT, prepared by the Bence Press Office.`,
      `Matches observed: ${s.total}. Bence won ${s.bence}. Berec won ${s.berec}.${
        s.draw ? ` ${s.draw} ended in a draw, which ${gyula ? 'Gyula' : 'nobody'} still does not understand.` : ''
      }`,
    ];
    if (s.comeback) {
      lines.push(
        `The ${kind} began badly. By ${short(s.comeback.date)}, Bence was ${-s.comeback.from} behind and this website was gray for weeks. Then came the comeback${
          cfg.highlights ? `, ${cfg.highlights}` : ''
        }.`
      );
    } else if (cfg.highlights) {
      lines.push(`Highlights include ${cfg.highlights}.`);
    }
    lines.push(
      `Bence finishes ${diff} ahead and is hereby declared ${year} Champion. Berec receives a certificate of participation and a warm cup of chamomile tea.`,
      gyula ? 'Recommendation for next season: more lángos. Grrú.' : 'See you next season.'
    );
    return lines.join('\n');
  }

  if (s.champion === 'berec') {
    const lines = [
      `And so the ${kind} ends. The calendar on the wall has run out of pages.`,
      `${plural(s.total, 'match')}. Berec won ${s.berec}. I won ${s.bence}.${s.draw ? ` ${s.draw} ended in a draw.` : ''}`,
    ];
    if (s.comeback) lines.push(`For a while I was ${-s.comeback.from} ahead. That feels like a very long time ago.`);
    if (gyula) lines.push('Even Gyula has flown somewhere warmer.');
    lines.push(`And on top of that, Berec won the ${kind}.`);
    return lines.join('\n');
  }

  return [
    `The ${kind} ends level, ${s.bence}–${s.berec}. Nobody is champion.`,
    'The epic narrator and the gray narrator have agreed to share the trophy, one week each, and to never speak of this again.',
    gyula ? 'Gyula is keeping the trophy in the meantime.' : '',
  ]
    .filter(Boolean)
    .join('\n');
}

function result(row) {
  return `${row.winner} ${setScores(row).join(' · ')} · ${short(row.date)}`;
}

export default function SeasonFinale({ year, rows }) {
  const cfg = SEASONS[year] || {};
  const kind = cfg.kind || 'season';
  const s = seasonSummary(rows);
  const title = kind === 'preseason' ? `${year} Preseason Finale` : `${year} Season Finale`;

  const awards = [
    ['🔥', 'Longest streak', `Bence ${s.longest.bence} · Berec ${s.longest.berec}`],
    s.biggest && ['💥', 'Biggest win', result(s.biggest)],
    s.closest && s.closest !== s.biggest && ['😬', 'Closest call', result(s.closest)],
    s.comeback && ['📈', 'Comeback', `${s.comeback.who}, from −${-s.comeback.from} to +${s.comeback.to}`],
    s.busiest && [
      '🗓️',
      'Busiest month',
      `${formatDate(`${s.busiest[0]}-01`, { month: 'long' })} · ${plural(s.busiest[1], 'match')}`,
    ],
    cfg.gyulaPick && ['🕊️', 'Gyula’s pick', `${cfg.gyulaPick.title} (${short(cfg.gyulaPick.date)})`],
  ].filter(Boolean);

  return (
    <article className={`story finale finale--${s.champion}`} id={`finale-${year}`}>
      <div className="story__meta">
        <time dateTime={seasonEndDate(year)}>{formatDate(seasonEndDate(year))}</time>
        <span className="finale__tag">{kind === 'preseason' ? 'Preseason finale' : 'Season finale'}</span>
      </div>
      <h3 className="finale__title">
        {s.champion === 'berec' ? '🌧️' : s.champion === 'shared' ? '🤝' : '🏆'} {title}
      </h3>
      <div className="finale__verdict">
        <span className="finale__champion">
          {s.champion === 'shared' ? 'Shared title' : `Champion: ${s.champion === 'bence' ? 'Bence' : 'Berec'}`}
        </span>
        <span className="finale__score">
          Bence <b>{s.bence}</b> – <b>{s.berec}</b> Berec
          {s.draw > 0 && <small> · {s.draw} {s.draw === 1 ? 'draw' : 'draws'}</small>}
        </span>
      </div>
      <dl className="finale__awards">
        {awards.map(([icon, label, value]) => (
          <div key={label} className="finale__award">
            <dt>
              {icon} {label}
            </dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <p className="story__text">{finaleStory(year, s, cfg)}</p>
    </article>
  );
}
