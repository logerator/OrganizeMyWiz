import { useState } from 'react';
import type { View } from '../App';
import { byPriority, formatDuration, hatchAtForTimeLeft, hatchCooldown, hoursMinutesToMs, msToHoursMinutes, newId, nextHatchFor } from '../logic';
import { useStore } from '../store';
import { HATCH_STATUSES, type Hatch, type HatchStatus, type Pet, type Wizard } from '../types';
import { Dot, Modal, PageHead, SectionPill, TimeFields, WizardSelect, wizardColor } from '../ui';
import { PetForm, blankPet } from './Pets';

const NEXT: Record<HatchStatus, HatchStatus> = { Planned: 'Waiting', Waiting: 'Hatched', Hatched: 'Planned' };

export function hatchTitle(h: Hatch): string {
  const a = h.parentA.trim() || '[parent]';
  if (h.parentB.trim()) return `${a} + ${h.parentB.trim()}`;
  return h.kiosk.trim() ? `${a} + kiosk pet` : a;
}

/** Starting, cancelling and timing hatches: shared by the Hatch Planner and Today. */
export function useHatchActions() {
  const { data, put } = useStore();
  return {
    /** Hatch this plan now: it becomes Waiting and the wizard's 24-hour timer starts. */
    start(wizard: Wizard, hatch: Hatch) {
      put('hatches', { ...hatch, status: 'Waiting' });
      put('wizards', { ...wizard, hatchAt: Date.now(), lastHatchId: hatch.id });
    },
    /** Clear the wizard's timer. If the hatch was started here, its plan goes back to Planned. */
    cancel(wizard: Wizard) {
      const last = data.hatches.find((h) => h.id === wizard.lastHatchId);
      if (last && last.status === 'Waiting') put('hatches', { ...last, status: 'Planned' });
      put('wizards', { ...wizard, hatchAt: null, lastHatchId: null });
    },
    /** Set how long until the wizard can hatch again (0 = ready now). */
    setTimeLeft(wizard: Wizard, msLeft: number) {
      put('wizards', { ...wizard, hatchAt: hatchAtForTimeLeft(msLeft, Date.now()) });
    },
    markHatched(hatch: Hatch) {
      put('hatches', { ...hatch, status: 'Hatched' });
    },
  };
}

function HatchForm({ hatch, wizards, onClose }: { hatch: Hatch; wizards: Wizard[]; onClose: () => void }) {
  const { put, remove, data } = useStore();
  const [draft, setDraft] = useState(hatch);
  const isNew = !data.hatches.some((h) => h.id === hatch.id);
  const set = <K extends keyof Hatch>(k: K, v: Hatch[K]) => setDraft((d) => ({ ...d, [k]: v }));
  return (
    <Modal
      title={isNew ? 'New hatch plan' : 'Edit hatch plan'}
      onClose={onClose}
      onSubmit={() => put('hatches', draft)}
      onDelete={isNew ? undefined : () => remove('hatches', hatch.id)}
    >
      <label className="field">Wizard<WizardSelect wizards={wizards} value={draft.wizardId} onChange={(v) => set('wizardId', v)} /></label>
      <div className="fields-2">
        <label className="field">Parent A<input value={draft.parentA} onChange={(e) => set('parentA', e.target.value)} autoFocus /></label>
        <label className="field">Parent B<input value={draft.parentB} onChange={(e) => set('parentB', e.target.value)} placeholder="Leave empty for a kiosk hatch" /></label>
      </div>
      <label className="field">Kiosk pet<input value={draft.kiosk} onChange={(e) => set('kiosk', e.target.value)} placeholder="Optional" /></label>
      <label className="field">Goal<input value={draft.goal} onChange={(e) => set('goal', e.target.value)} placeholder="e.g. Deckathalon pet, summit variant" /></label>
      <label className="field">Status
        <select value={draft.status} onChange={(e) => set('status', e.target.value as HatchStatus)}>
          {HATCH_STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </label>
    </Modal>
  );
}

function SlotCard({ wizard, next, now }: { wizard: Wizard; next: Hatch | undefined; now: number }) {
  const actions = useHatchActions();
  const [edit, setEdit] = useState<{ hours: string; minutes: string } | null>(null);
  const cd = hatchCooldown(wizard.hatchAt, now);
  const can = cd.ready && !!next;
  const openEdit = () => {
    const t = msToHoursMinutes(cd.msLeft);
    setEdit(edit ? null : { hours: String(t.hours), minutes: String(t.minutes) });
  };
  return (
    <article className={`card slot ${can ? 'go' : ''}`}>
      <div className="slot-head">
        <Dot color={wizardColor(wizard)} size={12} />
        <span className="slot-name">{wizard.name}</span>
        <span className="slot-acct">{wizard.account}</span>
      </div>
      <div className={`slot-status ${cd.ready ? 'ok' : ''}`}>{cd.ready ? 'Ready to hatch' : `Next hatch in ${formatDuration(cd.msLeft)}`}</div>
      <div className="slot-next">{next ? `Up next: ${hatchTitle(next)}` : 'Nothing planned for this wizard.'}</div>
      <button className={`btn block ${can ? 'primary' : ''}`} disabled={!can} onClick={() => next && actions.start(wizard, next)}>
        {can ? 'Start this hatch' : cd.ready ? 'Nothing to hatch' : 'On cooldown'}
      </button>
      <div className="link-row">
        <button className="link-btn" onClick={openEdit} aria-expanded={!!edit}>{edit ? 'Close' : 'Set time'}</button>
        {!cd.ready && <button className="link-btn" onClick={() => { actions.cancel(wizard); setEdit(null); }}>Cancel hatch</button>}
      </div>
      {edit && (
        <div className="panel">
          <div className="label">Time until next hatch</div>
          <TimeFields hours={edit.hours} minutes={edit.minutes}
            onHours={(hours) => setEdit({ ...edit, hours })} onMinutes={(minutes) => setEdit({ ...edit, minutes })} />
          <div className="sub">Use this if you hatched in game without starting it here.</div>
          <div className="row wrap">
            <button className="btn small primary" onClick={() => { actions.setTimeLeft(wizard, hoursMinutesToMs(edit.hours, edit.minutes)); setEdit(null); }}>Save</button>
            <button className="btn small" onClick={() => { actions.setTimeLeft(wizard, 0); setEdit(null); }}>Ready now</button>
          </div>
        </div>
      )}
    </article>
  );
}

export function HatchesPage({ view }: { view: View }) {
  const { wizards, shownWizards, inFilter, now } = view;
  const { data, put } = useStore();
  const [editing, setEditing] = useState<Hatch | null>(null);
  const [baby, setBaby] = useState<Pet | null>(null);
  const byId = new Map(wizards.map((w) => [w.id, w]));

  const ordered = byPriority(data.hatches.filter((h) => inFilter(h.wizardId)));
  const live = ordered.filter((h) => h.status !== 'Hatched');
  const hatched = ordered.filter((h) => h.status === 'Hatched');
  const upNext = new Set(shownWizards.map((w) => nextHatchFor(data.hatches, w.id)?.id).filter(Boolean));
  const defaultWizard = shownWizards[0]?.id ?? wizards[0]?.id ?? '';
  const topOrder = Math.max(-1, ...data.hatches.map((h) => h.order ?? -1));

  /** Swap a plan with its neighbour in the list as shown. */
  const move = (i: number, dir: -1 | 1) => {
    const a = live[i], b = live[i + dir];
    if (!a || !b) return;
    const oa = a.order ?? topOrder + 1, ob = b.order ?? topOrder + 2;
    put('hatches', { ...a, order: ob });
    put('hatches', { ...b, order: oa === ob ? ob + dir : oa });
  };

  return (
    <>
      <PageHead title="Hatch Planner" intro="Each wizard can hatch once every 24 hours. Put your plans in order and the top one for each wizard is up next." />

      <SectionPill>Hatch Slots</SectionPill>
      {shownWizards.length === 0 ? <p className="empty center">No wizards yet. Add one on the Wizards tab.</p> : (
        <div className="grid slots">
          {shownWizards.map((w) => <SlotCard key={w.id} wizard={w} next={nextHatchFor(data.hatches, w.id)} now={now} />)}
        </div>
      )}

      <div className="section-row">
        <SectionPill>Priority List</SectionPill>
        <button className="btn primary" disabled={!wizards.length}
          onClick={() => setEditing({ id: newId(), wizardId: defaultWizard, parentA: '', parentB: '', kiosk: '', goal: '', status: 'Planned', order: topOrder + 1 })}>
          New Hatch Plan
        </button>
      </div>
      {live.length === 0 ? <p className="empty center">No hatch plans yet.</p> : (
        <ol className="queue">
          {live.map((h, i) => {
            const w = byId.get(h.wizardId);
            const up = upNext.has(h.id);
            const detail = [h.kiosk && `Kiosk: ${h.kiosk}`, h.goal && `Goal: ${h.goal}`].filter(Boolean).join(' · ') || 'No goal set';
            return (
              <li key={h.id} className={up ? 'up' : ''}>
                <span className="rank">{i + 1}</span>
                <div className="q-body">
                  <div className="q-title">
                    <button className="title-btn" onClick={() => setEditing(h)} aria-label={`Edit ${hatchTitle(h)}`}>{hatchTitle(h)}</button>
                    {up && <span className="badge">Up next</span>}
                  </div>
                  <div className="q-sub"><Dot color={wizardColor(w)} size={9} />{w?.name ?? 'No wizard'} · {detail}</div>
                </div>
                <button className={`pill status-${h.status}`} onClick={() => put('hatches', { ...h, status: NEXT[h.status] })} aria-label={`Status: ${h.status}. Click to change.`}>{h.status}</button>
                <div className="arrows">
                  <button className="btn icon" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
                  <button className="btn icon" aria-label="Move down" disabled={i === live.length - 1} onClick={() => move(i, 1)}>↓</button>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {hatched.length > 0 && (
        <>
          <SectionPill>Hatched</SectionPill>
          <div className="grid wide">
            {hatched.map((h) => (
              <article key={h.id} className="card">
                <div className="card-title">{hatchTitle(h)}</div>
                <div className="owner"><Dot color={wizardColor(byId.get(h.wizardId))} />{byId.get(h.wizardId)?.name}{h.goal && ` · ${h.goal}`}</div>
                <div className="link-row">
                  <button className="link-btn" onClick={() => setBaby(blankPet(h.wizardId, { goal: h.goal, notes: `Hatched from ${hatchTitle(h)}` }))}>Add baby to pets</button>
                  <button className="link-btn" onClick={() => setEditing(h)}>Edit</button>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
      {editing && <HatchForm hatch={editing} wizards={wizards} onClose={() => setEditing(null)} />}
      {baby && <PetForm pet={baby} wizards={wizards} onClose={() => setBaby(null)} />}
    </>
  );
}
