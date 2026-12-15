import { useEffect, useState } from 'react';
import { dailyStatus, gardenStatus } from './logic';
import { useDevicePref, useNow, useStore } from './store';
import { DailiesPage } from './pages/Dailies';
import { GardeningPage } from './pages/Gardening';
import { HatchesPage } from './pages/Hatches';
import { PetsPage } from './pages/Pets';
import { RoutinesPage, routineProgress } from './pages/Routines';
import { SettingsPage } from './pages/Settings';
import { TodayPage } from './pages/Today';
import { Dot, WandIcon, wizardColor } from './ui';

export type Tab = 'today' | 'pets' | 'hatches' | 'dailies' | 'gardening' | 'routines' | 'settings';
const TABS: Tab[] = ['today', 'pets', 'hatches', 'dailies', 'gardening', 'routines', 'settings'];

function tabFromHash(): Tab {
  const h = window.location.hash.replace(/^#\/?/, '') as Tab;
  return TABS.includes(h) ? h : 'today';
}

export function App() {
  const { data, ready, error, syncMode } = useStore();
  useNow(); // redraws every 30s so countdowns tick
  const now = Date.now(); // read fresh on every redraw, so a just-saved time never looks like the future
  const [tab, setTab] = useState<Tab>(tabFromHash);
  const [filterPref, setFilter] = useDevicePref<string>('wizard', 'all');

  useEffect(() => {
    const onHash = () => setTab(tabFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  // On phones the menu is a sideways row: keep the current section in view.
  useEffect(() => {
    document.querySelector('.nav-item[aria-current="page"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [tab]);
  const go = (t: Tab) => {
    window.location.hash = `/${t}`;
    window.scrollTo(0, 0);
  };

  const wizards = [...data.wizards].sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
  const filter = filterPref === 'all' || wizards.some((w) => w.id === filterPref) ? filterPref : 'all';
  const inFilter = (wizardId: string) => filter === 'all' || filter === wizardId;
  const shownWizards = wizards.filter((w) => inFilter(w.id));

  const dailyDone = shownWizards.filter((w) => !dailyStatus(w.dailyDoneAt, now).ready).length;
  const gardensReady = data.gardens.filter((g) => inFilter(g.wizardId) && gardenStatus(g, now).ready).length;
  const routineSteps = data.routines.reduce((acc, r) => { const p = routineProgress(r); return [acc[0] + p.done, acc[1] + p.total]; }, [0, 0]);
  const nav: [Tab, string, string | null][] = [
    ['today', 'Today', null],
    ['pets', 'Pets', String(data.pets.filter((p) => inFilter(p.wizardId)).length)],
    ['hatches', 'Hatch planner', String(data.hatches.filter((h) => inFilter(h.wizardId) && h.status !== 'Hatched').length)],
    ['dailies', 'Daily assignments', `${dailyDone}/${shownWizards.length}`],
    ['gardening', 'Gardening', gardensReady ? `${gardensReady} ready` : String(data.gardens.filter((g) => inFilter(g.wizardId)).length)],
    ['routines', 'Routines', `${routineSteps[0]}/${routineSteps[1]}`],
    ['settings', 'Settings', null],
  ];
  const accounts = new Set(wizards.map((w) => w.account.trim()).filter(Boolean)).size;

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <WandIcon />
          <div>
            <div className="brand-name">OrganizeMyWiz</div>
            <div className="brand-sub">
              {accounts} account{accounts === 1 ? '' : 's'} · {wizards.length} wizard{wizards.length === 1 ? '' : 's'} · {syncMode === 'cloud' ? 'synced' : 'saved on this device'}
            </div>
          </div>
        </div>
        <div className="chips" role="group" aria-label="Filter by wizard">
          <button className="chip" aria-pressed={filter === 'all'} onClick={() => setFilter('all')}><Dot color="#6B7186" />All wizards</button>
          {wizards.map((w) => (
            <button key={w.id} className="chip" aria-pressed={filter === w.id} onClick={() => setFilter(w.id)}><Dot color={wizardColor(w)} />{w.name}</button>
          ))}
        </div>
      </header>

      {error && <div className="banner" role="alert">{error}</div>}

      <div className="layout">
        <nav className="nav" aria-label="Sections">
          {nav.map(([id, label, count]) => (
            <button key={id} className="nav-item" aria-current={tab === id ? 'page' : undefined} onClick={() => go(id)}>
              <span>{label}</span>{count && <span className="count">{count}</span>}
            </button>
          ))}
        </nav>
        <main className="main">
          {!ready ? <p className="loading">Loading your wizards…</p>
            : tab === 'today' ? <TodayPage wizards={wizards} shownWizards={shownWizards} inFilter={inFilter} now={now} go={go} />
            : tab === 'pets' ? <PetsPage wizards={wizards} inFilter={inFilter} />
            : tab === 'hatches' ? <HatchesPage wizards={wizards} inFilter={inFilter} />
            : tab === 'dailies' ? <DailiesPage wizards={shownWizards} now={now} />
            : tab === 'gardening' ? <GardeningPage wizards={wizards} inFilter={inFilter} now={now} />
            : tab === 'routines' ? <RoutinesPage />
            : <SettingsPage wizards={wizards} />}
        </main>
      </div>
    </div>
  );
}
