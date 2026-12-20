import React, { useEffect, useRef, useState } from 'react';
import { computeStats, daysAgo, formatDate, setScores, winnerKey } from '../utils/stats';
import { confetti, rain, prefersReducedMotion } from '../utils/effects';

function useCountUp(target, duration = 1400) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (prefersReducedMotion()) {
      setValue(target);
      return undefined;
    }
    let raf;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      setValue(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return value;
}

const MOOD = {
  bence: {
    headline: 'The Champion Reigns',
    sub: 'Bence won the last match. Confetti is mandatory.',
  },
  berec: {
    headline: 'It’s been a gray week',
    sub: 'Berec won the last match. This page is in mourning.',
  },
  draw: {
    headline: 'Nobody knows how to feel',
    sub: 'The last match was a draw. Half of this page is celebrating. The other half is in mourning.',
  },
  none: { headline: 'Warming up…', sub: 'Loading the rivalry.' },
};

function streakText({ who, count }, before) {
  if (who === 'draw') {
    if (count > 1) return `🤝 ${count} draws in a row. Tennis traditions lie in ruins.`;
    if (before.who === 'bence' || before.who === 'berec') {
      const name = before.who === 'bence' ? 'Bence' : 'Berec';
      return before.count > 1
        ? `🤝 A draw ended ${name}’s ${before.count}-match streak`
        : `🤝 A draw, right after a ${name} win`;
    }
    return '🤝 The last match was a draw';
  }
  if (who === 'bence') {
    return count >= 3
      ? `🔥 Bence has won ${count} in a row. Unstoppable.`
      : `🔥 Bence won the last ${count === 1 ? 'match' : `${count} matches`}`;
  }
  if (who === 'berec') {
    return count >= 3
      ? `🌧️ Berec has won ${count} in a row. Ominous.`
      : `🌧️ Berec won the last ${count === 1 ? 'match' : `${count} matches`}`;
  }
  return '';
}

// Headlines for a season that is over: they describe the whole season, not the last match.
function seasonOver(mood, kind, label, b, r) {
  if (mood === 'bence') {
    return {
      headline: `Bence takes the ${kind}`,
      sub: `The ${label} is over. Bence won it ${b}–${r}. Confetti is mandatory.`,
      lead: `Bence won the ${kind} by ${b - r}`,
    };
  }
  if (mood === 'berec') {
    return {
      headline: `It’s been a gray ${kind}`,
      sub: `The ${label} is over. Berec won it ${r}–${b}. This page is still in mourning.`,
      lead: `Berec won the ${kind} by ${r - b}`,
    };
  }
  return {
    headline: `Nobody won the ${kind}`,
    sub: `The ${label} ended level at ${b}–${r}. Half of this page is celebrating. The other half is in mourning.`,
    lead: 'A shared title. Of course it is.',
  };
}

export default function Hero({ rows, mood, seasonLabel, finished = false, seasonId }) {
  const stats = computeStats(rows);
  // The streak that was running before the current one (used to explain a draw).
  const before = computeStats(rows.slice(0, rows.length - stats.current.count)).current;
  const last = rows[rows.length - 1];
  const bence = useCountUp(stats.bence);
  const berec = useCountUp(stats.berec);
  const canvasRef = useRef(null);
  const stopRef = useRef(() => {});
  const decided = stats.bence + stats.berec;
  const share = decided ? (stats.bence / decided) * 100 : 50;
  const diff = stats.bence - stats.berec;
  const kind = /preseason/i.test(seasonLabel) ? 'preseason' : 'season';
  const over = finished && rows.length ? seasonOver(mood, kind, seasonLabel, stats.bence, stats.berec) : null;
  const m = over || MOOD[mood] || MOOD.none;

  useEffect(() => {
    if (!rows.length) return undefined;
    const canvas = canvasRef.current;
    if (mood === 'berec') stopRef.current = rain(canvas);
    else if (mood === 'bence') stopRef.current = confetti(canvas);
    else if (mood === 'draw') {
      // Split screen: Bence's half celebrates, Berec's half gets rained on.
      const stopRain = rain(canvas, { region: [0.5, 1] });
      const stopConfetti = confetti(canvas, { region: [0, 0.5], count: 90, duration: 3600 });
      stopRef.current = () => {
        stopRain();
        stopConfetti();
      };
    }
    return () => stopRef.current();
  }, [mood, rows.length]);

  const celebrate = () => {
    if (mood === 'bence') {
      stopRef.current();
      stopRef.current = confetti(canvasRef.current, { count: 120 });
    }
  };

  return (
    <header className={`hero hero--${mood}`}>
      {mood === 'draw' && <div className="hero__handshake" aria-hidden="true">🤝</div>}
      <canvas ref={canvasRef} className="hero__canvas" aria-hidden="true" />
      <div className="hero__inner">
        <p className="hero__eyebrow">The Great Városmajor Rivalry · {seasonLabel}</p>
        <h1 className="hero__headline">{m.headline}</h1>
        <p className="hero__sub">{m.sub}</p>

        <div className="scoreboard" aria-label={`Bence ${stats.bence}, Berec ${stats.berec}, ${stats.draw} draws`}>
          <div className="scoreboard__side scoreboard__side--bence">
            <span className="scoreboard__name">Bence</span>
            <button type="button" className="scoreboard__num" onClick={celebrate} title="Celebrate">
              {bence}
            </button>
          </div>
          <div className="scoreboard__vs">
            <span>vs</span>
            <small>{stats.draw} draws</small>
          </div>
          <div className="scoreboard__side scoreboard__side--berec">
            <span className="scoreboard__name">Berec</span>
            <span className="scoreboard__num">{berec}</span>
          </div>
        </div>

        <div className="tug" role="img" aria-label={`Bence has ${Math.round(share)}% of decided matches`}>
          <div className="tug__bence" style={{ width: `${share}%` }} />
          <div className="tug__ball" style={{ left: `${share}%` }} />
        </div>
        <p className="hero__lead">
          {over && over.lead}
          {!over && diff > 0 && <>Bence leads by {diff}</>}
          {!over && diff < 0 && <>Berec leads by {-diff}</>}
          {!over && diff === 0 && rows.length > 0 && <>Dead even. Of course it is.</>}
        </p>

        {last && over && (
          <div className="hero__chips">
            <span className="chip">🏁 The {kind} is over</span>
            <span className="chip">
              {stats.total} {stats.total === 1 ? 'match' : 'matches'} · last one on{' '}
              {formatDate(last.date, { day: 'numeric', month: 'short', year: 'numeric' })}
            </span>
          </div>
        )}
        {last && !over && (
          <div className="hero__chips">
            <span className="chip">{streakText(stats.current, before)}</span>
            <span className="chip">
              Last match: {formatDate(last.date, { day: 'numeric', month: 'short' })} ·{' '}
              {winnerKey(last) === 'draw' ? 'Draw' : `${last.winner} won`} {setScores(last).join(' · ')} ·{' '}
              {daysAgo(last.date)}
            </span>
          </div>
        )}
        <div className="hero__links">
          <a href="#stats" className="hero__cta hero__cta--ghost">See the numbers</a>
          {over ? (
            <a href={`#finale-${seasonId}`} className="hero__cta">Read the {kind} finale ↓</a>
          ) : (
            <a href="#stories" className="hero__cta">Read the stories ↓</a>
          )}
        </div>
      </div>
    </header>
  );
}
