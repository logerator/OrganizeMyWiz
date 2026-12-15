import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { User } from 'firebase/auth';
import { LocalBackend, type Backend } from './backend';
import { CloudBackend, firebaseEnabled, watchUser } from './firebase';
import { migrationFor } from './migrate';
import { seedData } from './seed';
import { COLLECTION_NAMES, type AllData, type CollectionName, type Collections } from './types';

const emptyData = (): AllData => ({ wizards: [], pets: [], hatches: [], gardens: [], cards: [], routines: [], snacks: [] });

/** On first use, fill a backend with the sheet's data, or (on first sign-in) with this device's data. */
export async function prepareBackend(backend: Backend, local: LocalBackend): Promise<void> {
  if (await backend.isSeeded()) return;
  const source = backend.kind === 'cloud' && (await local.isSeeded()) ? local.readAll() : seedData();
  for (const name of COLLECTION_NAMES) {
    const items = source[name] as Collections[typeof name][];
    if (items.length) await backend.putMany(name, items);
  }
  await backend.markSeeded();
}

interface Store {
  data: AllData;
  ready: boolean;
  user: User | null;
  syncMode: 'local' | 'cloud';
  error: string | null;
  put<K extends CollectionName>(name: K, item: Collections[K]): void;
  remove(name: CollectionName, id: string): void;
  removeWizard(id: string): void;
  importAll(data: AllData): Promise<void>;
}

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const local = useMemo(() => new LocalBackend(), []);
  const [user, setUser] = useState<User | null>(null);
  const [authKnown, setAuthKnown] = useState(!firebaseEnabled);
  const [backend, setBackend] = useState<Backend | null>(null);
  const [data, setData] = useState<AllData>(emptyData);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!firebaseEnabled) return;
    return watchUser((u) => {
      setUser(u);
      setAuthKnown(true);
    });
  }, []);

  useEffect(() => {
    if (!authKnown) return;
    setBackend(user ? new CloudBackend(user.uid) : local);
  }, [authKnown, user, local]);

  useEffect(() => {
    if (!backend) return;
    let cancelled = false;
    const unsubs: (() => void)[] = [];
    setReady(false);
    setData(emptyData());
    prepareBackend(backend, local)
      .catch((e) => setError(`Could not load your data: ${(e as Error).message}`))
      .finally(() => {
        if (cancelled) return;
        const seen = new Set<CollectionName>();
        for (const name of COLLECTION_NAMES) {
          unsubs.push(
            backend.subscribe(name, (items) => {
              setData((d) => ({ ...d, [name]: items }));
              seen.add(name);
              if (seen.size === COLLECTION_NAMES.length) setReady(true);
            }),
          );
        }
      });
    return () => {
      cancelled = true;
      unsubs.forEach((u) => u());
    };
  }, [backend, local]);

  const fail = useCallback((e: unknown) => setError(`Could not save: ${(e as Error).message}`), []);

  // Bring data saved by an older version up to date, once it has all loaded.
  const migrating = useRef(false);
  useEffect(() => {
    if (!ready || !backend || migrating.current) return;
    const m = migrationFor(data);
    if (!m) return;
    migrating.current = true;
    (async () => {
      for (const name of COLLECTION_NAMES) {
        const items = m.put[name] as Collections[typeof name][] | undefined;
        if (items?.length) await backend.putMany(name, items);
      }
      for (const name of COLLECTION_NAMES) {
        for (const id of m.remove[name] ?? []) await backend.remove(name, id);
      }
    })().catch(fail).finally(() => { migrating.current = false; });
  }, [ready, backend, data, fail]);

  const store = useMemo<Store>(() => ({
    data,
    ready,
    user,
    syncMode: backend?.kind ?? 'local',
    error,
    put: (name, item) => { backend?.put(name, item).catch(fail); },
    remove: (name, id) => { backend?.remove(name, id).catch(fail); },
    removeWizard: (id) => {
      if (!backend) return;
      for (const name of ['pets', 'hatches', 'gardens', 'snacks'] as const) {
        for (const item of data[name]) if (item.wizardId === id) backend.remove(name, item.id).catch(fail);
      }
      backend.remove('wizards', id).catch(fail);
    },
    importAll: async (incoming) => {
      if (!backend) return;
      for (const name of COLLECTION_NAMES) {
        const items = (incoming[name] ?? []) as Collections[typeof name][];
        if (items.length) await backend.putMany(name, items);
      }
    },
  }), [data, ready, user, backend, error, fail]);

  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const s = useContext(StoreContext);
  if (!s) throw new Error('useStore outside StoreProvider');
  return s;
}

/** Re-renders every `ms` so countdowns stay current. */
export function useNow(ms = 30000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    const onVisible = () => document.visibilityState === 'visible' && setNow(Date.now());
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [ms]);
  return now;
}

/** A small per-device setting kept in localStorage (such as the wizard filter). */
export function useDevicePref<T extends string>(key: string, initial: T): [T, (v: T) => void] {
  const [value, setValue] = useState<T>(() => (localStorage.getItem('omw:pref:' + key) as T) ?? initial);
  const set = useCallback((v: T) => {
    localStorage.setItem('omw:pref:' + key, v);
    setValue(v);
  }, [key]);
  return [value, set];
}
