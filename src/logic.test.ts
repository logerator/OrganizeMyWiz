import { describe, expect, it } from 'vitest';
import { DAY, HOUR, checkGarden, dailyStatus, formatDuration, gardenStatus } from './logic';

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
