import { describe, expect, it } from 'vitest';
import {
  DAY, HOUR, accountsOf, byPriority, checkGarden, dailyStatus, formatDuration, gardenStatus, hatchAtForTimeLeft, hatchCooldown,
  hoursMinutesToMs, msToHoursMinutes, nextHatchFor, setGardenStage,
} from './logic';
import { migrationFor } from './migrate';
import type { AllData } from './types';

const MIN = 60000;

describe('formatDuration', () => {
  it('shows hours and minutes, rounding up', () => {
    expect(formatDuration((5 * 60 + 23) * MIN)).toBe('5h 23m');
    expect(formatDuration(1)).toBe('0h 1m');
    expect(formatDuration(-5)).toBe('0h 0m');
  });
});

describe('dailyStatus', () => {
  it('is ready when never done', () => {
    expect(dailyStatus(null, 0)).toEqual({ ready: true, msLeft: 0 });
  });
  it('waits 24 hours after it was finished', () => {
    expect(dailyStatus(0, 6 * HOUR)).toEqual({ ready: false, msLeft: 18 * HOUR });
    expect(dailyStatus(0, DAY).ready).toBe(true);
  });
});

describe('gardens', () => {
  const planted = { stage: 0, stageStartedAt: 0 };

  it('uses the stage times: 5h 23m, 12h, 90h (107h 23m in all)', () => {
    expect(gardenStatus(planted, 0).msLeft).toBe((5 * 60 + 23) * MIN);
    expect(gardenStatus(planted, 0).msToElder).toBe((107 * 60 + 23) * MIN);
    expect(gardenStatus({ stage: 1, stageStartedAt: 0 }, 0).msLeft).toBe(12 * HOUR);
    expect(gardenStatus({ stage: 2, stageStartedAt: 0 }, 0).msLeft).toBe(90 * HOUR);
  });

  it('never moves on by itself: it waits on "ready" until checked', () => {
    const muchLater = 1000 * HOUR;
    const s = gardenStatus(planted, muchLater);
    expect(s.stageName).toBe('Seedling');
    expect(s.ready).toBe(true);
    expect(s.nextName).toBe('Young');
  });

  it('checking before the timer is up changes nothing', () => {
    expect(checkGarden(planted, HOUR)).toEqual(planted);
  });

  it('checking once ready moves one stage on and restarts the timer', () => {
    const t = 6 * HOUR;
    const next = checkGarden(planted, t);
    expect(next).toEqual({ stage: 1, stageStartedAt: t });
    expect(gardenStatus(next, t).msLeft).toBe(12 * HOUR);
  });

  it('Elder is the last stage; checking it replants', () => {
    const elder = { stage: 3, stageStartedAt: 0 };
    expect(gardenStatus(elder, 5 * DAY)).toMatchObject({ final: true, ready: false, stageName: 'Elder' });
    expect(checkGarden(elder, 7)).toEqual({ stage: 0, stageStartedAt: 7 });
  });
});

describe('changing a garden by hand', () => {
  const now = 1_000_000_000;
  it('sets the stage and the time left before the next one', () => {
    const g = setGardenStage({ stage: 0, stageStartedAt: 0 }, 2, 3 * HOUR + 15 * 60000, now);
    expect(g.stage).toBe(2);
    expect(gardenStatus(g, now).msLeft).toBe(3 * HOUR + 15 * 60000);
  });
  it('caps the time left at the stage length, and Elder has no timer', () => {
    expect(gardenStatus(setGardenStage({ stage: 0, stageStartedAt: 0 }, 0, 99 * HOUR, now), now).msLeft).toBe(323 * 60000);
    expect(gardenStatus(setGardenStage({ stage: 0, stageStartedAt: 0 }, 1, 0, now), now).ready).toBe(true);
    expect(gardenStatus(setGardenStage({ stage: 0, stageStartedAt: 0 }, 3, 5 * HOUR, now), now).final).toBe(true);
  });
  it('reads hours and minutes from a form', () => {
    expect(hoursMinutesToMs('2', '30')).toBe(150 * 60000);
    expect(hoursMinutesToMs('', '99')).toBe(59 * 60000);
    expect(hoursMinutesToMs('-3', 'x')).toBe(0);
    expect(msToHoursMinutes(90 * 60000 + 1)).toEqual({ hours: 1, minutes: 31 });
  });
});

describe('hatching', () => {
  const now = 1_000_000_000;
  it('allows one hatch every 24 hours, and a set time left', () => {
    expect(hatchCooldown(null, now).ready).toBe(true);
    expect(hatchCooldown(now - 10 * HOUR, now)).toEqual({ ready: false, msLeft: 14 * HOUR });
    expect(hatchCooldown(hatchAtForTimeLeft(2 * HOUR, now), now).msLeft).toBe(2 * HOUR);
    expect(hatchAtForTimeLeft(0, now)).toBeNull();
    expect(hatchCooldown(hatchAtForTimeLeft(99 * HOUR, now), now).msLeft).toBe(DAY);
  });
  it('picks each wizard’s first Planned plan in priority order', () => {
    const hs = [
      { id: 'a', wizardId: 'w1', status: 'Planned', order: 2 },
      { id: 'b', wizardId: 'w1', status: 'Waiting', order: 0 },
      { id: 'c', wizardId: 'w1', status: 'Planned', order: 1 },
      { id: 'd', wizardId: 'w2', status: 'Planned' },
    ];
    expect(nextHatchFor(hs, 'w1')?.id).toBe('c');
    expect(nextHatchFor(hs, 'w2')?.id).toBe('d');
    expect(nextHatchFor(hs, 'w3')).toBeUndefined();
    expect(byPriority(hs).map((h) => h.id)).toEqual(['b', 'c', 'a', 'd']);
  });
  it('lists accounts in order, once each', () => {
    expect(accountsOf([{ account: 'Account 1' }, { account: 'Account 2' }, { account: 'Account 1' }, { account: ' ' }])).toEqual(['Account 1', 'Account 2', 'No account']);
  });
});

describe('moving data from the first version', () => {
  const old = (): AllData => ({
    wizards: [
      { id: 'w-balance', name: 'Balance', school: 'Balance', account: 'logerator', order: 0, dailyDoneAt: 5 },
      { id: 'w-storm', name: 'Storm', school: 'Storm', account: 'Account 2', order: 1, dailyDoneAt: null },
    ],
    pets: [],
    hatches: [
      { id: 'h-2', wizardId: 'w-balance', parentA: 'B', parentB: '', kiosk: '', goal: '', status: 'Planned' },
      { id: 'h-1', wizardId: 'w-balance', parentA: 'A', parentB: '', kiosk: '', goal: '', status: 'Waiting' },
    ],
    gardens: [],
    cards: [],
    routines: [{ id: 'r-x', name: 'Steps', steps: [{ id: 's1', text: 'One', done: true }] }],
    snacks: [
      { id: 's-a', wizardId: 'w-balance', name: 'Yogurt', qty: 2 },
      { id: 's-b', wizardId: 'w-storm', name: 'Bread', qty: 1 },
    ],
  });
  it('updates wizards, orders hatch plans and turns routines and snacks into cards', () => {
    const m = migrationFor(old())!;
    expect(m.put.wizards?.map((w) => [w.account, w.level, w.info, w.dailyDoneAt])).toEqual([['Account 1', '', '', 5], ['Account 2', '', '', null]]);
    expect(m.put.hatches?.map((h) => [h.id, h.order])).toEqual([['h-1', 0], ['h-2', 1]]);
    expect(m.put.cards?.map((c) => [c.id, c.kind, c.title])).toEqual([['c-r-x', 'checklist', 'Steps'], ['c-snacks', 'counter', 'Double pet XP snacks']]);
    expect(m.put.cards?.[0].steps[0].done).toBe(true);
    expect(m.put.cards?.[1].counts.map((c) => c.name)).toEqual(['Yogurt (Balance)', 'Bread (Storm)']);
    expect(m.remove).toEqual({ routines: ['r-x'], snacks: ['s-a', 's-b'] });
  });
  it('has nothing left to do once applied', () => {
    const d = old();
    const m = migrationFor(d)!;
    const after: AllData = { ...d, wizards: m.put.wizards!, hatches: m.put.hatches!, cards: m.put.cards!, routines: [], snacks: [] };
    expect(migrationFor(after)).toBeNull();
  });
  it('leaves an account the person changed alone', () => {
    const d = old();
    d.wizards[0].account = 'somethingelse';
    expect(migrationFor(d)!.put.wizards![0].account).toBe('somethingelse');
  });
});
