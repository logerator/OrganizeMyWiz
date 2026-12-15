import type { Garden } from './types';

export const HOUR = 3600 * 1000;
export const DAY = 24 * HOUR;

export const GARDEN_STAGES = ['Seedling', 'Young', 'Mature', 'Elder'] as const;
/** Minutes from each stage to the next: Seedling→Young, Young→Mature, Mature→Elder. */
export const GARDEN_STAGE_MINUTES = [5 * 60 + 23, 12 * 60, 90 * 60];
export const ELDER_STAGE = GARDEN_STAGES.length - 1;

/** "5h 23m" style. Rounds up to the next minute and never goes below zero. */
export function formatDuration(ms: number): string {
  const minutes = Math.max(0, Math.ceil(ms / 60000));
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

export interface DailyStatus {
  ready: boolean;
  msLeft: number;
}

/** A daily assignment can be done again 24 hours after it was last finished. */
export function dailyStatus(doneAt: number | null, now: number): DailyStatus {
  if (doneAt == null) return { ready: true, msLeft: 0 };
  const msLeft = doneAt + DAY - now;
  return msLeft <= 0 ? { ready: true, msLeft: 0 } : { ready: false, msLeft };
}

export interface GardenStatus {
  stageName: string;
  /** Name of the next stage, or null at Elder. */
  nextName: string | null;
  final: boolean;
  /** The timer for this stage has run out; it stays here until checked. */
  ready: boolean;
  msLeft: number;
  /** Time to Elder if every stage is checked as soon as it is ready. */
  msToElder: number;
  /** 0–1 progress through the current stage. */
  progress: number;
}

export function gardenStatus(garden: Pick<Garden, 'stage' | 'stageStartedAt'>, now: number): GardenStatus {
  const stage = Math.min(Math.max(0, garden.stage), ELDER_STAGE);
  const stageName = GARDEN_STAGES[stage];
  if (stage === ELDER_STAGE) {
    return { stageName, nextName: null, final: true, ready: false, msLeft: 0, msToElder: 0, progress: 1 };
  }
  const need = GARDEN_STAGE_MINUTES[stage] * 60000;
  const elapsed = now - garden.stageStartedAt;
  const msLeft = Math.max(0, need - elapsed);
  const later = GARDEN_STAGE_MINUTES.slice(stage + 1).reduce((a, b) => a + b, 0) * 60000;
  return {
    stageName,
    nextName: GARDEN_STAGES[stage + 1],
    final: false,
    ready: msLeft === 0,
    msLeft,
    msToElder: msLeft + later,
    progress: Math.min(1, Math.max(0, elapsed / need)),
  };
}

/**
 * What "checking on" a garden does: moves it one stage on once its timer is up,
 * or replants an Elder back to Seedling. Before the timer is up nothing changes.
 */
export function checkGarden<G extends Pick<Garden, 'stage' | 'stageStartedAt'>>(garden: G, now: number): G {
  const status = gardenStatus(garden, now);
  if (status.final) return { ...garden, stage: 0, stageStartedAt: now };
  if (!status.ready) return garden;
  return { ...garden, stage: garden.stage + 1, stageStartedAt: now };
}

export function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}
