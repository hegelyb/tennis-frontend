import React, { useMemo, useState } from 'react';
import StatsFilter from './StatsFilter';
import { CourtSplit, FormGuide, Heatmap, RaceChart } from './Charts';
import { PRESETS, applyFilters, computeStats } from '../utils/stats';
import { filterStories } from '../utils/bus';

const EMPTY = { preset: 'last10', from: '', to: '', location: '', court: '' };

function StatCard({ label, value, sub, tone, onClick, action }) {
  const body = (
    <>
      <span className="stat__label">{label}</span>
      <span className="stat__value">{value}</span>
      {sub && <span className="stat__sub">{sub}</span>}
      {onClick && <span className="stat__action">{action} →</span>}
    </>
  );
  const cls = `stat ${tone ? `stat--${tone}` : ''}`;
  return onClick ? (
    <button type="button" className={`${cls} stat--link`} onClick={onClick}>
      {body}
    </button>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export default function StatsSection({ rows, season }) {
  const [filters, setFilters] = useState(EMPTY);
  const [showMore, setShowMore] = useState(false);
  const locations = useMemo(() => [...new Set(rows.map((r) => r.location))].filter(Boolean), [rows]);
  const courts = useMemo(() => [...new Set(rows.map((r) => r.court))].filter(Boolean), [rows]);
  const filtered = useMemo(() => applyFilters(rows, filters), [rows, filters]);
  const s = computeStats(filtered);
  // Court bars ignore the court filter, so the other court stays visible (dimmed) and clickable.
  const courtStats = useMemo(() => computeStats(applyFilters(rows, { ...filters, court: '' })).byCourt, [rows, filters]);

  const presetText = (p) => (p.id === 'all' && season === 'all' ? 'All time' : p.label);
  const presetLabel =
    filters.preset === 'custom' ? 'Custom range' : presetText(PRESETS.find((p) => p.id === filters.preset));

  const onFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((f) => ({ ...f, [name]: value, ...(name === 'from' || name === 'to' ? { preset: 'custom' } : {}) }));
  };

  return (
    <section id="stats" className="section">
      <div className="section__head">
        <h2>The numbers</h2>
        <p className="muted">
          {presetLabel} · {s.total} {s.total === 1 ? 'match' : 'matches'}
          {filters.location && ` · ${filters.location}`}
          {filters.court && ` · ${filters.court}`}
        </p>
      </div>

      <div className="presets" role="group" aria-label="Time range">
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            className={`preset ${filters.preset === p.id ? 'preset--on' : ''}`}
            onClick={() => setFilters((f) => ({ ...f, preset: p.id, from: '', to: '' }))}
          >
            {presetText(p)}
          </button>
        ))}
        <button type="button" className={`preset preset--ghost ${showMore ? 'preset--on' : ''}`} onClick={() => setShowMore((v) => !v)}>
          {showMore ? 'Hide filters' : 'More filters…'}
        </button>
      </div>

      {showMore && (
        <StatsFilter
          filters={filters}
          onChange={onFilterChange}
          onReset={() => setFilters(EMPTY)}
          locations={locations}
          courts={courts}
        />
      )}

      {s.total === 0 ? (
        <p className="empty">No matches in this range. Even Gyula is bored.</p>
      ) : (
        <>
          <div className="stat-grid">
            <StatCard tone="bence" label="Bence wins" value={s.bence} sub={`${s.pct(s.bence)}% of matches`} onClick={() => filterStories('bence')} action="Read the triumphs" />
            <StatCard tone="berec" label="Berec wins" value={s.berec} sub={`${s.pct(s.berec)}% of matches`} onClick={() => filterStories('berec')} action="Read the sad ones" />
            <StatCard label="Draws" value={s.draw} sub={s.draw ? 'scandalous' : 'as it should be'} onClick={s.draw ? () => filterStories('draw') : undefined} action="Read the draws" />
            <StatCard label="Games won" value={`${s.games.bence}–${s.games.berec}`} sub="Bence – Berec" />
            <StatCard label="Longest streak" value={`${s.longest.bence} / ${s.longest.berec}`} sub="Bence / Berec" />
          </div>

          <div className="panel">
            <div className="panel__head">
              <h3>Bence’s form</h3>
              <span className="muted">last {Math.min(10, s.total)} in range · click one to read it</span>
            </div>
            <FormGuide rows={filtered} />
          </div>

          <div className="panel">
            <div className="panel__head">
              <h3>Who’s ahead?</h3>
              <span className="muted">hover to scrub · click a match to read it below</span>
            </div>
            <RaceChart lead={s.lead} />
          </div>

          <div className="grid2">
            <div className="panel">
              <div className="panel__head"><h3>Clay vs hard</h3></div>
              <CourtSplit
                byCourt={courtStats}
                active={filters.court}
                onPick={(court) => setFilters((f) => ({ ...f, court }))}
              />
            </div>
            <div className="panel">
              <div className="panel__head">
                <h3>When we play</h3>
                <span className="muted">hover a day</span>
              </div>
              <Heatmap rows={filtered} />
            </div>
          </div>
        </>
      )}
    </section>
  );
}
