import { useEffect, useState } from 'react';
import { accountName, accountsOf, dailyStatus, gardenStatus, hatchCooldown, nextHatchFor } from './logic';
import { useDevicePref, useNow, useStore } from './store';
import { DailiesPage } from './pages/Dailies';
import { GardeningPage } from './pages/Gardening';
import { HatchesPage } from './pages/Hatches';
import { InfoPage } from './pages/Info';
import { PetsPage } from './pages/Pets';
import { SettingsPage } from './pages/Settings';
import { TodayPage } from './pages/Today';
import { WizardsPage } from './pages/Wizards';
import type { Wizard } from './types';
import { Corners, Dot, NAV_ICONS, NavIcon, Sky, wizardColor } from './ui';

export type Tab = 'today' | 'wizards' | 'pets' | 'hatches' | 'dailies' | 'gardening' | 'info' | 'settings';
const TABS: Tab[] = ['today', 'wizards', 'pets', 'hatches', 'dailies', 'gardening', 'info', 'settings'];

/** What every page gets: all wizards, the ones the account filter shows, and the time. */
export interface View {
  wizards: Wizard[];
  shownWizards: Wizard[];
  inFilter: (wizardId: string) => boolean;
  /** The account picked at the top, or 'all'. */
  account: string;
  now: number;
  go: (t: Tab) => void;
}

function tabFromHash(): Tab {
  const h = window.location.hash.replace(/^#\/?/, '');
  if (h === 'routines') return 'info'; // old address
  return TABS.includes(h as Tab) ? (h as Tab) : 'today';
}

export function App() {
  const { data, ready, error } = useStore();
  useNow(); // redraws every 30s so countdowns tick
  const now = Date.now(); // read fresh on every redraw, so a just-saved time never looks like the future
  const [tab, setTab] = useState<Tab>(tabFromHash);
  const [accountPref, setAccount] = useDevicePref<string>('account', 'all');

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
  const accounts = accountsOf(wizards);
  const account = accountPref === 'all' || accounts.includes(accountPref) ? accountPref : 'all';
  const shownWizards = wizards.filter((w) => account === 'all' || accountName(w) === account);
  const shownIds = new Set(shownWizards.map((w) => w.id));
  const inFilter = (wizardId: string) => shownIds.has(wizardId);
  const view: View = { wizards, shownWizards, inFilter, account, now, go };

  // Badges
  const dailyReady = shownWizards.filter((w) => dailyStatus(w.dailyDoneAt, now).ready).length;
  const dailyDone = shownWizards.length - dailyReady;
  const gardensReady = data.gardens.filter((g) => inFilter(g.wizardId) && gardenStatus(g, now).ready).length;
  const hatchReady = shownWizards.filter((w) => hatchCooldown(w.hatchAt, now).ready && nextHatchFor(data.hatches, w.id)).length;
  const eggs = data.hatches.filter((h) => inFilter(h.wizardId) && h.status === 'Waiting').length;
  const need = dailyReady + gardensReady + hatchReady + eggs;
  const plans = data.hatches.filter((h) => inFilter(h.wizardId) && h.status !== 'Hatched').length;
  const nav: [Tab, string, string | null][] = [
    ['today', 'Today', need ? String(need) : '✓'],
    ['wizards', 'Wizards', String(shownWizards.length)],
    ['pets', 'Pets', String(data.pets.filter((p) => inFilter(p.wizardId)).length)],
    ['hatches', 'Hatch Planner', hatchReady ? `${hatchReady} ready` : String(plans)],
    ['dailies', 'Daily Assignments', `${dailyDone}/${shownWizards.length}`],
    ['gardening', 'Gardening', gardensReady ? `${gardensReady} ready` : String(data.gardens.filter((g) => inFilter(g.wizardId)).length)],
    ['info', 'Info', String(data.cards.length)],
    ['settings', 'Settings', null],
  ];

  return (
    <>
      <Sky />
      <div className="app">
        <header className="topbar">
          <div className="title">OrganizeMyWiz</div>
          <div className="chips account-chips" role="group" aria-label="Filter by account">
            <button className="chip sky-chip" aria-pressed={account === 'all'} onClick={() => setAccount('all')}>
              <span className="dots"><Dot color="#B9C2E0" /></span>All Accounts
            </button>
            {accounts.map((a) => (
              <button key={a} className="chip sky-chip" aria-pressed={account === a} onClick={() => setAccount(a)}>
                <span className="dots">{wizards.filter((w) => accountName(w) === a).map((w) => <Dot key={w.id} color={wizardColor(w)} />)}</span>{a}
              </button>
            ))}
          </div>
        </header>

        {error && <div className="banner" role="alert">{error}</div>}

        <div className="layout">
          <nav className="nav" aria-label="Sections">
            {nav.map(([id, label, count]) => (
              <button key={id} className="nav-item" aria-current={tab === id ? 'page' : undefined} onClick={() => go(id)}>
                <NavIcon d={NAV_ICONS[id]} />
                <span>{label}</span>{count && <span className="count">{count}</span>}
              </button>
            ))}
          </nav>
          <main className="main">
            <div className="ribbon" aria-hidden="true" />
            <Corners />
            {!ready ? <p className="loading">Loading your wizards…</p>
              : tab === 'today' ? <TodayPage view={view} />
              : tab === 'wizards' ? <WizardsPage view={view} accounts={account === 'all' ? accounts : [account]} />
              : tab === 'pets' ? <PetsPage wizards={wizards} inFilter={inFilter} />
              : tab === 'hatches' ? <HatchesPage view={view} />
              : tab === 'dailies' ? <DailiesPage wizards={shownWizards} now={now} />
              : tab === 'gardening' ? <GardeningPage view={view} />
              : tab === 'info' ? <InfoPage />
              : <SettingsPage />}
          </main>
        </div>
      </div>
    </>
  );
}
