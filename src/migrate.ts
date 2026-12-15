import type { AllData, Hatch, InfoCard, Wizard } from './types';

export interface Migration {
  put: Partial<{ [K in keyof AllData]: AllData[K] }>;
  remove: Partial<{ [K in keyof AllData]: string[] }>;
}

/**
 * Brings data saved by the first version of the app up to date. It returns nothing to do
 * once every wizard has the newer fields, so it runs once per set of data.
 * - wizards gain level and info; the Balance wizard's account becomes Account 1
 * - hatch plans gain a place in the priority list
 * - routines become checklist cards and pet snacks become one counter card on the Info tab
 */
export function migrationFor(data: AllData): Migration | null {
  const old = data.wizards.some((w) => w.info === undefined || w.level === undefined);
  const legacy = data.routines.length > 0 || data.snacks.length > 0;
  const unordered = data.hatches.some((h) => h.order === undefined);
  if (!old && !legacy && !unordered) return null;

  const put: Migration['put'] = {};
  const remove: Migration['remove'] = {};

  if (old) {
    put.wizards = data.wizards.map((w): Wizard => ({
      ...w,
      level: w.level ?? '',
      info: w.info ?? '',
      account: w.id === 'w-balance' && w.account === 'logerator' ? 'Account 1' : w.account,
    }));
  }

  if (unordered) {
    const top = Math.max(-1, ...data.hatches.map((h) => h.order ?? -1));
    let next = top + 1;
    // Keep the order the sheet had them in: seed ids are h-1, h-2, ...
    const num = (h: Hatch) => Number(h.id.replace(/^h-/, '')) || Infinity;
    put.hatches = [...data.hatches].filter((h) => h.order === undefined)
      .sort((a, b) => num(a) - num(b) || a.id.localeCompare(b.id))
      .map((h) => ({ ...h, order: next++ }));
  }

  if (legacy) {
    const names = new Map(data.wizards.map((w) => [w.id, w.name]));
    const start = data.cards.length;
    const cards: InfoCard[] = data.routines.map((r, i) => ({
      id: 'c-' + r.id, kind: 'checklist', title: r.name, order: start + i, steps: r.steps, counts: [], text: '',
    }));
    if (data.snacks.length) {
      const multi = new Set(data.snacks.map((s) => s.wizardId)).size > 1;
      cards.push({
        id: 'c-snacks', kind: 'counter', title: 'Double pet XP snacks', order: start + cards.length, steps: [], text: '',
        counts: data.snacks.map((s) => ({ id: s.id, name: multi ? `${s.name} (${names.get(s.wizardId) ?? '?'})` : s.name, qty: s.qty })),
      });
    }
    put.cards = cards;
    remove.routines = data.routines.map((r) => r.id);
    remove.snacks = data.snacks.map((s) => s.id);
  }

  return { put, remove };
}
