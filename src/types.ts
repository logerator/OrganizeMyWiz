export const SCHOOLS = ['Balance', 'Storm', 'Fire', 'Ice', 'Life', 'Death', 'Myth'] as const;
export type School = (typeof SCHOOLS)[number];

export const SCHOOL_COLORS: Record<School, string> = {
  Balance: '#D4AE6E',
  Storm: '#A98BF5',
  Fire: '#F2875A',
  Ice: '#7EC8F2',
  Life: '#7FD68A',
  Death: '#B8BCC8',
  Myth: '#E3CC4C',
};

export interface Wizard {
  id: string;
  name: string;
  school: School;
  account: string;
  order: number;
  /** When today's daily assignment was finished (ms since epoch), or null. */
  dailyDoneAt: number | null;
}

export const PET_ROLES = ['Energy', 'Training', 'Base', 'Parent', 'Support', 'Utility', 'Other'] as const;
export type PetRole = (typeof PET_ROLES)[number];

export interface Pet {
  id: string;
  wizardId: string;
  name: string;
  role: PetRole;
  goal: string;
  talents: string;
  notes: string;
}

export const HATCH_STATUSES = ['Planned', 'Waiting', 'Hatched'] as const;
export type HatchStatus = (typeof HATCH_STATUSES)[number];

export interface Hatch {
  id: string;
  wizardId: string;
  parentA: string;
  parentB: string;
  kiosk: string;
  goal: string;
  status: HatchStatus;
}

export interface Garden {
  id: string;
  wizardId: string;
  name: string;
  /** Index into GARDEN_STAGES. */
  stage: number;
  /** When the current stage began (ms since epoch). */
  stageStartedAt: number;
}

export interface RoutineStep {
  id: string;
  text: string;
  done: boolean;
}

export interface Routine {
  id: string;
  name: string;
  steps: RoutineStep[];
}

export interface Snack {
  id: string;
  wizardId: string;
  name: string;
  qty: number;
}

export interface Collections {
  wizards: Wizard;
  pets: Pet;
  hatches: Hatch;
  gardens: Garden;
  routines: Routine;
  snacks: Snack;
}

export type CollectionName = keyof Collections;
export const COLLECTION_NAMES: CollectionName[] = ['wizards', 'pets', 'hatches', 'gardens', 'routines', 'snacks'];

export type AllData = { [K in CollectionName]: Collections[K][] };
