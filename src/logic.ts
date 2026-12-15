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

/** Hours and minutes typed into a form, as milliseconds (minutes capped at 59, nothing negative). */
export function hoursMinutesToMs(hours: string | number, minutes: string | number): number {
  const h = Math.max(0, Math.floor(Number(hours) || 0));
  const m = Math.min(59, Math.max(0, Math.floor(Number(minutes) || 0)));
  return (h * 60 + m) * 60000;
}

/** Milliseconds as whole hours and minutes, rounded up to the minute. */
export function msToHoursMinutes(ms: number): { hours: number; minutes: number } {
  const total = Math.max(0, Math.ceil(ms / 60000));
  return { hours: Math.floor(total / 60), minutes: total % 60 };
}

/**
 * Put a garden at a chosen stage with a chosen time left before the next stage.
 * Time left is capped at the stage's full length; at Elder it is ignored.
 */
export function setGardenStage<G extends Pick<Garden, 'stage' | 'stageStartedAt'>>(garden: G, stage: number, msLeft: number, now: number): G {
  const s = Math.min(Math.max(0, Math.round(stage)), ELDER_STAGE);
  if (s === ELDER_STAGE) return { ...garden, stage: s, stageStartedAt: now };
  const full = GARDEN_STAGE_MINUTES[s] * 60000;
  const left = Math.min(full, Math.max(0, msLeft));
  return { ...garden, stage: s, stageStartedAt: now - (full - left) };
}

/** A wizard can hatch once every 24 hours. */
export function hatchCooldown(hatchAt: number | null | undefined, now: number): DailyStatus {
  return dailyStatus(hatchAt ?? null, now);
}

/** The hatchAt that leaves `msLeft` until the wizard can hatch again (null: ready now). */
export function hatchAtForTimeLeft(msLeft: number, now: number): number | null {
  if (msLeft <= 0) return null;
  return now - (DAY - Math.min(DAY, msLeft));
}

/** Hatch plans in priority order. Plans with no order yet go last, in a stable order. */
export function byPriority<H extends { id: string; order?: number }>(hatches: H[]): H[] {
  return [...hatches].sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity) || a.id.localeCompare(b.id));
}

/** The plan a wizard hatches next: the first one still Planned in priority order. */
export function nextHatchFor<H extends { id: string; order?: number; wizardId: string; status: string }>(hatches: H[], wizardId: string): H | undefined {
  return byPriority(hatches).find((h) => h.wizardId === wizardId && h.status === 'Planned');
}

/** Account names in the order their first wizard appears. */
export function accountsOf(wizards: { account: string }[]): string[] {
  const out: string[] = [];
  for (const w of wizards) {
    const a = w.account.trim() || 'No account';
    if (!out.includes(a)) out.push(a);
  }
  return out;
}

export const accountName = (w: { account: string }) => w.account.trim() || 'No account';
