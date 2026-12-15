import { useState } from 'react';
import type { View } from '../App';
import { accountName, newId } from '../logic';
import { useStore } from '../store';
import { SCHOOLS, type School, type Wizard } from '../types';
import { Modal, PageHead, useField, wizardColor } from '../ui';

function WizardCard({ wizard }: { wizard: Wizard }) {
  const { put, removeWizard, data } = useStore();
  const save = (patch: Partial<Wizard>) => put('wizards', { ...wizard, ...patch });
  const name = useField(wizard.name, (v) => (v.trim() ? save({ name: v.trim() }) : name.onChange({ target: { value: wizard.name } })));
  const level = useField(wizard.level ?? '', (v) => save({ level: v.trim() }));
  const info = useField(wizard.info ?? '', (v) => save({ info: v }));
  const account = useField(wizard.account, (v) => (v.trim() ? save({ account: v.trim() }) : account.onChange({ target: { value: wizard.account } })));
  const enter = (e: React.KeyboardEvent<HTMLInputElement>) => e.key === 'Enter' && e.currentTarget.blur();
  const owned = (['pets', 'hatches', 'gardens'] as const).reduce((n, k) => n + data[k].filter((x) => x.wizardId === wizard.id).length, 0);
  const del = () => {
    const msg = owned ? `Delete ${wizard.name} and the ${owned} pets, hatch plans and gardens that belong to them?` : `Delete ${wizard.name}?`;
    if (window.confirm(msg)) removeWizard(wizard.id);
  };
  return (
    <article className="card wizard" style={{ borderTopColor: wizardColor(wizard) }}>
      <div className="row">
        <span className="crest" style={{ background: wizardColor(wizard) }} aria-hidden="true">{(wizard.name.trim() || wizard.school).charAt(0).toUpperCase()}</span>
        <input className="name-input" aria-label="Wizard name" placeholder="Wizard name" {...name} onKeyDown={enter} />
      </div>
      <div className="row wrap top">
        <label className="field small">Level
          <input type="number" inputMode="numeric" min={1} max={200} placeholder="?" {...level} onKeyDown={enter} style={{ width: 90 }} />
        </label>
        <label className="field small">School
          <select value={wizard.school} onChange={(e) => save({ school: e.target.value as School })}>
            {SCHOOLS.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label className="field small grow">Account
          <input {...account} onKeyDown={enter} list="omw-accounts" />
        </label>
      </div>
      <label className="field small">Info
        <textarea rows={3} placeholder="Gear, goals, where they are in the story..." {...info} />
      </label>
      <button className="link-btn start danger" onClick={del}>Delete wizard</button>
    </article>
  );
}

function NewWizard({ wizard, onClose }: { wizard: Wizard; onClose: () => void }) {
  const { put } = useStore();
  const [draft, setDraft] = useState(wizard);
  return (
    <Modal title="Add wizard" submitLabel="Add" onClose={onClose}
      onSubmit={() => put('wizards', { ...draft, name: draft.name.trim() || draft.school, account: draft.account.trim() || 'No account', level: (draft.level ?? '').trim() })}>
      <label className="field">Wizard name<input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} autoFocus required /></label>
      <div className="fields-2">
        <label className="field">School
          <select value={draft.school} onChange={(e) => setDraft({ ...draft, school: e.target.value as School })}>
            {SCHOOLS.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label className="field">Level<input type="number" inputMode="numeric" min={1} max={200} value={draft.level ?? ''} onChange={(e) => setDraft({ ...draft, level: e.target.value })} /></label>
      </div>
      <label className="field">Account<input value={draft.account} onChange={(e) => setDraft({ ...draft, account: e.target.value })} list="omw-accounts" placeholder="Game account name" required /></label>
    </Modal>
  );
}

export function WizardsPage({ view, accounts }: { view: View; accounts: string[] }) {
  const { wizards } = view;
  const [adding, setAdding] = useState<Wizard | null>(null);
  const allAccounts = [...new Set(wizards.map(accountName))];
  const blank = (account: string): Wizard => ({
    id: newId(), name: '', school: 'Fire', account, level: '', info: '', dailyDoneAt: null, hatchAt: null, lastHatchId: null,
    order: wizards.length ? Math.max(...wizards.map((w) => w.order)) + 1 : 0,
  });
  return (
    <>
      <PageHead title="Wizards" intro="Every wizard, grouped by account. One account can hold several wizards.">
        <button className="btn primary" onClick={() => setAdding(blank(''))}>Add Wizard or Account</button>
      </PageHead>
      <datalist id="omw-accounts">{allAccounts.map((a) => <option key={a} value={a} />)}</datalist>
      {accounts.length === 0 && <p className="empty center">No wizards yet.</p>}
      {accounts.map((a) => {
        const list = wizards.filter((w) => accountName(w) === a);
        return (
          <section key={a} className="account">
            <div className="section-row left">
              <h2 className="section-pill">{a}</h2>
              <span className="sub strong">{list.length} wizard{list.length === 1 ? '' : 's'}</span>
              <button className="btn small primary push" onClick={() => setAdding(blank(a))}>Add Wizard</button>
            </div>
            <div className="grid wide">{list.map((w) => <WizardCard key={w.id} wizard={w} />)}</div>
          </section>
        );
      })}
      {adding && <NewWizard wizard={adding} onClose={() => setAdding(null)} />}
    </>
  );
}
