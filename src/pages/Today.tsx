import { useState } from 'react';
import { checkGarden, dailyStatus, formatDuration, gardenStatus, newId } from '../logic';
import { useStore } from '../store';
import type { Snack, Wizard } from '../types';
import { Dot, Modal, WizardSelect, wizardColor } from '../ui';
import { useDailyToggle } from './Dailies';
import { hatchTitle } from './Hatches';
import { routineProgress } from './Routines';
import type { Tab } from '../App';

function SnackForm({ snack, wizards, onClose }: { snack: Snack; wizards: Wizard[]; onClose: () => void }) {
  const { put, remove, data } = useStore();
  const [draft, setDraft] = useState(snack);
  const isNew = !data.snacks.some((s) => s.id === snack.id);
  return (
    <Modal title={isNew ? 'Add snack' : 'Edit snack'} onClose={onClose}
      onSubmit={() => put('snacks', { ...draft, name: draft.name.trim() || 'Snack', qty: Math.max(0, Math.round(draft.qty)) })}
      onDelete={isNew ? undefined : () => remove('snacks', snack.id)}>
      <label className="field">Snack<input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} autoFocus required /></label>
      <div className="fields-2">
        <label className="field">How many<input type="number" min={0} value={draft.qty} onChange={(e) => setDraft({ ...draft, qty: Number(e.target.value) })} /></label>
        <label className="field">Wizard<WizardSelect wizards={wizards} value={draft.wizardId} onChange={(v) => setDraft({ ...draft, wizardId: v })} /></label>
      </div>
    </Modal>
  );
}

export function TodayPage({ wizards, shownWizards, inFilter, now, go }: {
  wizards: Wizard[]; shownWizards: Wizard[]; inFilter: (id: string) => boolean; now: number; go: (t: Tab) => void;
}) {
  const { data, put } = useStore();
  const toggleDaily = useDailyToggle();
  const [snack, setSnack] = useState<Snack | null>(null);
  const byId = new Map(wizards.map((w) => [w.id, w]));
  const color = (id: string) => wizardColor(byId.get(id));

  const dailyDone = shownWizards.filter((w) => !dailyStatus(w.dailyDoneAt, now).ready).length;
  const gardens = data.gardens.filter((g) => inFilter(g.wizardId))
    .map((g) => ({ g, s: gardenStatus(g, now) }))
    .sort((a, b) => Number(b.s.ready) - Number(a.s.ready) || a.s.msLeft - b.s.msLeft);
  const training = data.pets.filter((p) => inFilter(p.wizardId) && (p.role === 'Training' || p.role === 'Energy'));
  const hatches = data.hatches.filter((h) => inFilter(h.wizardId) && h.status !== 'Hatched')
    .sort((a, b) => Number(b.status === 'Waiting') - Number(a.status === 'Waiting'));
  const snacks = data.snacks.filter((s) => inFilter(s.wizardId));
  const dateLabel = new Date(now).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

  return (
    <>
      <div className="page-head"><div className="grow"><h1>Today</h1><p>{dateLabel} · what needs doing across your wizards</p></div></div>
      <div className="grid today">
        <section className="card">
          <div className="card-head"><h2>Daily assignments</h2><span className="meta">{dailyDone} of {shownWizards.length} done</span></div>
          {shownWizards.map((w) => {
            const s = dailyStatus(w.dailyDoneAt, now);
            return (
              <div key={w.id} className="row">
                <Dot color={wizardColor(w)} />
                <div className="body"><div className="title">{w.name}</div>
                  <div className="sub" style={{ color: s.ready ? '#6EE0D4' : undefined }}>{s.ready ? 'Ready to do' : `Done · ready again in ${formatDuration(s.msLeft)}`}</div></div>
                <button className={`btn small ${s.ready ? 'primary' : ''}`} onClick={() => toggleDaily(w, now)}>{s.ready ? 'Mark done' : 'Undo'}</button>
              </div>
            );
          })}
          {shownWizards.length === 0 && <p className="empty">No wizards yet. Add them in Settings.</p>}
        </section>

        <section className="card">
          <div className="card-head"><h2>Gardens</h2><button className="link-btn" onClick={() => go('gardening')}>See all</button></div>
          {gardens.map(({ g, s }) => (
            <div key={g.id} className="row">
              <Dot color={color(g.wizardId)} />
              <div className="body"><div className="title">{g.name}</div>
                <div className="sub" style={{ color: s.ready ? 'var(--warn)' : undefined }}>
                  {s.final ? 'Elder · fully grown' : s.ready ? `Ready to check · still ${s.stageName}` : `${s.stageName} · ${s.nextName} in ${formatDuration(s.msLeft)}`}
                </div></div>
              {s.ready && <button className="btn small warn" onClick={() => put('gardens', checkGarden(g, Date.now()))}>Checked</button>}
            </div>
          ))}
          {gardens.length === 0 && <p className="empty">No gardens planted.</p>}
        </section>

        <section className="card">
          <div className="card-head"><h2>Pets in training</h2><button className="link-btn" onClick={() => go('pets')}>See all</button></div>
          {training.slice(0, 8).map((p) => (
            <div key={p.id} className="row"><Dot color={color(p.wizardId)} />
              <div className="body"><div className="title">{p.name}</div><div className="sub">{p.goal}</div></div></div>
          ))}
          {training.length === 0 && <p className="empty">No pets marked Training or Energy.</p>}
        </section>

        <section className="card">
          <div className="card-head"><h2>Hatches up next</h2><button className="link-btn" onClick={() => go('hatches')}>See all</button></div>
          {hatches.slice(0, 5).map((h) => (
            <div key={h.id} className="row"><Dot color={color(h.wizardId)} />
              <div className="body"><div className="title">{hatchTitle(h)}</div>{h.goal && <div className="sub">{h.goal}</div>}</div>
              <span className={`pill status-${h.status}`}>{h.status}</span></div>
          ))}
          {hatches.length === 0 && <p className="empty">Nothing planned.</p>}
        </section>

        <section className="card">
          <div className="card-head"><h2>Double pet XP snacks</h2>
            <button className="link-btn" disabled={!wizards.length} onClick={() => setSnack({ id: newId(), wizardId: shownWizards[0]?.id ?? wizards[0].id, name: '', qty: 1 })}>Add</button></div>
          {snacks.map((s) => (
            <div key={s.id} className="row">
              <div className="body"><button className="link-btn" style={{ color: 'var(--text)', fontSize: 15, padding: 0, textAlign: 'left' }} onClick={() => setSnack(s)}>{s.name}</button>
                <div className="sub">{byId.get(s.wizardId)?.name}</div></div>
              <button className="btn small" aria-label={`One fewer ${s.name}`} onClick={() => put('snacks', { ...s, qty: Math.max(0, s.qty - 1) })}>−</button>
              <span style={{ minWidth: 28, textAlign: 'center' }}>×{s.qty}</span>
              <button className="btn small" aria-label={`One more ${s.name}`} onClick={() => put('snacks', { ...s, qty: s.qty + 1 })}>+</button>
            </div>
          ))}
          {snacks.length === 0 && <p className="empty">No snacks tracked.</p>}
        </section>

        {data.routines.map((r) => {
          const p = routineProgress(r);
          return (
            <section key={r.id} className="card">
              <div className="card-head"><h2>{r.name}</h2><span className="meta">{p.done} of {p.total}</span></div>
              <div className="bar"><div style={{ width: `${p.total ? (p.done / p.total) * 100 : 0}%` }} /></div>
              <div className="sub">Next: <span style={{ color: 'var(--text)' }}>{p.next}</span></div>
              <button className="btn small primary" style={{ alignSelf: 'flex-start' }} onClick={() => go('routines')}>Open routine</button>
            </section>
          );
        })}
      </div>
      {snack && <SnackForm snack={snack} wizards={wizards} onClose={() => setSnack(null)} />}
    </>
  );
}
