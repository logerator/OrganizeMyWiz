import { useState } from 'react';
import { newId } from '../logic';
import { useStore } from '../store';
import { PET_ROLES, type Pet, type PetRole, type Wizard } from '../types';
import { Modal, Owner, PageHead, SearchIcon, WizardSelect } from '../ui';

export function PetForm({ pet, wizards, onClose }: { pet: Pet; wizards: Wizard[]; onClose: () => void }) {
  const { put, remove, data } = useStore();
  const [draft, setDraft] = useState(pet);
  const isNew = !data.pets.some((p) => p.id === pet.id);
  const set = <K extends keyof Pet>(k: K, v: Pet[K]) => setDraft((d) => ({ ...d, [k]: v }));
  return (
    <Modal
      title={isNew ? 'Add pet' : 'Edit pet'}
      onClose={onClose}
      onSubmit={() => put('pets', { ...draft, name: draft.name.trim() || 'Unnamed pet' })}
      onDelete={isNew ? undefined : () => remove('pets', pet.id)}
    >
      <label className="field">Name<input value={draft.name} onChange={(e) => set('name', e.target.value)} autoFocus required /></label>
      <div className="fields-2">
        <label className="field">Wizard<WizardSelect wizards={wizards} value={draft.wizardId} onChange={(v) => set('wizardId', v)} /></label>
        <label className="field">Role
          <select value={draft.role} onChange={(e) => set('role', e.target.value as PetRole)}>
            {PET_ROLES.map((r) => <option key={r}>{r}</option>)}
          </select>
        </label>
      </div>
      <label className="field">Goal or stage<input value={draft.goal} onChange={(e) => set('goal', e.target.value)} placeholder="e.g. Training to Mega, Epic base" /></label>
      <label className="field">Talents<input value={draft.talents} onChange={(e) => set('talents', e.target.value)} placeholder="e.g. Dealer, Giver, Mighty" /></label>
      <label className="field">Notes<textarea value={draft.notes} onChange={(e) => set('notes', e.target.value)} /></label>
    </Modal>
  );
}

export function blankPet(wizardId: string, extra: Partial<Pet> = {}): Pet {
  return { id: newId(), wizardId, name: '', role: 'Base', goal: '', talents: '', notes: '', ...extra };
}

export function PetsPage({ wizards, inFilter }: { wizards: Wizard[]; inFilter: (wizardId: string) => boolean }) {
  const { data } = useStore();
  const [role, setRole] = useState<'All' | PetRole>('All');
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<Pet | null>(null);
  const byId = new Map(wizards.map((w) => [w.id, w]));
  const order = new Map(wizards.map((w, i) => [w.id, i]));

  const inWiz = data.pets.filter((p) => inFilter(p.wizardId));
  const q = query.trim().toLowerCase();
  const shown = inWiz
    .filter((p) => (role === 'All' || p.role === role) && [p.name, p.goal, p.talents, p.notes].join(' ').toLowerCase().includes(q))
    .sort((a, b) => (order.get(a.wizardId) ?? 99) - (order.get(b.wizardId) ?? 99) || a.name.localeCompare(b.name));
  const defaultWizard = wizards.find((w) => inFilter(w.id))?.id ?? wizards[0]?.id ?? '';

  return (
    <>
      <PageHead title="Pets" intro={`${shown.length} shown`}>
        <label className="search">
          <SearchIcon />
          <span className="sr-only">Search pets</span>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search pets" />
        </label>
        <button className="btn primary" onClick={() => setEditing(blankPet(defaultWizard))} disabled={!wizards.length}>Add pet</button>
      </PageHead>
      <div className="chips" role="group" aria-label="Filter by role">
        {(['All', ...PET_ROLES] as const).map((r) => {
          const n = r === 'All' ? inWiz.length : inWiz.filter((p) => p.role === r).length;
          if (r !== 'All' && n === 0 && role !== r) return null;
          return (
            <button key={r} className="chip" aria-pressed={role === r} onClick={() => setRole(r)}>
              {r} <span className="n">{n}</span>
            </button>
          );
        })}
      </div>
      {shown.length === 0 ? (
        <p className="empty">No pets match. Try another wizard, role or search.</p>
      ) : (
        <div className="grid">
          {shown.map((p) => (
            <button key={p.id} className="card" style={{ textAlign: 'left', cursor: 'pointer' }} onClick={() => setEditing(p)} aria-label={`Edit ${p.name}`}>
              <div className="card-head" style={{ alignItems: 'flex-start', width: '100%' }}>
                <span className="card-title">{p.name}</span>
                <span className={`pill role-${p.role}`}>{p.role}</span>
              </div>
              {p.goal && <span className="text-2">{p.goal}</span>}
              {p.talents && <span className="sub">Talents: {p.talents}</span>}
              {p.notes && <span className="sub">{p.notes}</span>}
              <span style={{ marginTop: 'auto' }}><Owner wizard={byId.get(p.wizardId)} /></span>
            </button>
          ))}
        </div>
      )}
      {editing && <PetForm pet={editing} wizards={wizards} onClose={() => setEditing(null)} />}
    </>
  );
}
