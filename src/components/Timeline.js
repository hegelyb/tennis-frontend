import React, { useEffect, useMemo, useRef, useState } from 'react';
import { finaleVisible, formatDate, seasonEndDate, setScores, winnerKey } from '../utils/stats';
import { matchId, matchLink } from '../utils/bus';
import { Monument } from './Gyula';
import SeasonFinale from './SeasonFinale';

const PREVIEW_FINALE = new URLSearchParams(window.location.search).has('finale');

const FILTERS = [
  { id: 'all', label: 'All matches' },
  { id: 'bence', label: '🏆 Bence’s triumphs' },
  { id: 'berec', label: '🌧️ Berec’s wins' },
  { id: 'draw', label: '🤝 Draws' },
];
const PAGE = 10;

function CopyLink({ date }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    const link = matchLink(date);
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      window.prompt('Copy this link:', link);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  return (
    <button type="button" className="story__link" onClick={copy} title="Copy a link to this story">
      {copied ? '✓ Link copied' : '🔗'}
    </button>
  );
}

function StoryCard({ row }) {
  const w = winnerKey(row);
  const sets = setScores(row);
  return (
    <article className={`story story--${w}`} id={matchId(row.date)}>
      <div className="story__meta">
        <time dateTime={row.date}>{formatDate(row.date)}</time>
        <span className={`court-tag court-tag--${row.court}`}>{row.court}</span>
        <span>📍 {row.location}</span>
        <CopyLink date={row.date} />
      </div>
      <div className="story__result">
        <span className="story__winner">
          {w === 'bence' && '🏆 Bence won'}
          {w === 'berec' && '🌧️ Berec won'}
          {w === 'draw' && <>🤝 <span className="story__draw">Draw</span></>}
        </span>
        <span className="story__score" title="Bence–Berec">
          {sets.map((s, i) => (
            <span key={i} className="story__set">{s}</span>
          ))}
        </span>
      </div>
      {row.story ? <p className="story__text">{row.story}</p> : <p className="story__text muted">No story. Gyula saw nothing.</p>}
    </article>
  );
}

const SEASON_END = {
  2025: 'This is where it all began. Two matches, both Berec’s. Nobody talks about it.',
};

// Matches plus one finale card per finished season (dated 31 Dec), newest first.
function buildList(rows, filter) {
  const matches = rows
      .filter((r) => filter === 'all' || winnerKey(r) === filter)
      .map((row) => ({ kind: 'match', date: row.date, key: `${row.date}-${row._idx}`, row }));
    const years = [...new Set(rows.map((r) => r.date.slice(0, 4)))];
    const finales =
      filter === 'all'
        ? years
            .filter((y) => finaleVisible(y, new Date(), PREVIEW_FINALE))
            .map((y) => ({
              kind: 'finale',
              date: seasonEndDate(y),
              key: `finale-${y}`,
              year: y,
              rows: rows.filter((r) => r.date.startsWith(y)),
            }))
        : [];
    return [...matches, ...finales].sort((a, b) =>
      a.date === b.date ? (a.kind === 'finale' ? -1 : 1) : a.date < b.date ? 1 : -1
    );
}

export default function Timeline({ rows, season }) {
  const [filter, setFilter] = useState('all');
  const [shown, setShown] = useState(PAGE);
  const [pending, setPending] = useState(null);
  const listRef = useRef(null);
  const sectionRef = useRef(null);

  const list = useMemo(() => buildList(rows, filter), [rows, filter]);
  const visible = list.slice(0, shown);

  // Charts and stat cards ask the timeline to show a match or a kind of story.
  useEffect(() => {
    const onJump = (e) => {
      const pos = buildList(rows, 'all').findIndex((i) => i.kind === 'match' && i.date === e.detail);
      if (pos < 0) return;
      setFilter('all');
      setShown((n) => Math.max(n, Math.ceil((pos + 1) / PAGE) * PAGE));
      setPending(e.detail);
    };
    const onFilter = (e) => {
      setFilter(e.detail);
      setShown(PAGE);
      sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    window.addEventListener('tennis:jump', onJump);
    window.addEventListener('tennis:filter', onFilter);
    return () => {
      window.removeEventListener('tennis:jump', onJump);
      window.removeEventListener('tennis:filter', onFilter);
    };
  }, [rows]);

  // A shared link (#match-2026-12-20) opens straight at that story.
  useEffect(() => {
    const hash = window.location.hash.slice(1);
    if (rows.length && hash.startsWith('match-')) {
      window.dispatchEvent(new CustomEvent('tennis:jump', { detail: hash.slice(6) }));
    }
  }, [rows.length]);

  // Once the card is rendered, scroll to it and make it glow for a moment.
  useEffect(() => {
    if (!pending) return;
    const el = document.getElementById(matchId(pending));
    if (!el) return;
    el.classList.add('is-visible', 'is-highlight');
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setPending(null);
    setTimeout(() => el.classList.remove('is-highlight'), 2600);
  }, [pending, visible.length, filter]);

  // Fade cards in as they scroll into view.
  useEffect(() => {
    const els = listRef.current?.querySelectorAll('.story:not(.is-visible)') || [];
    if (!('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-visible'));
      return undefined;
    }
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('is-visible');
            io.unobserve(e.target);
          }
        }),
      { rootMargin: '0px 0px -40px 0px' }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [visible.length, filter]);

  let lastMonth = '';
  return (
    <section id="stories" className="section" ref={sectionRef}>
      <div className="section__head">
        <h2>The stories</h2>
        <p className="muted">Every match, as it really happened. Probably.</p>
      </div>
      <div className="presets" role="group" aria-label="Filter stories">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            className={`preset ${filter === f.id ? 'preset--on' : ''}`}
            onClick={() => {
              setFilter(f.id);
              setShown(PAGE);
            }}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="timeline" ref={listRef}>
        {visible.map((item) => {
          const month = formatDate(item.date, { month: 'long', year: 'numeric' });
          const header = month !== lastMonth ? month : null;
          lastMonth = month;
          return (
            <React.Fragment key={item.key}>
              {header && <h3 className="timeline__month">{header}</h3>}
              {item.kind === 'finale' ? <SeasonFinale year={item.year} rows={item.rows} /> : <StoryCard row={item.row} />}
            </React.Fragment>
          );
        })}
      </div>

      {shown < list.length && (
        <button type="button" className="more" onClick={() => setShown((n) => n + PAGE)}>
          Show older stories ({list.length - shown} left)
        </button>
      )}

      {shown >= list.length && list.length > 0 && SEASON_END[season] && (
        <p className="season-end muted">{SEASON_END[season]}</p>
      )}
      {shown >= list.length && list.length > 0 && !SEASON_END[season] && (
        <div className="monument-wrap">
          <Monument />
          <p className="muted">
            The Bence Monument. 40 cm. Made entirely of old tennis balls.
            <br />
            Gyula is on duty.
          </p>
        </div>
      )}
    </section>
  );
}
