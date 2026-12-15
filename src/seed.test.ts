import { describe, expect, it } from 'vitest';
import { LocalBackend, type Backend } from './backend';
import { migrationFor } from './migrate';
import { seedData } from './seed';
import { prepareBackend } from './store';
import { COLLECTION_NAMES } from './types';

class MemoryStorage implements Storage {
  private m = new Map<string, string>();
  get length() { return this.m.size; }
  clear() { this.m.clear(); }
  getItem(k: string) { return this.m.get(k) ?? null; }
  key(i: number) { return [...this.m.keys()][i] ?? null; }
  removeItem(k: string) { this.m.delete(k); }
  setItem(k: string, v: string) { this.m.set(k, v); }
}

describe('seed data from the sheet', () => {
  const d = seedData();
  it('has the four wizards and their pets', () => {
    expect(d.wizards.map((w) => w.name)).toEqual(['Balance', 'Storm', 'Fire', 'Myth']);
    expect(d.pets.length).toBe(53);
    expect(d.hatches.length).toBe(14);
    expect(d.cards.find((c) => c.kind === 'checklist')?.steps.length).toBe(9);
    expect(d.cards.find((c) => c.kind === 'counter')?.counts.length).toBe(3);
    expect(d.wizards.map((w) => w.account)).toEqual(['pop9123', 'logerator2', 'logerator3', 'logerator4']);
    expect(d.hatches.map((h) => h.order)).toEqual(d.hatches.map((_, i) => i));
  });
  it('needs no migration', () => {
    expect(migrationFor(d)).toBeNull();
  });
  it('every item belongs to a real wizard and ids are unique', () => {
    const ids = new Set(d.wizards.map((w) => w.id));
    for (const k of ['pets', 'hatches', 'snacks'] as const) {
      for (const item of d[k]) expect(ids.has(item.wizardId)).toBe(true);
    }
    for (const k of COLLECTION_NAMES) {
      const list = d[k] as { id: string }[];
      expect(new Set(list.map((i) => i.id)).size).toBe(list.length);
    }
  });
});

describe('prepareBackend', () => {
  it('loads the sheet data on first run, once', async () => {
    const local = new LocalBackend(new MemoryStorage());
    await prepareBackend(local, local);
    expect(local.read('pets').length).toBe(53);
    await local.remove('pets', 'p-1');
    await prepareBackend(local, local);
    expect(local.read('pets').length).toBe(52);
  });

  it('on first sign-in, copies this device’s data (with edits) to the account', async () => {
    const local = new LocalBackend(new MemoryStorage());
    await prepareBackend(local, local);
    await local.put('gardens', { id: 'g1', wizardId: 'w-storm', name: 'Storm inside', stage: 1, stageStartedAt: 5 });

    // A stand-in for the cloud: another LocalBackend reporting itself as 'cloud'.
    const cloudStore = new LocalBackend(new MemoryStorage());
    const cloud: Backend = Object.assign(Object.create(cloudStore), { kind: 'cloud' as const });
    await prepareBackend(cloud, local);
    expect(cloudStore.read('gardens')).toEqual([{ id: 'g1', wizardId: 'w-storm', name: 'Storm inside', stage: 1, stageStartedAt: 5 }]);
    expect(cloudStore.read('pets').length).toBe(53);
  });
});
