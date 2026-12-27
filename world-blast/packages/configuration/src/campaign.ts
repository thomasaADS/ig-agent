import type { MapSize, MatchSettings, Objective, Weather } from './settings';

export type Difficulty = 'BEGINNER' | 'EASY' | 'NORMAL' | 'HARD' | 'EXPERT' | 'LEGENDARY';
export const DIFFICULTIES: Difficulty[] = ['BEGINNER', 'EASY', 'NORMAL', 'HARD', 'EXPERT', 'LEGENDARY'];

export interface Mission {
  n: number;
  name: string;
  brief: string;
  map: string;
  layout: number;
  size: MapSize;
  seed: number;
  enemies: { country: string; difficulty: Difficulty; soldiers: number }[];
  soldiers: number;
  objective: Objective;
  settings: Partial<MatchSettings>;
  coins: number;
  xp: number;
  /** Cosmetic id unlocked on first completion. */
  unlock?: string;
}

type Row = [string, string, string, number, MapSize, [string, number, number][], number, Objective, Partial<MatchSettings>, string?];
const E: Objective = { type: 'eliminate' };
const rows: Row[] = [
  ['Boot Camp Beach', 'A lone rival is sunbathing in your landing zone. Introduce yourself.', 'tropical', 0, 'small', [['br', 0, 1]], 2, E, { wind: 'off', trajectory: true, mines: 0, barrels: 0 }],
  ['Sand In Everything', 'Learn to love the arc. Two enemies hide behind the dunes.', 'desert', 0, 'small', [['fr', 0, 2]], 3, E, { wind: 'light', trajectory: true, mines: 0 }],
  ['Special Delivery', 'Supplies are falling. Grab two crates before anyone else does.', 'tropical', 1, 'small', [['it', 0, 2]], 3, { type: 'crates', count: 2 }, { crates: 'high', healthCrates: 'high', trajectory: true }],
  ['Slippery Business', 'Ice is not your friend. It is not their friend either.', 'frozen', 0, 'small', [['ca', 0, 3]], 3, E, { trajectory: true }],
  ['Demolition Day', 'Blow up all four marked fuel drums. Neatness does not count.', 'outpost', 0, 'medium', [['us', 0, 2]], 3, { type: 'targets', count: 4 }, { mines: 0, trajectory: true }, 'helmet_ranger'],
  ['High Noon-ish', 'Precision tools only. Make every bullet embarrassing for someone.', 'wildwest', 0, 'medium', [['mx', 1, 2]], 3, E, { banned: Array.from({ length: 50 }, (_, i) => i + 1).filter((i) => ![11, 12, 15, 36, 37].includes(i)), unlimitedAmmo: true }],
  ['Hold The Dock', 'Reinforcements arrive in eight turns. Be alive to greet them.', 'pirate', 0, 'medium', [['gb', 1, 4]], 3, { type: 'survive', turns: 8 }, {}],
  ['Lava Is Hot', 'Knock them in. You know you want to.', 'volcano', 0, 'medium', [['jp', 1, 3]], 3, E, { waterLevel: 40 }],
  ['Rush Order', 'Clear the factory floor within twelve turns.', 'candy', 0, 'small', [['ch', 1, 3]], 4, { type: 'within', turns: 12 }, {}],
  ['Ghost Of A Chance', 'Fog, graves and a grudge.', 'haunted', 0, 'medium', [['gb', 2, 3]], 4, E, { weather: 'fog' as Weather }, 'hat_ghost'],
  ['Neon Nights', 'The city never sleeps, mostly because of you.', 'neon', 0, 'medium', [['kr', 2, 3]], 4, E, {}],
  ['Rocket Science', 'Rockets only. It is not rocket sci— oh.', 'orbital', 0, 'medium', [['us', 2, 3]], 3, E, { gravity: 'low', banned: Array.from({ length: 50 }, (_, i) => i + 1).filter((i) => ![1, 2, 3, 4, 5, 37].includes(i)), unlimitedAmmo: true }],
  ['No One Left Behind', 'Win with every single soldier still standing.', 'jungle', 0, 'medium', [['th', 1, 3]], 3, { type: 'untouched', minAlive: 3 }, { health: 150 }],
  ['Castle Crashers', 'Their walls are thick. Yours are imaginary.', 'medieval', 0, 'medium', [['de', 2, 4]], 4, E, { ammoMultiplier: 2 }],
  ['Two Front War', 'Two armies. One of you. Seems fair.', 'islands', 0, 'large', [['ar', 2, 2], ['cl', 2, 2]], 4, E, {}, 'uniform_camo'],
  ['Rooftop Rumble', 'Mind the gap. Or use it.', 'rooftop', 0, 'medium', [['tr', 2, 4]], 4, E, { fallDamage: true }],
  ['Kitchen Nightmares', 'Too many cooks. Remove some.', 'kitchen', 0, 'medium', [['it', 2, 4]], 4, { type: 'within', turns: 16 }, {}],
  ['The Long Winter', 'Survive twelve turns in the lab while the storm rages.', 'arctic', 0, 'medium', [['no', 2, 3], ['se', 2, 2]], 4, { type: 'survive', turns: 12 }, { weather: 'snow' as Weather }],
  ['Fossil Fuel', 'Six buried drums, one excitable army.', 'dino', 0, 'large', [['au', 2, 3]], 4, { type: 'targets', count: 6 }, {}],
  ['Deep Pressure', 'The water is rising and so is the difficulty.', 'ocean', 0, 'medium', [['nl', 3, 3]], 4, E, { risingWater: true }, 'helmet_diver'],
  ['First Contact', 'They come in peace. You do not.', 'alien', 0, 'medium', [['in', 3, 4]], 4, E, { gravity: 'low' }],
  ['Total Chaos', 'Command has lost control of physics. Improvise.', 'candy', 1, 'medium', [['es', 3, 4]], 4, E, { chaosEvents: true, mines: 10, barrels: 10 }],
  ['Crate Expectations', 'Collect five crates under expert fire.', 'desert', 2, 'large', [['gr', 3, 3]], 4, { type: 'crates', count: 5 }, { crates: 'high', healthCrates: 'high' }],
  ['One Tap', 'Twenty-five health each. Go first.', 'wildwest', 1, 'medium', [['pl', 3, 4]], 4, E, { health: 25 }],
  ['Archipelago Of Doom', 'Three rival flags, no bridges.', 'pirate', 2, 'large', [['pt', 3, 2], ['hr', 3, 2], ['rs', 3, 2]], 4, E, {}, 'hat_pirate'],
  ['Eye Of The Storm', 'Extreme wind. Do the maths, then ignore it.', 'islands', 1, 'large', [['nz', 4, 4]], 5, E, { wind: 'extreme' }],
  ['Magma Opus', 'Rising lava, veteran demolition crew.', 'volcano', 2, 'medium', [['za', 4, 4]], 5, E, { risingWater: true }],
  ['Siege Engine', 'Outlast two expert armies for fifteen turns.', 'medieval', 2, 'large', [['ua', 4, 3], ['dk', 4, 3]], 5, { type: 'survive', turns: 15 }, {}],
  ['Zero Gravity, Zero Mercy', 'An elite squad guards the last station.', 'orbital', 2, 'large', [['jp', 5, 4]], 5, E, { gravity: 'low' }],
  ['Battle Of Nations', 'The two best armies on Earth, and you.', 'neon', 2, 'xl', [['br', 5, 4], ['fr', 5, 4]], 6, E, { ammoMultiplier: 2, matchTime: 40 }, 'hat_crown'],
];
export const MISSIONS: Mission[] = rows.map((r, i) => ({
  n: i + 1, name: r[0], brief: r[1], map: r[2], layout: r[3], size: r[4], seed: 7001 + i * 137,
  enemies: r[5].map(([country, d, soldiers]) => ({ country, difficulty: DIFFICULTIES[d], soldiers })),
  soldiers: r[6], objective: r[7], settings: r[8], coins: 60 + i * 15, xp: 80 + i * 20, unlock: r[9],
}));

export function objectiveText(o: Objective): string {
  switch (o.type) {
    case 'eliminate': return 'Eliminate every enemy soldier';
    case 'survive': return `Survive ${o.turns} of your turns`;
    case 'crates': return `Collect ${o.count} supply crates`;
    case 'targets': return `Destroy ${o.count} marked fuel drums`;
    case 'within': return `Eliminate all enemies within ${o.turns} of your turns`;
    case 'untouched': return `Win with at least ${o.minAlive} soldiers alive`;
  }
}
