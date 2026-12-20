import React, { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { ThemeProvider } from '@mui/material/styles';
import { Button, CssBaseline } from '@mui/material';

import './App.css';
import { setRows, addRow, editRow, deleteRow } from './features/tennisSlice';
import { parseCSV, toCSV } from './utils/csv';
import { filterSeason, finaleVisible, seasonSummary, seasonsFrom, sortByDate, winnerKey } from './utils/stats';
import { playMoodTune } from './utils/effects';
import makeTheme from './theme';
import Hero from './components/Hero';
import StatsSection from './components/StatsSection';
import Timeline from './components/Timeline';
import FlyingGyula from './components/Gyula';
import ResultsTable from './components/ResultsTable';
import EntryDialog from './components/EntryDialog';

const params = new URLSearchParams(window.location.search);
// Visitors see the rivalry site; add ?admin to the URL for the editing tools.
const IS_ADMIN = params.has('admin');
// Preview a mood without waiting for a match: ?mood=bence | berec | draw
const MOOD_OVERRIDE = ['bence', 'berec', 'draw'].includes(params.get('mood')) ? params.get('mood') : null;

const setUrlParam = (key, value) => {
  const url = new URL(window.location.href);
  if (value) url.searchParams.set(key, value);
  else url.searchParams.delete(key);
  window.history.replaceState(null, '', url);
};

function SeasonTabs({ seasons, value, onChange }) {
  return (
    <div className="season-tabs" role="tablist" aria-label="Season">
      {seasons.map((s) => (
        <button
          key={s.id}
          type="button"
          role="tab"
          aria-selected={value === s.id}
          className={`season-tab ${value === s.id ? 'season-tab--on' : ''}`}
          onClick={() => onChange(s.id)}
        >
          {s.label}
        </button>
      ))}
    </div>
  );
}

const initialMode = () => {
  const saved = window.localStorage.getItem('theme');
  if (saved === 'light' || saved === 'dark') return saved;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

function AdminPanel({ rows }) {
  const dispatch = useDispatch();
  const [order, setOrder] = useState('desc');
  const [orderBy, setOrderBy] = useState('date');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editIndex, setEditIndex] = useState(null);

  const handleSave = (entry) => {
    const { _idx, ...clean } = entry;
    const fullEntry = { ...clean, story: clean.story || '', set1: clean.set1 || '', set2: clean.set2 || '', set3: clean.set3 || '' };
    if (editIndex === null) dispatch(addRow(fullEntry));
    else dispatch(editRow({ index: editIndex, row: fullEntry }));
    setDialogOpen(false);
  };

  const handleExport = () => {
    const csv = toCSV(rows.map(({ _idx, ...r }) => r));
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tennis_results.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const data = parseCSV(event.target.result).map((row) => ({ ...row, story: row.story || '' }));
      dispatch(setRows(data));
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <section id="admin" className="section admin">
      <div className="section__head">
        <h2>Admin</h2>
        <p className="muted">
          Changes here live only in this browser tab. Export the CSV and replace public/tennis_results.csv to keep them.
        </p>
      </div>
      <div className="admin__actions">
        <Button variant="contained" onClick={() => { setEditIndex(null); setDialogOpen(true); }}>Add</Button>
        <Button variant="outlined" component="label">
          Import CSV
          <input type="file" accept=".csv" hidden onChange={handleImport} />
        </Button>
        <Button variant="outlined" onClick={handleExport}>Export CSV</Button>
      </div>
      <ResultsTable
        rows={rows}
        onEdit={(idx) => { setEditIndex(idx); setDialogOpen(true); }}
        onDelete={(idx) => dispatch(deleteRow(idx))}
        order={order}
        orderBy={orderBy}
        onRequestSort={(p) => {
          setOrder(orderBy === p && order === 'asc' ? 'desc' : 'asc');
          setOrderBy(p);
        }}
      />
      <EntryDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onSave={handleSave}
        initialData={editIndex !== null ? rows.find((r) => r._idx === editIndex) : null}
      />
    </section>
  );
}

function App() {
  const dispatch = useDispatch();
  const rawRows = useSelector((state) => state.tennis.rows);
  const rows = useMemo(() => rawRows.map((r, i) => ({ ...r, _idx: i })), [rawRows]);
  const sorted = useMemo(() => sortByDate(rows), [rows]);
  const seasons = useMemo(() => seasonsFrom(sorted), [sorted]);
  const [seasonParam, setSeasonParam] = useState(() => params.get('season'));
  // Default to the latest season; ?season=2025 / 2026 / all picks one.
  const season = seasons.some((s) => s.id === seasonParam)
    ? seasonParam
    : seasons.length > 1 ? seasons[seasons.length - 2].id : 'all';
  const seasonLabel = seasons.find((s) => s.id === season)?.label || '';
  const seasonRows = useMemo(() => filterSeason(sorted, season), [sorted, season]);
  const pickSeason = (id) => {
    setSeasonParam(id);
    setUrlParam('season', id);
  };
  const [mode, setMode] = useState(initialMode);
  const [soundOn, setSoundOn] = useState(false);
  const theme = useMemo(() => makeTheme(mode), [mode]);

  const last = seasonRows[seasonRows.length - 1];
  // A finished season (from 31 Dec, or with ?finale) is described by who won it, not by its last match.
  const finished = season !== 'all' && seasonRows.length > 0 && finaleVisible(season, new Date(), params.has('finale'));
  const champion = finished ? seasonSummary(seasonRows).champion : null;
  const seasonMood = champion === 'shared' ? 'draw' : champion;
  const mood = MOOD_OVERRIDE || seasonMood || (last ? winnerKey(last) : 'none');

  useEffect(() => {
    // Always revalidate, so a new result shows up right after a deploy instead of after the browser cache expires.
    fetch(process.env.PUBLIC_URL + '/tennis_results.csv', { cache: 'no-cache' })
      .then((res) => res.text())
      .then((csv) => dispatch(setRows(parseCSV(csv).map((row) => ({ ...row, story: row.story || '' })))));
  }, [dispatch]);

  useEffect(() => {
    document.documentElement.dataset.theme = mode;
    window.localStorage.setItem('theme', mode);
  }, [mode]);

  useEffect(() => {
    document.documentElement.dataset.mood = mood;
  }, [mood]);

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    if (next) playMoodTune(mood);
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <nav className="topbar">
        <a href="#top" className="topbar__brand">🎾<span className="topbar__name"> Bence <span>vs</span> Berec</span></a>
        <SeasonTabs seasons={seasons} value={season} onChange={pickSeason} />
        <div className="topbar__links">
          <a href="#stats">Stats</a>
          <a href="#stories">Stories</a>
          {IS_ADMIN && <a href="#admin">Admin</a>}
        </div>
        <div className="topbar__tools">
          <button type="button" className="icon-btn" onClick={toggleSound} aria-pressed={soundOn} title={soundOn ? 'Sound on' : 'Play mood music'}>
            {soundOn ? '🔊' : '🔇'}
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setMode((m) => (m === 'dark' ? 'light' : 'dark'))}
            title={mode === 'dark' ? 'Light mode' : 'Dark mode'}
          >
            {mode === 'dark' ? '☀️' : '🌙'}
          </button>
        </div>
      </nav>
      <div id="top" />
      <Hero rows={seasonRows} mood={mood} seasonLabel={seasonLabel} finished={finished} seasonId={season} />
      <main className="page">
        <StatsSection rows={seasonRows} season={season} />
        <Timeline key={season} rows={seasonRows} season={season} />
        {IS_ADMIN && <AdminPanel rows={rows} />}
      </main>
      <footer className="footer">
        Made with too much free time in Városmajor · Gyula approves this website
      </footer>
      <FlyingGyula />
    </ThemeProvider>
  );
}

export default App;
