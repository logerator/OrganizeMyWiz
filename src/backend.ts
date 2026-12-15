import type { AllData, CollectionName, Collections } from './types';
import { COLLECTION_NAMES } from './types';

type Item = { id: string };
export type Listener<T> = (items: T[]) => void;

/** Where the app's data lives: on this device, or in the signed-in person's cloud account. */
export interface Backend {
  readonly kind: 'local' | 'cloud';
  subscribe<K extends CollectionName>(name: K, listener: Listener<Collections[K]>): () => void;
  put<K extends CollectionName>(name: K, item: Collections[K]): Promise<void>;
  putMany<K extends CollectionName>(name: K, items: Collections[K][]): Promise<void>;
  remove(name: CollectionName, id: string): Promise<void>;
  isSeeded(): Promise<boolean>;
  markSeeded(): Promise<void>;
}

const PREFIX = 'omw:v1:';

/** Keeps everything in this browser's localStorage. */
export class LocalBackend implements Backend {
  readonly kind = 'local' as const;
  private listeners = new Map<CollectionName, Set<Listener<Item>>>();

  constructor(private storage: Storage = window.localStorage) {
    if (typeof window !== 'undefined') {
      // Keep other open tabs of the app in step.
      window.addEventListener('storage', (e) => {
        if (!e.key?.startsWith(PREFIX)) return;
        const name = e.key.slice(PREFIX.length) as CollectionName;
        if (COLLECTION_NAMES.includes(name)) this.emit(name);
      });
    }
  }

  read<K extends CollectionName>(name: K): Collections[K][] {
    try {
      const raw = this.storage.getItem(PREFIX + name);
      return raw ? (JSON.parse(raw) as Collections[K][]) : [];
    } catch {
      return [];
    }
  }

  readAll(): AllData {
    const out = {} as AllData;
    for (const name of COLLECTION_NAMES) (out as Record<string, unknown>)[name] = this.read(name);
    return out;
  }

  private write(name: CollectionName, items: Item[]) {
    this.storage.setItem(PREFIX + name, JSON.stringify(items));
    this.emit(name);
  }

  private emit(name: CollectionName) {
    const items = this.read(name);
    this.listeners.get(name)?.forEach((l) => l(items));
  }

  subscribe<K extends CollectionName>(name: K, listener: Listener<Collections[K]>) {
    let set = this.listeners.get(name);
    if (!set) this.listeners.set(name, (set = new Set()));
    set.add(listener as Listener<Item>);
    listener(this.read(name));
    return () => set!.delete(listener as Listener<Item>);
  }

  async put<K extends CollectionName>(name: K, item: Collections[K]) {
    await this.putMany(name, [item]);
  }

  async putMany<K extends CollectionName>(name: K, items: Collections[K][]) {
    const byId = new Map(this.read(name).map((i) => [i.id, i as Item]));
    for (const item of items) byId.set(item.id, item);
    this.write(name, [...byId.values()]);
  }

  async remove(name: CollectionName, id: string) {
    this.write(name, (this.read(name) as Item[]).filter((i) => i.id !== id));
  }

  async isSeeded() {
    return this.storage.getItem(PREFIX + 'seeded') === '1';
  }

  async markSeeded() {
    this.storage.setItem(PREFIX + 'seeded', '1');
  }
}
