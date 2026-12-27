export type Rarity = 'COMMON' | 'UNCOMMON' | 'RARE' | 'EPIC' | 'LEGENDARY';
export type Slot =
  | 'species' | 'uniform' | 'helmet' | 'accessory' | 'weaponSkin' | 'explosion' | 'dance' | 'voice' | 'frame' | 'emote' | 'marker';
export interface Cosmetic { id: string; slot: Slot; name: string; rarity: Rarity; coins: number; gems: number; free?: boolean; campaign?: boolean; country?: string }

const PRICE: Record<Rarity, [number, number]> = { COMMON: [150, 0], UNCOMMON: [350, 0], RARE: [800, 0], EPIC: [1800, 40], LEGENDARY: [0, 120] };
const c = (slot: Slot, s: string): Cosmetic[] =>
  s.split(';').map((row) => {
    const [id, name, r, flag] = row.trim().split('|');
    const rarity = ({ C: 'COMMON', U: 'UNCOMMON', R: 'RARE', E: 'EPIC', L: 'LEGENDARY' } as Record<string, Rarity>)[r];
    return { id: `${slot}_${id}`, slot, name, rarity, coins: PRICE[rarity][0], gems: PRICE[rarity][1], free: flag === 'free' || undefined, campaign: flag === 'camp' || undefined };
  });

export const COSMETICS: Cosmetic[] = [
  ...c('species', 'fox|Fox|C|free;bulldog|Bulldog|C|free;panda|Panda|C|free;gorilla|Gorilla|U|free;raccoon|Raccoon|C|free;penguin|Penguin|C|free;rabbit|Rabbit|C|free;crocodile|Crocodile|U|free;bear|Bear|C|free;cat|Cat|C|free;shark|Shark|R|free;monkey|Monkey|C|free;tiger|Tiger|U|free;wolf|Wolf|U|free;duck|Duck|C|free;hamster|Hamster|C|free'),
  ...c('uniform', 'standard|Standard Issue|C|free;stripes|Parade Stripes|C|free;vest|Tactical Vest|U;camo|Jungle Camo|R|camp;hawaii|Shore Leave|R;tux|Black Tie Ops|E;space|Orbital Suit|E;knight|Knight Mail|L'),
  ...c('helmet', 'classic|Field Helmet|C|free;none|Bare Fur|C|free;beret|Beret|C|free;ranger|Ranger Hat|U|camp;cap|Ball Cap|U;chef|Mess Hall Hat|U;diver|Dive Mask|R|camp;miner|Miner Lamp|R;viking|Horned Helm|R;pirate|Captain Tricorn|E|camp;wizard|Wizard Hat|E;ghost|Ghost Sheet|E|camp;ufo|Mini Saucer|L;crown|Champion Crown|L|camp'),
  ...c('accessory', 'none|Nothing|C|free;shades|Cool Shades|C|free;eyepatch|Eyepatch|C|free;mustache|Grand Mustache|U|free;beard|Bushy Beard|U;monocle|Monocle|R;cigar|Bubble Pipe|R;scarf|Ace Scarf|U;goggles|Flight Goggles|R;mask|Bandit Mask|E'),
  ...c('weaponSkin', 'standard|Gunmetal|C|free;gold|Solid Gold|E;candy|Candy Cane|R;neon|Neon Grid|R;wood|Lumberjack|U'),
  ...c('explosion', 'classic|Classic Boom|C|free;hearts|Heartbreaker|R;confetti|Party Popper|R;frost|Cold Snap|E;pixel|Retro Pixels|E;galaxy|Galaxy Burst|L'),
  ...c('dance', 'hop|Victory Hop|C|free;spin|Spin Cycle|U;robot|Robot|R;worm|The Wiggle|E;moon|Slide Step|L'),
  ...c('voice', 'gruff|Gruff|C|free;squeaky|Squeaky|C|free;posh|Posh|U;robot|Robo|R;opera|Opera|E'),
  ...c('frame', 'plain|Plain|C|free;steel|Steel|U;flame|Flame|R;laurel|Laurel|E;champion|Champion|L'),
  ...c('emote', 'basic|Basic Pack|C|free;salty|Salty Pack|U;fancy|Fancy Pack|R'),
  ...c('marker', 'stone|Headstone|C|free;boot|Lonely Boot|C|free;cactus|Potted Cactus|U;statue|Tiny Statue|R;rocket|Dud Rocket|E'),
];
export const COSMETIC: Record<string, Cosmetic> = Object.fromEntries(COSMETICS.map((x) => [x.id, x]));
/** Campaign unlock keys (short form) map to cosmetic ids. */
export const UNLOCKS: Record<string, string> = {
  helmet_ranger: 'helmet_ranger', hat_ghost: 'helmet_ghost', uniform_camo: 'uniform_camo', helmet_diver: 'helmet_diver', hat_pirate: 'helmet_pirate', hat_crown: 'helmet_crown',
};

export const xpForLevel = (level: number): number => Math.round(100 * (level - 1) + 25 * (level - 1) * (level - 2));
export function levelFromXp(xp: number): number {
  let l = 1;
  while (l < 100 && xp >= xpForLevel(l + 1)) l++;
  return l;
}

export const RANKS = [
  { name: 'Recruit', min: 0, color: '#8b98a9' }, { name: 'Bronze', min: 900, color: '#c07a3e' }, { name: 'Silver', min: 1050, color: '#b9c6d6' },
  { name: 'Gold', min: 1200, color: '#ffd43b' }, { name: 'Platinum', min: 1350, color: '#4fd8c8' }, { name: 'Diamond', min: 1500, color: '#5fb4ff' },
  { name: 'Master', min: 1700, color: '#c65bff' }, { name: 'General', min: 1900, color: '#ff7626' }, { name: 'World Champion', min: 2100, color: '#f04444' },
];
export const rankFor = (rating: number) => [...RANKS].reverse().find((r) => rating >= r.min) ?? RANKS[0];

export interface MatchSummaryForMissions {
  won: boolean; kills: number; longestShot: number; soldiersAlive: number; soldiersTotal: number; crates: number; beatExpert: boolean; usedRockets: boolean; damage: number;
}
export interface MissionDef { id: string; text: string; goal: number; weekly?: boolean; coins: number; gems: number; xp: number; progress: (m: MatchSummaryForMissions) => number }
export const DAILY_POOL: MissionDef[] = [
  { id: 'win3', text: 'Win three matches', goal: 3, coins: 150, gems: 0, xp: 120, progress: (m) => (m.won ? 1 : 0) },
  { id: 'elim5', text: 'Eliminate five opponents', goal: 5, coins: 100, gems: 0, xp: 80, progress: (m) => m.kills },
  { id: 'longshot', text: 'Hit a long-distance shot (900+)', goal: 1, coins: 100, gems: 0, xp: 80, progress: (m) => (m.longestShot >= 900 ? 1 : 0) },
  { id: 'flawless', text: 'Win without losing a soldier', goal: 1, coins: 200, gems: 5, xp: 150, progress: (m) => (m.won && m.soldiersAlive === m.soldiersTotal ? 1 : 0) },
  { id: 'crates3', text: 'Collect three supply crates', goal: 3, coins: 90, gems: 0, xp: 70, progress: (m) => m.crates },
  { id: 'clutch', text: 'Win with one remaining soldier', goal: 1, coins: 180, gems: 5, xp: 120, progress: (m) => (m.won && m.soldiersAlive === 1 && m.soldiersTotal > 1 ? 1 : 0) },
  { id: 'expert', text: 'Win against an expert AI', goal: 1, coins: 220, gems: 5, xp: 160, progress: (m) => (m.won && m.beatExpert ? 1 : 0) },
  { id: 'norockets', text: 'Win a match without using rockets', goal: 1, coins: 140, gems: 0, xp: 110, progress: (m) => (m.won && !m.usedRockets ? 1 : 0) },
];
export const WEEKLY_POOL: MissionDef[] = [
  { id: 'w_win10', text: 'Win ten matches', goal: 10, weekly: true, coins: 600, gems: 20, xp: 500, progress: (m) => (m.won ? 1 : 0) },
  { id: 'w_dmg', text: 'Deal 3,000 total damage', goal: 3000, weekly: true, coins: 500, gems: 15, xp: 450, progress: (m) => m.damage },
  { id: 'w_elim25', text: 'Eliminate twenty-five opponents', goal: 25, weekly: true, coins: 500, gems: 15, xp: 450, progress: (m) => m.kills },
];
/** Three daily missions, rotated deterministically by day number. */
export const dailyMissions = (day: number): MissionDef[] => [0, 3, 5].map((o) => DAILY_POOL[(day + o) % DAILY_POOL.length]);

export interface AchievementDef { id: string; name: string; text: string; gems: number }
export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first_win', name: 'First Blast', text: 'Win your first match', gems: 5 },
  { id: 'sharpshooter', name: 'Postal Service', text: 'Hit an enemy from 1,200 or further', gems: 10 },
  { id: 'demolition', name: 'Landscape Artist', text: 'Destroy 60,000 terrain in one match', gems: 10 },
  { id: 'butterfingers', name: 'My Own Worst Enemy', text: 'Deal 100 self damage in one match', gems: 5 },
  { id: 'veteran', name: 'Veteran', text: 'Finish 50 matches', gems: 25 },
  { id: 'collector', name: 'Crate Hoarder', text: 'Collect 5 crates in one match', gems: 10 },
  { id: 'campaigner', name: 'Battle Of Nations', text: 'Complete all 30 campaign missions', gems: 100 },
  { id: 'level25', name: 'Decorated', text: 'Reach level 25', gems: 50 },
];
export const TITLES = [
  { id: 'rookie', name: 'Rookie', level: 1 }, { id: 'gunner', name: 'Gunner', level: 5 }, { id: 'artillerist', name: 'Artillerist', level: 10 },
  { id: 'strategist', name: 'Strategist', level: 20 }, { id: 'warlord', name: 'Warlord', level: 40 }, { id: 'legend', name: 'Living Legend', level: 75 },
];
export const DAILY_REWARDS = [50, 75, 100, 125, 150, 200, 300];

/**
 * Multiplayer Elo. Each player is compared with every opponent; K is spread across the opponents so that
 * total rating is conserved for equal K. placements: lower is better, equal = draw.
 */
export function rateMatch(players: { rating: number; placement: number; games: number; team: number }[]): number[] {
  const n = players.length;
  return players.map((p, i) => {
    let d = 0;
    let opp = 0;
    for (let j = 0; j < n; j++) {
      const q = players[j];
      if (i === j || p.team === q.team) continue;
      opp++;
      const expected = 1 / (1 + Math.pow(10, (q.rating - p.rating) / 400));
      const score = p.placement < q.placement ? 1 : p.placement > q.placement ? 0 : 0.5;
      d += score - expected;
    }
    const k = p.games < 10 ? 48 : 32;
    return opp ? Math.round((k * d) / opp) : 0;
  });
}
export function matchRewards(m: MatchSummaryForMissions, online: boolean): { xp: number; coins: number } {
  const xp = 30 + (m.won ? 70 : 0) + m.kills * 12 + Math.min(100, Math.floor(m.damage / 10)) + (online ? 30 : 0);
  return { xp, coins: Math.floor(xp / 2) + (m.won ? 25 : 0) };
}
