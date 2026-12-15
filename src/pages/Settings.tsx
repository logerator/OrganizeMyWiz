import { useRef, useState } from 'react';
import { newId } from '../logic';
import { firebaseEnabled, signInWithGoogle, signOutUser } from '../firebase';
import { useStore } from '../store';
import { COLLECTION_NAMES, SCHOOLS, type AllData, type School, type Wizard } from '../types';
import { Dot, Modal, PageHead, wizardColor } from '../ui';

function WizardForm({ wizard, onClose }: { wizard: Wizard; onClose: () => void }) {
  const { put, removeWizard, data } = useStore();
  const [draft, setDraft] = useState(wizard);
  const isNew = !data.wizards.some((w) => w.id === wizard.id);
  const owned = ['pets', 'hatches', 'gardens', 'snacks'] as const;
  const count = owned.reduce((n, k) => n + data[k].filter((x) => x.wizardId === wizard.id).length, 0);
  return (
    <Modal title={isNew ? 'Add wizard' : 'Edit wizard'} onClose={onClose}
      onSubmit={() => put('wizards', { ...draft, name: draft.name.trim() || draft.school })}
      onDelete={isNew ? undefined : () => {
        if (window.confirm(count ? `Delete ${wizard.name} and the ${count} pets, hatch plans, gardens and snacks that belong to them?` : `Delete ${wizard.name}?`)) removeWizard(wizard.id);
      }}>
      <label className="field">Wizard name<input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} autoFocus required /></label>
      <div className="fields-2">
        <label className="field">School
          <select value={draft.school} onChange={(e) => setDraft({ ...draft, school: e.target.value as School })}>
            {SCHOOLS.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label className="field">Account<input value={draft.account} onChange={(e) => setDraft({ ...draft, account: e.target.value })} placeholder="Game account name" /></label>
      </div>
    </Modal>
  );
}

export function SettingsPage({ wizards }: { wizards: Wizard[] }) {
  const { data, user, syncMode, importAll, put } = useStore();
  const [editing, setEditing] = useState<Wizard | null>(null);
  const [message, setMessage] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const move = (i: number, dir: -1 | 1) => {
    const other = wizards[i + dir];
    if (!other) return;
    put('wizards', { ...wizards[i], order: other.order });
    put('wizards', { ...other, order: wizards[i].order });
  };

  const exportData = () => {
    const blob = new Blob([JSON.stringify({ app: 'OrganizeMyWiz', version: 1, exportedAt: new Date().toISOString(), data }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `organizemywiz-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importData = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text());
      const incoming = (parsed.data ?? parsed) as Partial<AllData>;
      if (!COLLECTION_NAMES.some((k) => Array.isArray(incoming[k]))) throw new Error('This file is not an OrganizeMyWiz backup.');
      await importAll(incoming as AllData);
      setMessage('Backup loaded. Items with the same id were replaced; nothing was deleted.');
    } catch (e) {
      setMessage(`Could not load that file: ${(e as Error).message}`);
    }
  };

  return (
    <>
      <PageHead title="Settings" />

      <section className="card" style={{ maxWidth: 720 }}>
        <div className="card-head"><h2>Wizards</h2><button className="btn small primary" onClick={() => setEditing({ id: newId(), name: '', school: 'Balance', account: '', order: wizards.length ? Math.max(...wizards.map((w) => w.order)) + 1 : 0, dailyDoneAt: null })}>Add wizard</button></div>
        {wizards.map((w, i) => (
          <div key={w.id} className="row">
            <Dot color={wizardColor(w)} />
            <div className="body"><div className="title">{w.name}</div><div className="sub">{w.school} · {w.account || 'no account name'}</div></div>
            <button className="btn small" aria-label={`Move ${w.name} up`} disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
            <button className="btn small" aria-label={`Move ${w.name} down`} disabled={i === wizards.length - 1} onClick={() => move(i, 1)}>↓</button>
            <button className="btn small" onClick={() => setEditing(w)}>Edit</button>
          </div>
        ))}
        {wizards.length === 0 && <p className="empty">No wizards yet.</p>}
      </section>

      <section className="card" style={{ maxWidth: 720 }}>
        <h2>Sync between devices</h2>
        {!firebaseEnabled ? (
          <p className="text-2">Syncing isn't set up yet, so your data is saved only on this device. To sync your phone and PC, connect a Firebase project (see the README), then sign in here with Google.</p>
        ) : user ? (
          <div className="sync">
            <p className="text-2" style={{ flex: '1 1 260px' }}>Signed in as {user.email ?? user.displayName}. Your data syncs to every device where you sign in.</p>
            <button className="btn small" onClick={() => signOutUser()}>Sign out</button>
          </div>
        ) : (
          <div className="sync">
            <p className="text-2" style={{ flex: '1 1 260px' }}>Saved on this device only. Sign in to sync with your other devices. The first time, this device's data is copied into your account.</p>
            <button className="btn primary" onClick={() => signInWithGoogle().catch((e) => setMessage(`Sign-in failed: ${(e as Error).message}`))}>Sign in with Google</button>
          </div>
        )}
        <p className="sub">Now saving to: {syncMode === 'cloud' ? 'your account (synced)' : 'this device'}</p>
      </section>

      <section className="card" style={{ maxWidth: 720 }}>
        <h2>Backup</h2>
        <p className="text-2">Download everything as a file, or load a backup file back in.</p>
        <div className="row" style={{ flexWrap: 'wrap' }}>
          <button className="btn small" onClick={exportData}>Download backup</button>
          <button className="btn small" onClick={() => fileRef.current?.click()}>Load backup</button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" tabIndex={-1}
            onChange={(e) => { const f = e.target.files?.[0]; if (f) importData(f); e.target.value = ''; }} />
        </div>
        {message && <p className="sub" role="status">{message}</p>}
      </section>

      {editing && <WizardForm wizard={editing} onClose={() => setEditing(null)} />}
    </>
  );
}
