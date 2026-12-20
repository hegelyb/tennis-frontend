import React, { useEffect, useRef, useState } from 'react';
import { formatDate, setScores, toDate, toISO, winnerKey } from '../utils/stats';
import { jumpToMatch } from '../utils/bus';
import { MatchTip, Tip, useTip } from './Tip';

const leadText = (lead) => (lead > 0 ? `Bence leads by ${lead}` : lead < 0 ? `Berec leads by ${-lead}` : 'Dead level');

// Bence's last matches as W / L / D pills, oldest on the left.
export function FormGuide({ rows, n = 10 }) {
  const ref = useRef(null);
  const [tip, show, hide] = useTip(ref);
  const recent = rows.slice(-n);
  if (!recent.length) return null;
  return (
    <div className="form-guide chart-box" ref={ref} onMouseLeave={hide}>
      {recent.map((row) => {
        const w = winnerKey(row);
        const letter = w === 'bence' ? 'W' : w === 'berec' ? 'L' : 'D';
        return (
          <button
            type="button"
            key={row.date + row._idx}
            className={`form-pill form-pill--${w}`}
            onMouseEnter={(e) => show(e.currentTarget, <MatchTip row={row} />)}
            onFocus={(e) => show(e.currentTarget, <MatchTip row={row} />)}
            onBlur={hide}
            onClick={() => jumpToMatch(row.date)}
            aria-label={`${formatDate(row.date)}: ${row.winner}`}
          >
            {letter}
          </button>
        );
      })}
      <span className="form-guide__note">← older · newer →</span>
      <Tip tip={tip} />
    </div>
  );
}

// The story of the match picked on the race chart, with buttons to step through the season.
function RaceStory({ point, lead, onPrev, onNext }) {
  const row = point.row;
  const w = winnerKey(row);
  return (
    <div className={`race-story race-story--${w}`} aria-live="polite">
      <div className="race-story__nav">
        <button type="button" className="race-story__btn" onClick={onPrev} disabled={!onPrev} aria-label="Previous match">‹</button>
        <div className="race-story__head">
          <span className="race-story__date">{formatDate(row.date)} · {row.court} · {row.location}</span>
          <span className="race-story__result">
            {w === 'draw' ? '🤝 Draw' : w === 'bence' ? '🏆 Bence won' : '🌧️ Berec won'}{' '}
            <span className="race-story__sets">{setScores(row).join(' · ')}</span>
          </span>
          <span className="race-story__lead">Lead in this view: {leadText(lead)}</span>
        </div>
        <button type="button" className="race-story__btn" onClick={onNext} disabled={!onNext} aria-label="Next match">›</button>
      </div>
      <p className="race-story__text">{row.story || 'No story. Gyula saw nothing.'}</p>
    </div>
  );
}

// Running lead: above the line Bence is ahead, below it Berec. Hover to scrub, click a match to read it below.
export function RaceChart({ lead }) {
  const ref = useRef(null);
  const svgRef = useRef(null);
  const [tip, show, hide] = useTip(ref);
  const [hover, setHover] = useState(null);
  const [pickedDate, setPickedDate] = useState(null);
  const W = 720;
  const H = 270;
  const padX = 36;
  const padTop = 30;
  const padBottom = 46;
  const n = lead.length - 1;
  if (n < 1) return <p className="muted">Not enough matches to draw a race.</p>;
  // The picked match; defaults to the latest one (and falls back to it if a filter hides the pick).
  const found = lead.findIndex((p, i) => i > 0 && p.date === pickedDate);
  const picked = found > 0 ? found : n;
  const pick = (i) => setPickedDate(lead[i].date);
  // Give each side room in proportion to how far it got, but never less than 1.
  const hi = Math.max(1, ...lead.map((p) => p.lead));
  const lo = Math.min(-1, ...lead.map((p) => p.lead));
  const y = (v) => padTop + ((hi - v) / (hi - lo)) * (H - padTop - padBottom);
  const zero = y(0);
  const x = (i) => padX + (i * (W - padX * 2)) / n;
  const line = lead.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.lead).toFixed(1)}`).join(' ');
  const area = `${line} L${x(n)} ${zero} L${x(0)} ${zero} Z`;
  const best = lead.reduce((a, p) => (p.lead > a.lead ? p : a), lead[0]);
  const worst = lead.reduce((a, p) => (p.lead < a.lead ? p : a), lead[0]);
  const bi = lead.indexOf(best);
  const wi = lead.indexOf(worst);
  const final = lead[n].lead;
  // Put a note beside its dot, on whichever side has room.
  const note = (i) => (i > n * 0.8 ? { x: x(i) - 9, anchor: 'end' } : { x: x(i) + 9, anchor: 'start' });

  const onMove = (e) => {
    const box = svgRef.current.getBoundingClientRect();
    const vx = ((e.clientX - box.left) / box.width) * W;
    const i = Math.min(n, Math.max(1, Math.round(((vx - padX) / (W - padX * 2)) * n)));
    if (i === hover) return;
    setHover(i);
    const dot = svgRef.current.querySelector(`[data-i="${i}"]`);
    if (dot) {
      show(
        dot,
        <MatchTip
          row={lead[i].row}
          extra={`Lead in this view: ${leadText(lead[i].lead)}`}
          story={false}
          hint={i === picked ? 'Story shown below' : 'Click to read it below'}
        />
      );
    }
  };
  const onLeave = () => {
    setHover(null);
    hide();
  };

  return (
    <div className="chart-box" ref={ref}>
      <svg
        ref={svgRef}
        className="race race--interactive"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`Running lead over ${n} matches, final lead ${final}`}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        onClick={() => {
          if (!hover) return;
          pick(hover);
          hide();
        }}
      >
        <defs>
          <clipPath id="race-above"><rect x="0" y="0" width={W} height={zero} /></clipPath>
          <clipPath id="race-below"><rect x="0" y={zero} width={W} height={H - zero} /></clipPath>
        </defs>
        <text x={padX} y={14} className="race__axis">↑ Bence ahead</text>
        <text x={padX} y={H - 26} className="race__axis">↓ Berec ahead</text>
        <path d={area} clipPath="url(#race-above)" className="race__area race__area--bence" />
        <path d={area} clipPath="url(#race-below)" className="race__area race__area--berec" />
        <line x1={padX} x2={W - padX} y1={zero} y2={zero} className="race__zero" />
        <line x1={x(picked)} x2={x(picked)} y1={padTop - 10} y2={H - padBottom + 8} className="race__guide race__guide--picked" />
        {hover && hover !== picked && (
          <line x1={x(hover)} x2={x(hover)} y1={padTop - 10} y2={H - padBottom + 8} className="race__guide" />
        )}
        <path d={line} className="race__line" />
        {lead.slice(1).map((p, i) => (
          <circle
            key={i}
            data-i={i + 1}
            cx={x(i + 1)}
            cy={y(p.lead)}
            r={hover === i + 1 || picked === i + 1 ? 7 : 3.2}
            className={`race__dot race__dot--${winnerKey(p.row)} ${picked === i + 1 ? 'race__dot--picked' : ''}`}
          />
        ))}
        {best.lead > 0 && (
          <text x={note(bi).x} y={y(best.lead) - 6} textAnchor={note(bi).anchor} className="race__note">
            peak +{best.lead}
          </text>
        )}
        {worst.lead < 0 && (
          <text x={note(wi).x} y={y(worst.lead) + 14} textAnchor={note(wi).anchor} className="race__note">
            low {worst.lead}
          </text>
        )}
        <text x={x(0)} y={H - 6} className="race__date">{formatDate(lead[1].date, { month: 'short', year: 'numeric' })}</text>
        <text x={x(n)} y={H - 6} textAnchor="end" className="race__date">
          {formatDate(lead[n].date, { month: 'short', year: 'numeric' })}
        </text>
      </svg>
      <Tip tip={tip} />
      <RaceStory
        point={lead[picked]}
        lead={lead[picked].lead}
        onPrev={picked > 1 ? () => pick(picked - 1) : null}
        onNext={picked < n ? () => pick(picked + 1) : null}
      />
    </div>
  );
}

// Win split per court type. Click a court to filter the stats by it.
export function CourtSplit({ byCourt, active, onPick }) {
  const courts = Object.entries(byCourt);
  if (!courts.length) return null;
  return (
    <div className="courts">
      {courts.map(([court, c]) => {
        const total = c.bence + c.berec + c.draw;
        const dim = active && active !== court;
        return (
          <button
            type="button"
            key={court}
            className={`courts__row ${dim ? 'courts__row--dim' : ''} ${active === court ? 'courts__row--on' : ''}`}
            onClick={() => onPick(active === court ? '' : court)}
            title={active === court ? 'Show all courts' : `Only ${court} matches`}
          >
            <div className="courts__label">
              <span className={`court-tag court-tag--${court}`}>{court}</span>
              <span className="muted">
                {total} matches · Bence wins {total ? Math.round((c.bence / total) * 100) : 0}%
              </span>
            </div>
            <div className="courts__bar">
              {['bence', 'draw', 'berec'].map((k) =>
                c[k] ? (
                  <div key={k} className={`courts__seg courts__seg--${k}`} style={{ flexGrow: c[k] }}>
                    {c[k]}
                  </div>
                ) : null
              )}
            </div>
          </button>
        );
      })}
      <div className="legend">
        <span><i className="dot dot--bence" />Bence</span>
        <span><i className="dot dot--draw" />Draw</span>
        <span><i className="dot dot--berec" />Berec</span>
        <span className="legend__hint">{active ? 'Click again for all courts' : 'Click a court to filter'}</span>
      </div>
    </div>
  );
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const WEEKDAY_NAMES = ['Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays', 'Sundays'];
const weekday = (iso) => (toDate(iso).getDay() + 6) % 7; // Monday = 0

// GitHub-style calendar of match days, coloured by winner, plus a weekday breakdown.
export function Heatmap({ rows }) {
  const ref = useRef(null);
  const wrapRef = useRef(null);
  const [tip, show, hide] = useTip(ref);
  // Start scrolled to the most recent weeks.
  useEffect(() => {
    if (wrapRef.current) wrapRef.current.scrollLeft = wrapRef.current.scrollWidth;
  }, [rows]);
  if (!rows.length) return null;

  const byDay = new Map(rows.map((r) => [r.date, r]));
  const first = toDate(rows[0].date);
  const lastDay = toDate(rows[rows.length - 1].date);
  const start = new Date(first);
  start.setDate(start.getDate() - weekday(rows[0].date)); // back to Monday
  const weeks = [];
  for (let d = new Date(start); d <= lastDay; ) {
    const week = [];
    for (let i = 0; i < 7; i += 1) {
      week.push(new Date(d));
      d.setDate(d.getDate() + 1);
    }
    weeks.push(week);
  }
  const cell = 14;
  const gap = 3;
  const left = 26;
  const top = 16;
  const W = left + weeks.length * (cell + gap);
  const H = top + 7 * (cell + gap);
  let lastMonth = -1;

  const days = WEEKDAYS.map(() => ({ bence: 0, berec: 0, draw: 0, total: 0 }));
  rows.forEach((r) => {
    const d = days[weekday(r.date)];
    const w = winnerKey(r);
    if (d[w] !== undefined) d[w] += 1;
    d.total += 1;
  });
  const maxDay = Math.max(1, ...days.map((d) => d.total));
  const favourite = days.indexOf(days.reduce((a, d) => (d.total > a.total ? d : a), days[0]));

  return (
    <div className="chart-box" ref={ref} onMouseLeave={hide}>
      <div className="heatmap-wrap" ref={wrapRef} onScroll={hide}>
        <svg className="heatmap" width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Calendar of match days">
          {['Mon', 'Wed', 'Fri', 'Sun'].map((d, i) => (
            <text key={d} x="0" y={top + [0, 2, 4, 6][i] * (cell + gap) + 11} className="heatmap__label">{d}</text>
          ))}
          {weeks.map((week, wi) => {
            const m = week[0].getMonth();
            const showMonth = m !== lastMonth;
            lastMonth = m;
            return (
              <g key={wi}>
                {showMonth && (
                  <text x={left + wi * (cell + gap)} y="10" className="heatmap__label">
                    {week[0].toLocaleDateString('en-GB', { month: 'short' })}
                  </text>
                )}
                {week.map((day, di) => {
                  const iso = toISO(day);
                  const match = byDay.get(iso);
                  const outside = day < first || day > lastDay;
                  return (
                    <rect
                      key={iso}
                      x={left + wi * (cell + gap)}
                      y={top + di * (cell + gap)}
                      width={cell}
                      height={cell}
                      rx="3"
                      className={match ? `heat heat--${winnerKey(match)}` : outside ? 'heat heat--outside' : 'heat'}
                      onMouseEnter={(e) =>
                        match
                          ? show(e.currentTarget, <MatchTip row={match} />)
                          : show(e.currentTarget, <span className="tip__date">{formatDate(iso)} · no tennis</span>)
                      }
                      onClick={() => match && jumpToMatch(match.date)}
                    />
                  );
                })}
              </g>
            );
          })}
        </svg>
      </div>

      <div className="weekdays" aria-label="Matches by day of the week">
        {days.map((d, i) => (
          <div
            key={WEEKDAYS[i]}
            className={`weekday ${i === favourite ? 'weekday--fav' : ''}`}
            onMouseEnter={(e) =>
              show(
                e.currentTarget,
                <>
                  <span className="tip__date">{WEEKDAY_NAMES[i]}</span>
                  <span className="tip__result">
                    {d.total ? `${d.total} ${d.total === 1 ? 'match' : 'matches'}` : 'Never played'}
                  </span>
                  {d.total > 0 && (
                    <span className="tip__extra">
                      Bence {d.bence} · Berec {d.berec}
                      {d.draw ? ` · ${d.draw} draw${d.draw > 1 ? 's' : ''}` : ''}
                    </span>
                  )}
                  {i === favourite && d.total > 0 && <span className="tip__hint">Your favourite tennis day</span>}
                </>
              )
            }
          >
            <div className="weekday__bar" style={{ height: `${(d.total / maxDay) * 100}%` }}>
              {['berec', 'draw', 'bence'].map((k) =>
                d[k] ? <div key={k} className={`weekday__seg courts__seg--${k}`} style={{ flexGrow: d[k] }} /> : null
              )}
            </div>
            <span className="weekday__count">{d.total || ''}</span>
            <span className="weekday__label">{WEEKDAYS[i]}</span>
          </div>
        ))}
      </div>
      <Tip tip={tip} />
    </div>
  );
}
