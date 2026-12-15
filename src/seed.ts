import type { AllData, Hatch, InfoCard, Pet, PetRole, Wizard } from './types';

// Starting data imported from the "Wiz pets" Google Sheet (tabs: balance, storm, fire, myth).
// Seed items have fixed ids, so loading them twice (say, on two devices) never makes duplicates.
// The card ids match what migrate.ts makes from the first version's routine and snacks.

const fresh = { level: '', info: '', hatchAt: null, lastHatchId: null };
const wizards: Wizard[] = [
  { id: 'w-balance', name: 'Balance', school: 'Balance', account: 'pop9123', order: 0, dailyDoneAt: null, ...fresh },
  { id: 'w-storm', name: 'Storm', school: 'Storm', account: 'logerator2', order: 1, dailyDoneAt: null, ...fresh },
  { id: 'w-fire', name: 'Fire', school: 'Fire', account: 'logerator3', order: 2, dailyDoneAt: null, ...fresh },
  { id: 'w-myth', name: 'Myth', school: 'Myth', account: 'logerator4', order: 3, dailyDoneAt: null, ...fresh },
];

type PetRow = [wizardId: string, name: string, role: PetRole, goal: string, talents?: string];
const petRows: PetRow[] = [
  ['w-balance', 'Regal Tasha', 'Training', 'Training to Mega'],
  ['w-balance', 'Chief Archie', 'Base', 'Adult base'],
  ['w-balance', 'Sheriff Charlie', 'Base', 'Epic base'],
  ['w-balance', 'Madame Louie', 'Base', 'Epic base'],
  ['w-balance', 'Old Chance', 'Support', 'Support pet'],
  ['w-balance', 'Madame Blue', 'Support', 'Alt version of support pet'],
  ['w-balance', 'Mighty Hunter', 'Base', 'Going to Ancient base, for a Storm wizard'],
  ['w-balance', 'Duke Simbah', 'Base', 'Adult base, for a Storm wizard'],
  ['w-balance', 'Duke Amber', 'Base', 'Adult base, for a Duo Life wizard'],
  ['w-balance', 'Princess Sophie', 'Base', 'Ancient base, for a Duo Life wizard'],
  ['w-balance', 'Baron von Tiger', 'Base', 'Base', 'Bringer, Giver, Mighty, Breaker'],
  ['w-balance', 'Young Romeo', 'Base', 'Base', 'Dealer, Mighty'],
  ['w-balance', 'Baron von Waffles', 'Base', 'Base', 'Dealer, Giver, Mighty'],
  ['w-balance', 'Grim Sassy', 'Base', 'Base', 'Dealer, Giver, Proof'],
  ['w-balance', 'Regal Bosco', 'Base', 'Epic base'],
  ['w-balance', 'Crusty Lexie', 'Base', 'Ancient base'],
  ['w-balance', 'Lil Kitty', 'Base', 'Epic base', 'Reinforce, Dealer, Breaker, Mighty'],
  ['w-balance', 'Sir Honey', 'Base', 'Epic base', 'Reinforce, Hex trained'],
  ['w-balance', 'Slim Toby', 'Base', 'Epic universal base (summit variant)'],
  ['w-balance', 'Madame Rex', 'Parent', 'Deckathalon parent (mom)'],
  ['w-balance', 'Mister Rex', 'Parent', 'Deckathalon parent (dad)'],
  ['w-balance', 'Muffin', 'Parent', 'Parent (mom)'],
  ['w-balance', 'Twitchy Winnie', 'Parent', 'Parent (dad)'],
  ['w-balance', 'Scruffy Spike', 'Parent', 'Deckathalon hatch parent'],
  ['w-balance', 'Dona Roxie', 'Parent', 'Deckathalon hatch parent'],
  ['w-balance', 'Judge Lucy', 'Parent', 'Parent'],
  ['w-balance', 'Doctor Jackson', 'Parent', 'Parent, for the Death summit variant'],
  ['w-storm', 'Deputy Marley', 'Energy', 'Training to Mega · Potential Energy'],
  ['w-storm', 'Crusty Luke', 'Parent', 'Energy parent'],
  ['w-storm', 'Baby Roxy', 'Parent', 'Energy parent'],
  ['w-storm', 'Fuzzy Samson', 'Base', 'Epic energy base'],
  ['w-storm', 'Lord Sydney', 'Base', 'Ancient base'],
  ['w-storm', 'Miss Ellie', 'Base', 'Adult base'],
  ['w-fire', 'Sergeant Cody', 'Energy', 'Training to Mega'],
  ['w-fire', 'Madame Rufus', 'Parent', 'PV45 Fire parent'],
  ['w-fire', 'Mister Rufus', 'Parent', 'PV45 Fire parent'],
  ['w-fire', 'Madame Doodle', 'Parent', 'Energy parent'],
  ['w-fire', 'Mister Doodle', 'Parent', 'Energy parent'],
  ['w-fire', 'Happy Emma', 'Base', 'Ancient base'],
  ['w-fire', 'Sir Maximus', 'Base', 'Epic base'],
  ['w-fire', 'Crusty Nate', 'Training', 'Double pet XP · Arcanum house'],
  ['w-fire', 'Tiny Jack', 'Training', 'Double pet XP · Arcanum house'],
  ['w-fire', 'Bruno', 'Utility', 'Fishing pet · maybe train to Mega'],
  ['w-fire', 'Lord Nate', 'Utility', 'Maybe a hatch catcher pet'],
  ['w-fire', 'Wily Gilly', 'Utility', 'Hatch catcher + gold miner'],
  ['w-myth', 'Tiny Whiskers', 'Energy', 'Training to Adult · main energy pet'],
  ['w-myth', 'Lil Dumpling', 'Training', 'Training to Mega · PV45'],
  ['w-myth', 'Doctor Lillie', 'Training', 'Training to Mega · PV45'],
  ['w-myth', 'Dona Dumpling', 'Base', 'Adult base', 'Dealer, Breaker'],
  ['w-myth', 'Large Pepper', 'Base', 'Adult base', 'Pain-Giver, Dealer'],
  ['w-myth', 'King Jasper', 'Base', 'Adult base', 'Mighty, Dealer'],
  ['w-myth', 'Doctor Sebastian', 'Base', 'Ancient base'],
  ['w-myth', 'Plucky Puddles', 'Base', 'Epic base'],
];

type HatchRow = [wizardId: string, parentA: string, parentB: string, kiosk: string, goal: string];
const hatchRows: HatchRow[] = [
  ['w-balance', 'Madame Rex', 'Mister Rex', '', 'Deckathalon pet (Pet Rocker body)'],
  ['w-balance', 'Muffin', 'Twitchy Winnie', '', 'Clamoring Ghulture body'],
  ['w-balance', 'Scruffy Spike', 'Madame Rex or Dona Roxie', '', 'Deckathalon pet'],
  ['w-balance', 'Dona Roxie', '', 'Mega King Kisha / Beguiled Gargoyle', 'Deckathalon pet'],
  ['w-balance', 'Doctor Jackson', '', 'Lore Ghoul (Wily Molly)', 'Death summit variant for a level 35 Death'],
  ['w-balance', 'Judge Lucy', 'Madame Louie', '', ''],
  ['w-balance', '', '', 'Angel Dark Hound', 'Look up Curse-Giver, Blade Flurry'],
  ['w-balance', '', '', 'Scrappy Haley (Morzilla)', 'Iso 5 Deckathalon'],
  ['w-balance', 'Mighty Hunter or Duke Simbah', '', 'Storyzilla', 'Pet for a Storm wizard'],
  ['w-balance', 'Duke Amber or Princess Sophie', '', 'Forest Guardian', 'Pet for a Duo Life wizard'],
  ['w-balance', '', '', 'Sandy Skelewarrior', 'Summit variant'],
  ['w-storm', 'Crusty Luke', 'Baby Roxy', '', 'Energy pet'],
  ['w-fire', 'Madame Rufus', 'Mister Rufus', '', 'PV45 Fire pet'],
  ['w-fire', 'Madame Doodle', 'Mister Doodle', '', 'Energy pet'],
];

const cards: InfoCard[] = [
  {
    id: 'c-r-noob-hatching',
    kind: 'checklist',
    title: 'Noob hatching 101',
    order: 0,
    steps: [
      'Put parents in shared bank, and a mount',
      'Make a new wizard',
      'Grab parents + mount',
      'Teleport to Crimson Fields',
      'Complete the first few talk quests',
      'Sell emps at the Bazaar',
      'Hatch parents',
      'Put baby in shared bank',
      'Repeat',
    ].map((text, i) => ({ id: `r-noob-hatching-${i + 1}`, text, done: false })),
    counts: [],
    text: '',
  },
  {
    id: 'c-snacks',
    kind: 'counter',
    title: 'Double pet XP snacks',
    order: 1,
    steps: [],
    counts: [
      { id: 's-fancy-yogurt', name: 'Fancy Yogurt', qty: 2 },
      { id: 's-captain-cantaloupe', name: 'Captain Cantaloupe', qty: 1 },
      { id: 's-golden-wheat-bread', name: 'Golden Wheat Bread', qty: 1 },
    ],
    text: '',
  },
];

export function seedData(): AllData {
  const pets: Pet[] = petRows.map(([wizardId, name, role, goal, talents], i) => ({
    id: `p-${i + 1}`, wizardId, name, role, goal, talents: talents ?? '', notes: '',
  }));
  const hatches: Hatch[] = hatchRows.map(([wizardId, parentA, parentB, kiosk, goal], i) => ({
    id: `h-${i + 1}`, wizardId, parentA, parentB, kiosk, goal, status: 'Planned', order: i,
  }));
  return {
    wizards: wizards.map((w) => ({ ...w })),
    pets,
    hatches,
    gardens: [],
    cards: cards.map((c) => ({ ...c, steps: c.steps.map((s) => ({ ...s })), counts: c.counts.map((x) => ({ ...x })) })),
    routines: [],
    snacks: [],
  };
}
