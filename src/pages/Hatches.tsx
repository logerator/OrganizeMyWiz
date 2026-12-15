import { useState } from 'react';
import { newId } from '../logic';
import { useStore } from '../store';
import { HATCH_STATUSES, type Hatch, type HatchStatus, type Pet, type Wizard } from '../types';
import { Modal, Owner, PageHead, WizardSelect } from '../ui';
import { PetForm, blankPet } from './Pets';

const NEXT: Record<HatchStatus, HatchStatus> = { Planned: 'Waiting', Waiting: 'Hatched', Hatched: 'Planned' };

export function hatchTitle(h: Hatch): string {
  const a = h.parentA.trim() || '[parent]';
  if (h.parentB.trim()) return `${a} + ${h.parentB.trim()}`;
  return h.kiosk.trim() ? `${a} + kiosk pet` : a;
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

export function HatchesPage({ wizards, inFilter }: { wizards: Wizard[]; inFilter: (wizardId: string) => boolean }) {
  const { data, put } = useStore();
  const [editing, setEditing] = useState<Hatch | null>(null);
  const [baby, setBaby] = useState<Pet | null>(null);
  const byId = new Map(wizards.map((w) => [w.id, w]));
  const rank: Record<HatchStatus, number> = { Waiting: 0, Planned: 1, Hatched: 2 };
  const shown = data.hatches.filter((h) => inFilter(h.wizardId)).sort((a, b) => rank[a.status] - rank[b.status]);
  const defaultWizard = wizards.find((w) => inFilter(w.id))?.id ?? wizards[0]?.id ?? '';

  return (
    <>
      <PageHead title="Hatch planner" intro="Parent + parent (+ kiosk pet) and what you want out of it. Click a status to move it along.">
        <button className="btn primary" disabled={!wizards.length} onClick={() => setEditing({ id: newId(), wizardId: defaultWizard, parentA: '', parentB: '', kiosk: '', goal: '', status: 'Planned' })}>New hatch plan</button>
      </PageHead>
      {shown.length === 0 ? <p className="empty">No hatch plans yet.</p> : (
        <div className="grid wide">
          {shown.map((h) => (
            <article key={h.id} className="card">
              <div className="card-head" style={{ alignItems: 'center' }}>
                <Owner wizard={byId.get(h.wizardId)} />
                <button className={`pill status-${h.status}`} onClick={() => put('hatches', { ...h, status: NEXT[h.status] })} aria-label={`Status: ${h.status}. Click to change.`}>
                  {h.status}
                </button>
              </div>
              <div className="card-title">{hatchTitle(h)}</div>
              {h.kiosk && <div className="text-2">Kiosk pet: {h.kiosk}</div>}
              {h.goal && <div className="sub">Goal: {h.goal}</div>}
              <div className="row" style={{ marginTop: 'auto' }}>
                <button className="link-btn" onClick={() => setEditing(h)}>Edit</button>
                {h.status === 'Hatched' && (
                  <button className="link-btn" onClick={() => setBaby(blankPet(h.wizardId, { goal: h.goal, notes: `Hatched from ${hatchTitle(h)}` }))}>Add baby to pets</button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
      {editing && <HatchForm hatch={editing} wizards={wizards} onClose={() => setEditing(null)} />}
      {baby && <PetForm pet={baby} wizards={wizards} onClose={() => setBaby(null)} />}
    </>
  );
}
