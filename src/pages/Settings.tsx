import { useRef, useState } from 'react';
import { firebaseEnabled, signInWithGoogle, signOutUser } from '../firebase';
import { useStore } from '../store';
import { COLLECTION_NAMES, type AllData } from '../types';
import { PageHead } from '../ui';

export function SettingsPage() {
  const { data, user, syncMode, importAll } = useStore();
  const [message, setMessage] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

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
      <PageHead title="Settings" intro="Syncing and backups. Wizards and accounts are on the Wizards tab." />

      <section className="card settings">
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

      <section className="card settings">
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

    </>
  );
}
